import { useEffect, useRef, type RefObject } from "react";

/**
 * Scroll-fill text, word-by-word or letter-by-letter.
 * Units start gray, turn black (or white on dark panels) as the user scrolls.
 * The leading unit flashes red ONLY while scrolling; when scrolling stops,
 * the red disappears and filled units stay filled.
 *
 * Pass `trackRef` to pin the text: progress is then driven by how far a tall
 * wrapper has scrolled through the viewport (wrapper holds the panel in place
 * until the fill completes), instead of the paragraph's own position.
 */
export function ScrollFillText({
  text,
  className = "",
  trackRef,
  dark = false,
  mode = "word",
  gray,
}: {
  text: string;
  className?: string;
  trackRef?: RefObject<HTMLElement | null>;
  dark?: boolean;
  mode?: "word" | "letter";
  /** Unfilled colour. Defaults to the theme's muted foreground (light) or
   *  translucent white (dark). Pass a darker value when a panel needs more
   *  legible resting text. */
  gray?: string;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const words = text.split(" ");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const spans = Array.from(el.querySelectorAll<HTMLSpanElement>("[data-unit]"));

    let lastProgress = -1;
    let lastMoveAt = 0;
    let rafId = 0;

    const gray = getComputedStyle(el).getPropertyValue("--fill-gray").trim() || "#b3b3b3";
    const black = getComputedStyle(el).getPropertyValue("--fill-black").trim() || "#111111";
    const red = getComputedStyle(el).getPropertyValue("--fill-red").trim() || "#d43a2a";

    const update = () => {
      const vh = window.innerHeight;
      let progress: number;
      const track = trackRef?.current;
      if (track) {
        // Pinned mode: 0 when wrapper top hits viewport top, 1 when its bottom
        // reaches the viewport bottom (panel is stuck for the whole distance).
        const rect = track.getBoundingClientRect();
        const distance = rect.height - vh;
        progress = distance > 0 ? Math.min(1, Math.max(0, -rect.top / distance)) : 1;
      } else {
        const rect = el.getBoundingClientRect();
        // Progress: 0 when the paragraph top is at 85% of viewport, 1 when its bottom reaches 35%
        const raw = (vh * 0.85 - rect.top) / (rect.height + vh * 0.5);
        progress = Math.min(1, Math.max(0, raw));
      }
      const filled = Math.floor(progress * spans.length);

      // Red is tied to actual movement: if progress changed recently, the
      // user is scrolling. Works with Lenis, which may not emit window
      // scroll events for its smoothed scrolling.
      const now = performance.now();
      if (progress !== lastProgress) {
        lastProgress = progress;
        lastMoveAt = now;
      }
      const scrolling = now - lastMoveAt < 150;

      for (let i = 0; i < spans.length; i++) {
        const span = spans[i];
        if (!span) continue;
        if (i < filled) {
          span.style.color = black;
        } else if (i === filled && progress > 0 && progress < 1 && scrolling) {
          span.style.color = red;
        } else {
          span.style.color = gray;
        }
      }
      rafId = requestAnimationFrame(update);
    };
    rafId = requestAnimationFrame(update);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [trackRef]);

  return (
    <p
      ref={ref}
      className={className}
      style={{
        ["--fill-gray" as string]:
          gray ??
          (dark ? "oklch(1 0 0 / 28%)" : "var(--muted-foreground)"),
        ["--fill-black" as string]: dark
          ? "var(--background)"
          : "var(--foreground)",
        ["--fill-red" as string]: "var(--flame)",
      }}
    >
      {mode === "letter"
        ? words.map((word, wi) => (
            <span key={wi}>
              <span style={{ display: "inline-block", whiteSpace: "nowrap" }}>
                {Array.from(word).map((ch, ci) => (
                  <span key={ci} data-unit style={{ transition: "color 0.15s ease" }}>
                    {ch}
                  </span>
                ))}
              </span>
              {wi < words.length - 1 ? " " : ""}
            </span>
          ))
        : words.map((word, i) => (
            <span key={i} data-unit style={{ transition: "color 0.25s ease" }}>
              {word}
              {i < words.length - 1 ? " " : ""}
            </span>
          ))}
    </p>
  );
}
