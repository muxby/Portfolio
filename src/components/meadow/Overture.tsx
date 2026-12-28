import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";

function stage(progress: number) {
  if (progress === 100) return "Ready to explore";
  if (progress >= 88) return "Preparing the journey";
  if (progress >= 86) return "Building the landscape";
  if (progress >= 8) return "Loading the landscape";
  return "Waking the meadow";
}

export function Overture() {
  const ref = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (done) return;
    const el = ref.current!;
    const page = el.parentElement!;
    const meter = el.querySelector("output")!;
    const label = el.querySelector('[role="status"]')!;
    let shown = 0;
    let previous = performance.now();
    let frame: number;
    const tick = (now: number) => {
      const goal = Number(page.dataset["loadingProgress"] || 0);
      const dt = now - previous;
      previous = now;
      shown += Math.min(dt * 0.12, (goal - shown) * (1 - Math.exp(-dt / 140)));
      if (goal - shown < 0.15) shown = goal;
      el.style.setProperty("--progress", String(shown / 100));
      const value = Math.floor(shown) + "%";
      if (meter.textContent !== value) meter.textContent = value;
      const message = stage(goal);
      if (label.textContent !== message) label.textContent = message;
      if (shown === 100) setDone(true);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [done]);

  return (
    <div
      className="overture"
      ref={ref}
      data-done={done || undefined}
      data-lenis-prevent={done ? undefined : ""}
      inert={done}
    >
      <div className="night-sky" aria-hidden="true" />
      <div className="night-title">
        <svg viewBox="-90 -46 180 92" fill="none" aria-hidden="true">
          <g stroke="currentColor" strokeWidth=".65">
            <circle r="34" opacity=".55" />
            <circle r="42" strokeDasharray="1 5.6" />
            <path d="M-89 0h36M53 0h36M0-46v8M0 38v8" />
          </g>
          <g fill="currentColor">
            <path d="M0-22A22 22 0 1 0 22 1 19 19 0 0 1 0-22Z" />
            <path d="M11-24Q12-13 20-12Q12-11 11 0Q10-11 2-12Q10-13 11-24Z" />
            <path d="M-49 0l7-3 7 3-7 3zM49 0l-7-3-7 3 7 3z" />
          </g>
        </svg>
        <strong>
          Into the <em>wild</em>
        </strong>
        <span>Mubeen Khalid</span>
      </div>
      <div className="passage">
        <span role="status">{stage(0)}</span>
        <output aria-hidden="true">0%</output>
        <div aria-hidden="true" />
      </div>
      <button type="button" onClick={() => setDone(true)}>
        Skip intro <ArrowRight size={17} strokeWidth={1.4} aria-hidden="true" />
      </button>
    </div>
  );
}
