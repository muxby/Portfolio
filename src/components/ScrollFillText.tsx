import { useEffect, useRef } from "react";

/**
 * Word-by-word scroll-fill text.
 * Words start gray, turn black as the user scrolls through the paragraph.
 * The leading word flashes red ONLY while scrolling; when scrolling stops,
 * the red disappears and filled words stay black.
 */
export function ScrollFillText({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const words = text.split(" ");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const spans = Array.from(el.querySelectorAll<HTMLSpanElement>("[data-word]"));

    let scrolling = false;
    let scrollTimer: ReturnType<typeof setTimeout> | undefined;
    let rafId = 0;

    const onScroll = () => {
      scrolling = true;
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        scrolling = false;
      }, 150);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const gray = getComputedStyle(el).getPropertyValue("--fill-gray").trim() || "#b3b3b3";
    const black = getComputedStyle(el).getPropertyValue("--fill-black").trim() || "#111111";
    const red = getComputedStyle(el).getPropertyValue("--fill-red").trim() || "#d43a2a";

    const update = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // Progress: 0 when the paragraph top is at 85% of viewport, 1 when its bottom reaches 35%
      const raw = (vh * 0.85 - rect.top) / (rect.height + vh * 0.5);
      const progress = Math.min(1, Math.max(0, raw));
      const filled = Math.floor(progress * spans.length);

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
      clearTimeout(scrollTimer);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <p
      ref={ref}
      className={className}
      style={{
        ["--fill-gray" as string]: "var(--muted-foreground)",
        ["--fill-black" as string]: "var(--foreground)",
        ["--fill-red" as string]: "var(--flame)",
      }}
    >
      {words.map((word, i) => (
        <span key={i} data-word style={{ transition: "color 0.25s ease" }}>
          {word}
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </p>
  );
}
