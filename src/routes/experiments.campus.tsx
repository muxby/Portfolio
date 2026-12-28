import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { mount } from "@/components/experiments/campus/atlas";
import "@/components/experiments/campus/atlas.css";

export const Route = createFileRoute("/experiments/campus")({
  head: () => ({
    meta: [
      { title: "Campus Atlas | Mubeen Khalid" },
      {
        name: "description",
        content: "Explore a coastal city inspired by Pakistan’s universities, from FAST Islamabad to the clock tower at GIKI.",
      },
    ],
  }),
  component: Atlas,
});

function Atlas() {
  const frame = useRef<HTMLCanvasElement>(null);
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (frame.current && host.current) return mount(host.current, frame.current);
  }, []);
  return (
    <main className="campus-atlas" aria-label="Campus Atlas">
      <div className="ca-frame">
        <canvas ref={frame} aria-label="Interactive campus city. Use the campus directory for keyboard navigation." />
        <div className="ca-ui" ref={host} />
        <Link className="ca-back ca-glass" to="/experiments" aria-label="Back to Experiments" title="Back to Experiments">
          <svg width="24" height="24" fill="none" stroke="white" strokeWidth="1.6" aria-hidden="true">
            <path d="M4 15L12 8L20 15" />
          </svg>
        </Link>
        <noscript><p className="ca-progress">Enable JavaScript for the interactive campus tour.</p></noscript>
      </div>
    </main>
  );
}
