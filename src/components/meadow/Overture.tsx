import { useEffect, useRef } from "react";

// A tiny inline landscape can paint before fonts, texture maps or Three.js arrive.
export function Overture() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const page = el.parentElement!;
    const meter = el.querySelector("output")!;
    const route = el.querySelector<SVGPathElement>(".light-route")!;
    const spark = el.querySelector<SVGGElement>(".travel-light")!;
    const total = route.getTotalLength();
    const label = el.querySelector<HTMLElement>(".passage-label")!;
    let shown = 0,
      frame = 0;
    const finish = () => {
      el.dataset["done"] = "true";
      cancelAnimationFrame(frame);
    };
    let previous = performance.now();
    const tick = (now: number) => {
      if (el.dataset["done"]) return;
      const goal = Number(page.dataset["loadingProgress"] || 0);
      const dt = now - previous;
      previous = now;
      shown += Math.min(dt * 0.16, (goal - shown) * (1 - Math.exp(-dt / 93)));
      if (goal - shown < 0.15) shown = goal;
      const p = route.getPointAtLength((total * shown) / 100);
      spark.setAttribute("transform", `translate(${p.x} ${p.y})`);
      route.style.strokeDashoffset = String(100 - shown);
      meter.textContent = Math.round(shown) + "%";
      label.textContent =
        shown >= 99
          ? "Ready to explore"
          : shown >= 85
            ? "Lighting the railway"
            : shown >= 42
              ? "Growing the forest"
              : "Waking the meadow";
      if (shown === 100) finish();
      else frame = requestAnimationFrame(tick);
    };
    tick(previous);
    const timeout = window.setTimeout(finish, 20000);
    return () => {
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div className="overture" ref={ref}>
      <div className="night-sky" aria-hidden="true">
        {Array.from({ length: 60 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 73.537) % 100) + "%",
              top: ((i * 13.79) % 58) + "%",
              animationDelay: -(i % 7) * 0.48 + "s",
            }}
          />
        ))}
      </div>
      <div className="night-title">
        <span>Mubeen Khalid</span>
        <strong>Into the wild</strong>
      </div>
      <svg
        aria-hidden="true"
        className="range-art"
        viewBox="0 0 1000 440"
        preserveAspectRatio="xMidYMax slice"
      >
        <defs>
          <radialGradient id="moonlight">
            <stop stopColor="#fbd799" stopOpacity=".55" />
            <stop offset="1" stopColor="#fbd799" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="pines" x2="0" y2="1">
            <stop stopColor="#173d3c" />
            <stop offset="1" stopColor="#06171b" />
          </linearGradient>
          <path
            id="fir"
            d="M0 0 -5 14 -2 13 -9 23 -4 22 -12 34 -6 32 -14 44 -2 41 -2 49 2 49 2 41 14 44 6 32 12 34 4 22 9 23 2 13 5 14Z"
          />
        </defs>
        <g className="moon">
          <circle cx="500" cy="179" r="168" fill="url(#moonlight)" />
          <circle cx="500" cy="179" r="49" fill="#ffe3ac" />
        </g>
        <path
          fill="#54817a"
          d="M0 108 160 129 228 90 294 150 357 128 385 159 416 145 478 185 506 174 531 189 610 119 643 151 723 82 844 152 1000 95V440H0Z"
        />
        <path
          fill="#315e5b"
          d="M0 135 80 98 237 208 326 169 435 215 476 201 544 226 645 172 676 188 810 101 907 176 1000 119V440H0Z"
        />
        {[0, 1, 2].map((k) => (
          <g
            key={k}
            fill={["#204746", "url(#pines)", "#06171b"][k]}
            transform={`translate(0 ${k * 59})`}
          >
            <path d="M0 122 Q300 177 480 264 Q710 176 1000 124V440H0Z" />
            {Array.from({ length: 130 }, (_, i) => {
              const x = i * 7.8;
              const y = 266 - Math.abs(500 - x) * 0.29;
              const size = 0.4 + ((i * 17.29) % 1) * (0.45 + k * 0.42);
              return (
                <use
                  key={i}
                  href="#fir"
                  transform={`translate(${x} ${y - size * 39}) scale(${size})`}
                />
              );
            })}
          </g>
        ))}
      </svg>
      <div className="passage">
        <svg viewBox="0 0 400 64" aria-hidden="true">
          <path
            id="passage-line"
            d="M10 50 C85 50 92 14 161 31 S244 55 293 26 S355 35 390 16"
            stroke="#ebddbb55"
            strokeDasharray="2 5"
            fill="none"
          />
          <path
            className="light-route"
            d="M10 50 C85 50 92 14 161 31 S244 55 293 26 S355 35 390 16"
            pathLength="100"
            stroke="#ffcc7b"
            strokeDasharray="100"
            strokeDashoffset="100"
            fill="none"
          />
          <g className="travel-light" transform="translate(10 50)">
            <circle r="19" fill="url(#moonlight)" />
            <circle r="3" fill="#fff7cc" />
          </g>
        </svg>
        <div>
          <span className="passage-label" role="status">
            Waking the meadow
          </span>
          <output aria-hidden="true">0%</output>
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          if (ref.current) ref.current.dataset["done"] = "true";
        }}
      >
        Skip intro ↗
      </button>
    </div>
  );
}
