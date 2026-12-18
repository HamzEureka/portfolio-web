// UNVERIFIED until the first `next build`: the two-argument form revalidateTag(tag, "max") follows the Next 16 docs.
import { revalidateTag } from "next/cache";
import { CONTENT_TAG } from "@/lib/content/remote";
import { isAuthorizedRevalidate } from "@/lib/revalidate-auth";

/** The API calls this after every content save so the cached public page is rebuilt right away. Secret: REVALIDATE_SECRET (same value on the API). */
export async function POST(request: Request) {
  if (!isAuthorizedRevalidate(request.headers.get("x-revalidate-secret"), process.env.REVALIDATE_SECRET)) {
    return Response.json({ detail: "unauthorized" }, { status: 401 });
  }
  revalidateTag(CONTENT_TAG, "max"); // stale-while-revalidate: visitors never wait for the rebuild
  return Response.json({ ok: true });
}
