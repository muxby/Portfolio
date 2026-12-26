import { useEffect, useRef } from "react";
import type { createWorld, View } from "./world";

export function Meadow({ inner = false }: { inner?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = ref.current!;
    const canvas = container.querySelector("canvas")!;
    const page = container.parentElement!;
    const chapters = Array.from(page.querySelectorAll<HTMLElement>("[data-stop]"));
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const view: View = { width: 0, height: 0, phase: 0, inner, reduced: motion.matches };
    let world: ReturnType<typeof createWorld> = null;
    let destroyed = false;
    let id = 0,
      last = 0;
    let dragging: number | null = null;
    let prevX = 0,
      prevY = 0;

    const animate = (now: number) => {
      id = 0;
      if (
        !world ||
        destroyed ||
        document.hidden ||
        canvas.dataset["lost"] ||
        (inner && scrollY > view.height)
      )
        return;
      world.render(view, Math.min(0.075, (now - last) / 1000));
      last = now;
      container.classList.add("painted");
      if (!view.reduced) id = requestAnimationFrame(animate);
    };
    const wake = () => {
      if (world && !id) id = requestAnimationFrame(animate);
    };
    const scroll = () => {
      view.reduced = motion.matches;
      page.classList.toggle("scrolled", scrollY > 36);
      if (!inner) {
        // An expanded project can be taller than the viewport. Hold its
        // composition until the next section actually enters the frame.
        const height = chapters[0]!.offsetHeight;
        const phase = chapters.slice(1).reduce((value, chapter) => {
          const top = chapter.getBoundingClientRect().top;
          return value + Math.max(0, Math.min(1, 1 - top / height));
        }, 0);
        view.phase = phase;
        page.classList.toggle("past-intro", phase > 0.15);
        page.style.setProperty("--edge", String(Math.max(0, 1 - 5 * Math.min(phase, 4 - phase))));
        chapters.forEach((chapter, i) => {
          const offset = Math.max(-1, Math.min(1, phase - i));
          const opacity = Math.max(0, Math.min(1, (0.36 - Math.abs(offset)) * 5));
          chapter.style.setProperty("--appear", String(opacity));
          chapter.style.setProperty("--lift", offset * 74 + "svh");
          chapter.style.setProperty("--pin", offset * 100 + "svh");
          chapter.classList.toggle("between", opacity === 0);
        });
      }
      wake();
    };
    const resize = new ResizeObserver(() => {
      view.width = container.clientWidth;
      view.height = container.clientHeight;
      scroll();
    });
    resize.observe(container);
    resize.observe(page);
    view.width = container.clientWidth;
    view.height = container.clientHeight;
    scroll();

    function focus(event: FocusEvent) {
      const element = event.target as HTMLElement;
      const section = element.closest<HTMLElement>("[data-stop]");
      if (!section || !element.matches(":focus-visible")) return;
      if (Math.abs(chapters.indexOf(section) - view.phase) > 0.15) {
        section.scrollIntoView({ block: "nearest", behavior: "instant" });
      }
    }
    function hit(event: PointerEvent) {
      return (
        world?.hover(event.clientX, event.clientY) &&
        !(event.target as Element).closest("a,button,summary,[data-copy]")
      );
    }
    function down(event: PointerEvent) {
      if (!event.isPrimary || event.button !== 0 || !hit(event) || view.reduced) return;
      dragging = event.pointerId;
      prevX = event.clientX;
      prevY = event.clientY;
      page.setPointerCapture(dragging);
      page.classList.add("spinning");
    }
    function move(event: PointerEvent) {
      if (!event.isPrimary || view.reduced) return;
      if (dragging === event.pointerId) {
        world?.turn(event.clientX - prevX, event.clientY - prevY);
        prevX = event.clientX;
        prevY = event.clientY;
      } else {
        page.classList.toggle("over-knot", !!hit(event));
      }
    }
    function up(event: PointerEvent) {
      if (event.pointerId === dragging) {
        dragging = null;
        page.classList.remove("spinning");
      }
    }
    function lost() {
      canvas.dataset["lost"] = "true";
      container.classList.remove("painted");
      cancelAnimationFrame(id);
      id = 0;
    }
    function restored() {
      delete canvas.dataset["lost"];
      wake();
    }
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("pointermove", move);
    page.addEventListener("focusin", focus);
    page.addEventListener("pointerdown", down);
    page.addEventListener("lostpointercapture", up);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restored);
    motion.addEventListener("change", scroll);
    document.addEventListener("visibilitychange", wake);
    const img = container.querySelector("img")!;
    Promise.all([import("./world"), img.decode()])
      .then(([{ createWorld }]) => {
        if (destroyed) return;
        world = createWorld(canvas, img, inner);
        wake();
      })
      .catch((error) => {
        console.warn("Unable to start the 3D landscape. Using the still scene.", error);
      });
    return () => {
      destroyed = true;
      cancelAnimationFrame(id);
      world?.dispose();
      resize.disconnect();
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("pointermove", move);
      page.removeEventListener("focusin", focus);
      page.removeEventListener("pointerdown", down);
      page.removeEventListener("lostpointercapture", up);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      motion.removeEventListener("change", scroll);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [inner]);
  return (
    <div className="meadow" ref={ref} aria-hidden="true">
      <img src="/meadow/alpine.webp" alt="" fetchPriority="high" />
      <div className="knot-still" />
      <canvas />
    </div>
  );
}
