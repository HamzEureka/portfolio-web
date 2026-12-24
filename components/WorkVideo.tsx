"use client";
import { useEffect, useRef, useState } from "react";
import { parseVideoLink, serverLabels } from "@/lib/video-link";

const PLAY = "work-video-play";

/**
 * One work's player. With a single link it is exactly the old player. With two or more links
 * (YouTube, Vimeo, Drive or a file) a small server picker appears over the top of the video.
 */
export function WorkVideo({ src, sources, poster, preload, open, title }: { src: string; sources?: string[]; poster?: string; preload: "metadata" | "none"; open: boolean; title: string }) {
  const list = sources && sources.length ? sources : [src];
  const [idx, setIdx] = useState(0);
  const cur = list[idx] ?? list[0];
  const v = parseVideoLink(cur);
  const [on, setOn] = useState(false);
  const self = useRef(Symbol());

  useEffect(() => { if (!open) setOn(false); }, [open]);
  useEffect(() => {
    if (!on) return;
    const other = (e: Event) => { if ((e as CustomEvent).detail !== self.current) setOn(false); };
    const native = () => setOn(false);
    window.addEventListener(PLAY, other);
    document.addEventListener("play", native, true);
    return () => { window.removeEventListener(PLAY, other); document.removeEventListener("play", native, true); };
  }, [on]);

  const box = { display: "block", width: "100%", height: "100%", border: 0 } as const;
  let player;
  if (!v) {
    player = (
      <video key={cur} controls preload={preload} poster={poster} playsInline>
        <source src={cur} type={cur.toLowerCase().endsWith(".webm") ? "video/webm" : "video/mp4"} />
      </video>
    );
  } else if (on) {
    player = (
      <iframe key={cur} style={box} title={title} allowFullScreen allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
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
      }} style={{ ...box, position: "relative", padding: 0, cursor: "pointer", background: image ? `#000 center / contain no-repeat url(${JSON.stringify(image)})` : "#000" }}>
        <span aria-hidden="true" style={{ position: "absolute", inset: 0, margin: "auto", width: 64, height: 64, borderRadius: "50%", background: "rgba(0,0,0,.65)", color: "#fff", fontSize: 24, lineHeight: "64px" }}>▶</span>
        {!image && <span aria-hidden="true" style={{ position: "absolute", insetInline: 0, bottom: 12, color: "#fff", opacity: 0.8, fontSize: 13 }}>{v.label}</span>}
      </button>
    );
  }
  if (list.length < 2) return player;

  const labels = serverLabels(list);
  const choose = (i: number) => {
    if (i === idx) return;
    document.querySelectorAll("video").forEach((x) => x.pause());
    setOn(false);
    setIdx(i);
  };
  return (
    <div style={{ position: "relative", flex: "1 1 auto", width: "100%", height: "100%", minHeight: 0 }}>
      {player}
      <div role="group" aria-label="Video source" style={{ position: "absolute", top: 8, insetInline: 0, zIndex: 3, display: "flex", justifyContent: "center", gap: 6, flexWrap: "wrap", pointerEvents: "none" }}>
        {labels.map((l, i) => (
          <button key={i} type="button" aria-pressed={i === idx} onClick={() => choose(i)} style={{
            pointerEvents: "auto", minHeight: 32, minWidth: 44, padding: "4px 12px", borderRadius: 999, fontSize: 12, cursor: "pointer",
            border: "1px solid rgba(255,255,255,.4)", color: i === idx ? "#000" : "#fff", background: i === idx ? "rgba(255,255,255,.92)" : "rgba(0,0,0,.6)",
          }}>{l}</button>
        ))}
      </div>
    </div>
  );
}
