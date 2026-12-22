"use client";
import { useEffect, useRef, useState } from "react";
import { parseVideoLink } from "@/lib/video-link";

const PLAY = "work-video-play";

export function WorkVideo({ src, poster, preload, open, title }: { src: string; poster?: string; preload: "metadata" | "none"; open: boolean; title: string }) {
  const v = parseVideoLink(src);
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

  if (!v) return (
    <video controls preload={preload} poster={poster} playsInline>
      <source src={src} type={src.toLowerCase().endsWith(".webm") ? "video/webm" : "video/mp4"} />
    </video>
  );

  const box = { display: "block", width: "100%", height: "100%", border: 0 } as const;
  if (on) return (
    <iframe style={box} title={title} allowFullScreen allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      referrerPolicy="strict-origin-when-cross-origin"
      src={v.embedAutoplay} />
  );
  const image = poster || v.thumb;
  return (
    <button type="button" aria-label={`▶ ${title}`} onClick={() => {
      document.querySelectorAll("video").forEach((v) => v.pause());
      window.dispatchEvent(new CustomEvent(PLAY, { detail: self.current }));
      setOn(true);
    }} style={{ ...box, position: "relative", padding: 0, cursor: "pointer", background: image ? `#000 center / contain no-repeat url(${JSON.stringify(image)})` : "#000" }}>
      <span aria-hidden="true" style={{ position: "absolute", inset: 0, margin: "auto", width: 64, height: 64, borderRadius: "50%", background: "rgba(0,0,0,.65)", color: "#fff", fontSize: 24, lineHeight: "64px" }}>▶</span>
      {!image && <span aria-hidden="true" style={{ position: "absolute", insetInline: 0, bottom: 12, color: "#fff", opacity: 0.8, fontSize: 13 }}>{v.label}</span>}
    </button>
  );
}
