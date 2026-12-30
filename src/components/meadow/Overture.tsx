import { ArrowRight, Volume2, VolumeX } from "lucide-react";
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
  const [phase, setPhase] = useState<"loading" | "ready" | "studio" | "done">("loading");
  const [muted, setMuted] = useState(true);
  const [studioClip, setStudioClip] = useState("");
  const [slow, setSlow] = useState(false);
  const done = phase === "done";
  const studio = phase === "studio";

  useEffect(() => {
    const preference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const check = () => {
      if (preference?.matches || location.hash) setPhase("done");
      else
        setStudioClip(
          window.matchMedia?.("(orientation: portrait)").matches
            ? "/intro/studio-portrait.mp4"
            : "/intro/studio.mp4",
        );
    };
    check();
    preference?.addEventListener("change", check);
    return () => preference?.removeEventListener("change", check);
  }, []);

  useEffect(() => {
    if (done) return;
    // Meadow keeps preparing its interactive scene behind the accessible page.
    if (phase === "loading" && !slow) {
      const delay = window.setTimeout(() => setSlow(true), 24000);
      return () => window.clearTimeout(delay);
    }
    const advance = () => setPhase(studio ? "done" : "studio");
    // Never strand visitors when autoplay is blocked or a video stalls.
    const timeout = phase === "loading" ? 36000 : studio ? 10500 : 5000;
    const timer = window.setTimeout(advance, timeout);
    const key = (event: KeyboardEvent) => {
      if (event.repeat || event.defaultPrevented) return;
      if (event.key === "Escape") setPhase("done");
      if (event.key === "Enter" && event.target === document.body) advance();
    };
    window.addEventListener("keydown", key);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", key);
    };
  }, [phase, studio, done, slow]);

  useEffect(() => {
    if (done) return;
    const siblings = Array.from(ref.current!.parentElement!.children).filter(
      (node): node is HTMLElement =>
        node instanceof HTMLElement && node !== ref.current && !node.inert,
    );
    for (const node of siblings) node.inert = true;
    return () => {
      for (const node of siblings) node.inert = false;
    };
  }, [done]);

  useEffect(() => {
    if (phase !== "loading") return;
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
      if (shown === 100) setPhase("ready");
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  function confirm() {
    if (!muted) void new Audio("/intro/confirm.wav").play().catch(() => {});
    setPhase(studio ? "done" : "studio");
  }

  return (
    <div
      className="overture"
      ref={ref}
      data-done={done || undefined}
      data-lenis-prevent={done ? undefined : ""}
      inert={done}
      data-studio={studio || undefined}
    >
      {!done && (
        <>
          {studioClip && (
            <video
              key={studio ? "studio" : "loading"}
              src={studio ? studioClip : "/intro/downloading.mp4"}
              autoPlay
              playsInline
              muted={muted}
              loop={!studio}
              disablePictureInPicture
              aria-hidden="true"
              onTimeUpdate={
                studio
                  ? undefined
                  : (event) => {
                      const video = event.currentTarget;
                      const focus = [66, 26, 62, 66, 28][Math.floor(video.currentTime / 12)] ?? 66;
                      video.style.objectPosition = focus + "% center";
                    }
              }
              onEnded={studio ? () => setPhase("done") : undefined}
              onError={studio ? () => setPhase("done") : undefined}
            />
          )}
          <button
            id="sound-btn"
            type="button"
            aria-label={muted ? "Enable intro sound" : "Mute intro sound"}
            onClick={() => setMuted(!muted)}
          >
            {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
          </button>
          {!studio && (
            <>
              <div className="intro-mark">
                <b aria-hidden="true">
                  MK<sup>✦</sup>
                </b>
                Mubeen Khalid
              </div>
              <div className="passage">
                <span role="status">{stage(0)}</span>
                <output aria-hidden="true">0%</output>
                <div aria-hidden="true" />
              </div>
            </>
          )}
          {(phase !== "loading" || slow) && (
            <button className="intro-start" type="button" onClick={confirm}>
              {studio ? "Enter portfolio" : "Start"} <ArrowRight size={18} />
            </button>
          )}
        </>
      )}
    </div>
  );
}
