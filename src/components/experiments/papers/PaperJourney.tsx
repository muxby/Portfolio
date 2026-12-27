import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { DEFAULT_CURL, DEFAULT_SPEED, PAPER_COUNT, paperExhibits } from "./motion";
import "./papers.css";

const colors = [
  "#ff4d00",
  "#ff4d00",
  "#1d1d1f",
  "#2563eb",
  "#ff8539",
  "#ff4d00",
  "#10b981",
  "#38bdf8",
];

export function PaperJourney() {
  const [curl, setCurl] = useState(DEFAULT_CURL);
  const [speed, setSpeed] = useState(DEFAULT_SPEED);
  const [wireframe, setWireframe] = useState(false);
  const [reset, setReset] = useState(0);
  const [animated, setAnimated] = useState(false);
  const journey = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const links = useRef(new Map<number, HTMLAnchorElement>());
  const settings = useRef({ curl, speed, wireframe, reset });
  useEffect(() => {
    settings.current = { curl, speed, wireframe, reset };
  }, [curl, speed, wireframe, reset]);
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    let dispose: (() => void) | undefined;
    let version = 0;
    let mounted = true;
    async function setup() {
      const id = ++version;
      dispose?.();
      dispose = undefined;
      setAnimated(false);
      if (query.matches) return;
      try {
        const { createPaperRenderer } = await import("./renderer");
        if (!mounted || id !== version || !canvas.current || !stage.current || !journey.current)
          return;
        dispose = createPaperRenderer(
          canvas.current,
          stage.current,
          journey.current,
          links.current,
          () => settings.current,
          () => {
            if (mounted && version === id) setAnimated(true);
          },
          () => {
            if (mounted && version === id) {
              dispose?.();
              dispose = undefined;
              setAnimated(false);
            }
          },
        );
      } catch {
        if (mounted && version === id) setAnimated(false);
      }
    }
    void setup();
    query.addEventListener("change", setup);
    return () => {
      mounted = false;
      ++version;
      dispose?.();
      query.removeEventListener("change", setup);
    };
  }, []);
  function restack() {
    setReset((n) => n + 1);
    journey.current?.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      block: "start",
    });
  }
  return (
    <main
      id="top"
      className="paper-journey"
      ref={journey}
      data-paper-count={PAPER_COUNT}
      data-animated={animated}
    >
      <div className="paper-sticky">
        <header className="paper-intro">
          <p className="paper-kicker">
            MUBEEN KHALID <span>/</span> INTERACTIVE STUDIES
          </p>
          <div className="paper-heading">
            <h1>
              Experiments<span>.</span>
            </h1>
            <p>
              Five interactive worlds.
              <br /> Scroll through the paper archive and open a study.
            </p>
          </div>
        </header>
        <section
          id="collection"
          className="paper-stage"
          ref={stage}
          aria-label="Interactive experiment papers"
        >
          <canvas ref={canvas} aria-hidden="true" className="paper-canvas" />
          <div className="paper-deck">
            {paperExhibits.map((item, i) => {
              const body = (
                <>
                  <small>
                    SHEET {String(i + 1).padStart(2, "0")} {item && <span>EXP {item.number}</span>}
                  </small>
                  <span
                    className={"paper-mark mark-" + (i % 3)}
                    style={{ backgroundColor: colors[i % 8] }}
                    aria-hidden="true"
                  >
                    {item?.number}
                  </span>
                  <strong>{item?.title ?? "Motion study"}</strong>
                  <span className="paper-medium">{item?.medium ?? "Paper / Spatial study"}</span>
                  {item && (
                    <span className="paper-open">
                      Open experiment <ArrowUpRight size={14} />
                    </span>
                  )}
                </>
              );
              if (!item)
                return (
                  <div key={i} className="paper-sheet decorative" data-paper={i} aria-hidden="true">
                    {body}
                  </div>
                );
              const props = {
                className: "paper-sheet paper-link",
                "data-paper": i,
                "aria-label": `Open ${item.title}: ${item.description}`,
                ref: (element: HTMLAnchorElement | null) => {
                  if (element) links.current.set(i, element);
                  else links.current.delete(i);
                },
              };
              return "href" in item ? (
                <a key={i} {...props} href={item.href}>
                  {body}
                </a>
              ) : (
                <Link key={i} {...props} to={item.to}>
                  {body}
                </Link>
              );
            })}
          </div>
        </section>
        <div className="paper-caption">
          <span>
            16 SHEETS / {String(paperExhibits.filter(Boolean).length).padStart(2, "0")} EXPERIMENTS
          </span>
          <span>
            SCROLL TO EXPLORE <ArrowDown size={13} />
          </span>
        </div>
        <section className="paper-controls" aria-label="Paper animation settings">
          <label>
            <span>
              PAPER CURL / WARP <output>{curl.toFixed(2)}</output>
            </span>
            <input
              type="range"
              min="0"
              max="1.5"
              step="0.05"
              value={curl}
              onChange={(e) => setCurl(Number(e.target.value))}
            />
          </label>
          <label>
            <span>
              ORBIT SPEED <output>{speed.toFixed(1)}x</output>
            </span>
            <input
              type="range"
              min="0"
              max="3"
              step="0.1"
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
            />
          </label>
          <div className="paper-actions">
            <button type="button" aria-pressed={wireframe} onClick={() => setWireframe((v) => !v)}>
              Wireframe: {wireframe ? "ON" : "OFF"}
            </button>
            <button type="button" onClick={restack}>
              Re-stack Papers
            </button>
          </div>
          {!animated && (
            <p className="paper-static-note">
              Static paper collection. Motion settings apply when 3D animation is available.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
