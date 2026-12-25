"use client";
import { useEffect, useRef, useState } from "react";
import { cloudinaryPoster, closesPlayer, parseVideoLink, serverLabels } from "@/lib/video-link";

const PLAY = "work-video-play";
const BOX = { display: "block", width: "100%", height: "100%", border: 0 } as const;
const PILL = { pointerEvents: "auto", minHeight: 32, minWidth: 44, padding: "4px 12px", borderRadius: 999, fontSize: 12, cursor: "pointer", border: "1px solid rgba(255,255,255,.4)", color: "#fff", background: "rgba(0,0,0,.6)", textDecoration: "none", display: "inline-flex", alignItems: "center", justifyContent: "center" } as const;

/**
 * One work's player. A YouTube / Vimeo / Drive link loads nothing until the visitor taps it. A Drive file plays in the
 * browser's own player and falls back to Google's preview when that fails. With two or more links a server picker appears.
 */
export function WorkVideo({ src, sources, poster, preload, open, title }: { src: string; sources?: string[]; poster?: string; preload: "metadata" | "none"; open: boolean; title: string }) {
  const list = sources && sources.length ? sources : [src];
  const [idx, setIdx] = useState(0);
  const active = idx < list.length ? idx : 0;
  const cur = list[active];
  const v = parseVideoLink(cur);
  const [on, setOn] = useState(false);
  const [blocked, setBlocked] = useState<string | null>(null); // the Drive link whose file would not play directly
  const self = useRef(Symbol());
  const own = useRef<HTMLVideoElement>(null);

  useEffect(() => { if (!open) setOn(false); }, [open]);
  useEffect(() => {
    if (!on) return;
    const other = (e: Event) => { if ((e as CustomEvent).detail !== self.current) setOn(false); };
    const native = (e: Event) => { if (closesPlayer(e.target, own.current)) setOn(false); };
    window.addEventListener(PLAY, other);
    document.addEventListener("play", native, true);
    return () => { window.removeEventListener(PLAY, other); document.removeEventListener("play", native, true); };
  }, [on]);

  const direct = on && v?.direct && blocked !== cur ? v.direct : null;
  let player;
  if (!v) {
    const image = poster || cloudinaryPoster(cur) || undefined;
    player = (
      <video key={cur} controls preload={image ? "none" : preload} poster={image} playsInline>
        <source src={cur} type={cur.toLowerCase().endsWith(".webm") ? "video/webm" : "video/mp4"} />
      </video>
    );
  } else if (direct) {
    // `src` on the element itself (not a <source> child): only then does a failure reach onError.
    player = <video key={direct} ref={own} style={BOX} src={direct} poster={poster} controls autoPlay playsInline onError={() => setBlocked(cur)} />;
  } else if (on) {
    player = (
      <iframe key={cur} style={BOX} title={title} allowFullScreen allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        src={v.embedAutoplay} />
    );
  } else {
    const image = poster || v.thumb;
    player = (
      <button key={cur} type="button" aria-label={`▶ ${title}`} onClick={() => {
        document.querySelectorAll("video").forEach((x) => x.pause());
        window.dispatchEvent(new CustomEvent(PLAY, { detail: self.current }));
        setOn(true);
      }} style={{ ...BOX, position: "relative", padding: 0, cursor: "pointer", background: image ? `#000 center / contain no-repeat url(${JSON.stringify(image)})` : "#000" }}>
        <span aria-hidden="true" style={{ position: "absolute", inset: 0, margin: "auto", width: 64, height: 64, borderRadius: "50%", background: "rgba(0,0,0,.65)", color: "#fff", fontSize: 24, lineHeight: "64px" }}>▶</span>
        {!image && <span aria-hidden="true" style={{ position: "absolute", insetInline: 0, bottom: 12, color: "#fff", opacity: 0.8, fontSize: 13 }}>{v.label}</span>}
      </button>
    );
  }

  const several = list.length > 1;
  const drivePage = on ? v?.page : undefined;
  if (!several && !drivePage) return player;

  const labels = several ? serverLabels(list) : [];
  const arabic = typeof document !== "undefined" && document.documentElement.lang === "ar";
  const choose = (i: number) => {
    if (i === active) return;
    setOn(false); // the old player is removed from the page, which stops it
    setIdx(i);
  };
  return (
    <div style={{ position: "relative", flex: "1 1 auto", width: "100%", height: "100%", minHeight: 0 }}>
      {player}
      {several ? (
        <div role="group" aria-label="Video source" style={{ position: "absolute", top: 8, insetInline: 0, zIndex: 3, display: "flex", justifyContent: "center", gap: 6, flexWrap: "wrap", pointerEvents: "none" }}>
          {labels.map((l, i) => (
            <button key={list[i]} type="button" aria-pressed={i === active} onClick={() => choose(i)}
              style={i === active ? { ...PILL, color: "#000", background: "rgba(255,255,255,.92)" } : PILL}>{l}</button>
          ))}
        </div>
      ) : null}
      {drivePage ? (
        <div style={{ position: "absolute", top: several ? 48 : 8, insetInlineEnd: 8, zIndex: 3, display: "flex", gap: 6, pointerEvents: "none" }}>
          {direct ? <button type="button" style={PILL} onClick={() => setBlocked(cur)}>{arabic ? "لا يعمل؟" : "Not playing?"}</button> : null}
          <a href={drivePage} target="_blank" rel="noopener noreferrer" style={PILL}>{arabic ? "فتح في Drive ↗" : "Open in Drive ↗"}</a>
        </div>
      ) : null}
    </div>
  );
}
