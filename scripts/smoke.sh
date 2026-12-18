#!/usr/bin/env bash
# Post-deploy smoke test for BOTH services. Read-only unless ADMIN_TOKEN is given (then it also checks the admin login).
#   API_URL=https://portfolio-api.onrender.com SITE_URL=https://my-site.vercel.app \
#   [ADMIN_TOKEN=...] [REVALIDATE_SECRET=...] bash scripts/smoke.sh
# Exit code 0 only when every check passed. A free host may need about a minute to wake up, so the first request waits and retries.
set -u
: "${API_URL:?set API_URL (no trailing slash)}" "${SITE_URL:?set SITE_URL (no trailing slash)}"
API_URL="${API_URL%/}"; SITE_URL="${SITE_URL%/}"
pass=0; fail=0
ok()   { printf '  PASS  %s\n' "$1"; pass=$((pass + 1)); }
bad()  { printf '  FAIL  %s\n' "$1"; fail=$((fail + 1)); }
check() { if eval "$2"; then ok "$1"; else bad "$1"; fi; }
# status <curl args...>  ->  prints only the HTTP status
status() { curl -s -o /dev/null -w '%{http_code}' --max-time 90 "$@"; }
body()   { curl -s --max-time 90 "$@"; }
headers() { curl -s -D - -o /dev/null --max-time 90 "$@"; }

echo "Waking the services (a free host can take about a minute)..."
for url in "$API_URL/health" "$SITE_URL/ar"; do
  for i in 1 2 3 4; do [ "$(status "$url")" = "200" ] && break; sleep 5; done
done

echo; echo "API  $API_URL"
check "GET /health answers {ok:true}"                 '[ "$(body "$API_URL/health")" = "{\"ok\":true}" ] || body "$API_URL/health" | grep -q "\"ok\": *true"'
check "GET /content is 200 and has texts+media+collections" 'body "$API_URL/content" | grep -q "\"texts\"" && body "$API_URL/content" | grep -q "\"collections\""'
etag="$(headers "$API_URL/content" | tr -d '\r' | awk -F': ' 'tolower($1)=="etag"{print $2}')"
check "GET /content has an ETag"                      '[ -n "$etag" ]'
check "conditional GET with that ETag is 304"         '[ "$(status -H "If-None-Match: $etag" "$API_URL/content")" = "304" ]'
check "admin route without a token is 401"            '[ "$(status -X PUT -H "Content-Type: application/json" -d "{\"ar\":\"x\"}" "$API_URL/texts/smoke.test")" = "401" ]'
check "CORS: the site origin is allowed (preflight 204)" '[ "$(status -X OPTIONS -H "Origin: $SITE_URL" -H "Access-Control-Request-Method: PUT" "$API_URL/texts/smoke.test")" = "204" ]'
check "CORS: the site origin is echoed back"          'headers "$API_URL/health" -H "Origin: $SITE_URL" | tr -d "\r" | grep -qi "^access-control-allow-origin: $SITE_URL$"'
check "CORS: a foreign origin is refused (403)"       '[ "$(status -X OPTIONS -H "Origin: https://evil.example" -H "Access-Control-Request-Method: PUT" "$API_URL/texts/smoke.test")" = "403" ]'
if [ -n "${ADMIN_TOKEN:-}" ]; then
  check "admin login with the token works"            '[ "$(status -H "Authorization: Bearer $ADMIN_TOKEN" "$API_URL/auth/check")" = "200" ]'
else echo "  SKIP  admin login (ADMIN_TOKEN not set)"; fi

echo; echo "SITE $SITE_URL"
page="$(body "$SITE_URL/ar")"
check "/ar answers 200"                               '[ "$(status "$SITE_URL/ar")" = "200" ]'
check "/ar has a <title>"                             'printf "%s" "$page" | grep -qi "<title>[^<]\+</title>"'
check "/ar has a meta description"                    'printf "%s" "$page" | grep -qi "name=\"description\""'
check "/ar has hreflang alternates"                   'printf "%s" "$page" | grep -qi "hreflang"'
check "/ar has the Person JSON-LD"                    'printf "%s" "$page" | grep -q "application/ld+json"'
check "/en answers 200"                               '[ "$(status "$SITE_URL/en")" = "200" ]'
check "/robots.txt hides /admin"                      'body "$SITE_URL/robots.txt" | grep -qi "disallow: /admin"'
check "/sitemap.xml lists pages"                      'body "$SITE_URL/sitemap.xml" | grep -q "<loc>"'
check "POST /api/revalidate without a secret is 401"  '[ "$(status -X POST "$SITE_URL/api/revalidate")" = "401" ]'
check "POST /api/revalidate with a wrong secret is 401" '[ "$(status -X POST -H "x-revalidate-secret: wrong-wrong-wrong-wrong" "$SITE_URL/api/revalidate")" = "401" ]'
if [ -n "${REVALIDATE_SECRET:-}" ]; then
  check "POST /api/revalidate with the secret is 200" '[ "$(status -X POST -H "x-revalidate-secret: $REVALIDATE_SECRET" "$SITE_URL/api/revalidate")" = "200" ]'
else echo "  SKIP  revalidate with the secret (REVALIDATE_SECRET not set)"; fi
check "/admin is not indexable (noindex)"             'body "$SITE_URL/admin" | grep -qi "noindex"'

# Every image and video referenced by /ar must answer 200. URLs are resolved against SITE_URL.
resolve_url() {
  case "$1" in
    http://*|https://*) printf '%s' "$1" ;;
    //*) printf 'https:%s' "$1" ;;
    /*) printf '%s%s' "$SITE_URL" "$1" ;;
    *) printf '%s/%s' "$SITE_URL" "${1#./}" ;;
  esac
}
media_urls() {
  printf '%s' "$page" | tr '\n' ' ' \
    | grep -oE '<(img|video|source)[^>]*>|<link[^>]*as="image"[^>]*>|<meta[^>]*(og:image|twitter:image)[^>]*>' \
    | grep -oE '(src|poster|href|content)="[^"]+"' \
    | sed -E 's/^[a-z]+="//; s/"$//; s/&amp;/\&/g' \
    | grep -E '\.(svg|png|jpe?g|webp|gif|avif|ico|mp4|webm|mov|m4v)(\?|$)' || true
  printf '%s' "$page" | tr '\n' ' ' | grep -oE 'url\([^)]*\)' \
    | sed -E 's/^url\(//; s/\)$//; s/&quot;//g; s/&amp;/\&/g' | sed -e 's/"//g' -e "s/'//g" -e 's/\\//g' \
    | grep -E '^(https?://|//|/)[^ )]+\.(svg|png|jpe?g|webp|gif|avif|ico|mp4|webm|mov|m4v)(\?|$)' || true
  for css in $(printf '%s' "$page" | tr '\n' ' ' | grep -oE '<link[^>]*rel="stylesheet"[^>]*>' | grep -oE 'href="[^"]+"' | sed -E 's/^href="//; s/"$//; s/&amp;/\&/g'); do
    case "$css" in http://*|https://*|//*) continue ;; esac
    for cu in $(body "$(resolve_url "$css")" | grep -oE 'url\([^)]*\)' | sed -E 's/^url\(//; s/\)$//' | sed -e 's/"//g' -e "s/'//g" | grep -E '\.(svg|png|jpe?g|webp|gif|avif|ico|mp4|webm|mov|m4v)(\?|$)' || true); do
      resolve_url "$cu"; printf '\n'
    done
  done
}
media_list="$(media_urls | sort -u)"
media_total=0; media_failed=""
while IFS= read -r raw; do
  [ -n "$raw" ] || continue
  code="$(status "$(resolve_url "$raw")")"
  media_total=$((media_total + 1))
  [ "$code" = "200" ] || media_failed="${media_failed}${raw} (${code}), "
done <<EOF
$media_list
EOF
if [ "$media_total" -gt 0 ] && [ -z "$media_failed" ]; then
  ok "all images and videos in /ar return 200 ($media_total checked)"
elif [ "$media_total" -eq 0 ]; then
  bad "all images and videos in /ar return 200 (no media found)"
else
  bad "all images and videos in /ar return 200 (${media_total} checked): ${media_failed%, }"
fi

echo; echo "passed: $pass  failed: $fail"
[ "$fail" -eq 0 ]
