import { useEffect, useRef } from "react";
import { ramp } from "./journey";
import { timeline, studyOffset } from "./portal";
import { Soundscape } from "./soundscape";
import type { mountStudy } from "../../../portal-source/site/src/embedded.js";
import type { createWorld, View } from "./world";

export function Meadow({ inner = false }: { inner?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = ref.current!;
    const canvas = container.querySelector("canvas")!;
    const page = container.parentElement!;
    const chapters = Array.from(page.querySelectorAll<HTMLElement>("[data-from]"), (element) => ({
      element,
      from: Number(element.dataset["from"]),
      to: Number(element.dataset["to"]),
    }));
    const studio = page.querySelector<HTMLElement>("[data-instrument]");
    const host = page.querySelector<HTMLElement>(".thread-host");
    const track = page.querySelector<HTMLElement>(".study-track");
    const sound = inner ? null : new Soundscape(page);
    let study: ReturnType<typeof mountStudy> | undefined;
    let loading = false;
    let approach = 1,
      continuation = 1;
    let position = timeline(0, 1, 1);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let available = false;
    let started = false;
    let travel = 0;
    const view: View = {
      width: 0,
      height: 0,
      phase: 0,
      inner,
      instrument: 0,
      reduced: motion.matches,
    };
    let world: ReturnType<typeof createWorld> = null;
    let destroyed = false;
    let populated = inner;
    let id = 0,
      last = 0;
    let dragging: number | null = null;
    let prevX = 0,
      prevY = 0;
    function seek(fraction: number) {
      window.scrollTo({
        top: studyOffset(fraction, approach, continuation),
        behavior: motion.matches ? "instant" : "smooth",
      });
    }
    function prepare() {
      if (!host || !sound || study || loading) return;
      loading = true;
      import("../../../portal-source/site/src/embedded.js")
        .then(({ mountStudy }) => {
          if (!destroyed) {
            study = mountStudy(host, sound, seek);
            wake();
          }
        })
        .catch((error) => {
          loading = false;
          console.warn("Unable to prepare One Thread", error);
        });
    }

    const animate = (now: number) => {
      id = 0;
      if (destroyed || document.hidden || (inner && scrollY > view.height)) return;
      const live = available && !view.reduced && !canvas.dataset["lost"];
      const inside = live ? position.inside : !inner && scrollY >= approach - 1;
      if (study && (inside || (live && view.phase >= 93))) {
        study.draw(
          position.story,
          position.footer,
          live ? position.reveal : 1,
          live ? position.push : 1,
          now,
        );
      } else study?.pause();
      const outside = live && !inside && (populated || view.phase < 3.4);
      if (world && outside) {
        if (studio) view.instrument = Number(studio.dataset["instrument"]);
        world.render(view, Math.min(0.075, Math.max(0, (now - last) / 1000)));
        container.classList.add("painted");
      }
      last = now;
      if ((world && outside) || (inside && study && !view.reduced)) wake();
    };
    function wake() {
      if (!id && !destroyed && !document.hidden) id = requestAnimationFrame(animate);
    }
    const scroll = () => {
      view.reduced = motion.matches;
      if (view.reduced) container.classList.remove("painted");
      page.classList.toggle("scrolled", scrollY > 36);
      if (!inner && track && host) {
        const live = available && !view.reduced && !canvas.dataset["lost"];
        page.classList.toggle("touring", live);
        const nextApproach = Math.max(1, track.offsetTop - (live ? innerHeight : 0));
        const nextContinuation = Math.max(1, track.offsetHeight - (live ? 0 : innerHeight));
        const length = nextApproach + nextContinuation;
        if (travel && live && length !== travel) {
          const top =
            position.phase < 100
              ? position.phase * 0.01 * nextApproach
              : nextApproach + ((scrollY - approach) * nextContinuation) / continuation;
          window.scrollTo({ top, behavior: "instant" });
        }
        approach = nextApproach;
        continuation = nextContinuation;
        travel = live ? length : 0;
        position = timeline(scrollY, approach, continuation);
        const phase = live ? position.phase : 0;
        view.phase = phase;
        const inside = live ? position.inside : scrollY >= approach - 1;
        page.classList.toggle("past-intro", phase > 3.3);
        page.classList.toggle("through", inside);
        host.hidden = !(inside || (live ? phase >= 93 : scrollY > approach - innerHeight));
        if (!live) host.style.clipPath = "inset(" + Math.max(0, approach - scrollY) + "px 0 0)";
        else host.style.removeProperty("clip-path");
        host.inert = !inside || (live && position.reveal < 0.5);
        if (position.phase > 78 || !host.hidden) prepare();
        sound?.move(inside ? Math.max(98, position.phase) : phase);
        page.style.setProperty("--descent", String(ramp(phase, 0, 3.4)));
        page.style.setProperty("--enter", String(ramp(phase, 93.8, 96.3)));
        page.style.setProperty("--read", String(live ? (phase - 10) / 9.5 : 1));
        chapters.forEach(({ element, from, to }) => {
          const cover = element.classList.contains("intro");
          const opacity =
            live && !cover ? ramp(phase, from, from + 1.4) * (1 - ramp(phase, to - 1.6, to)) : 1;
          element.inert = opacity === 0 || (cover && phase >= 3.4);
          element.style.setProperty("--appear", String(opacity));
          element.style.setProperty(
            "--lift",
            (1 - opacity) * (phase - from < 1.4 ? 1 : -1) * 5 + "svh",
          );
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
        if (!inner && view.phase < 9 && event.pointerType !== "touch")
          world?.gust(event.clientX / view.width, event.movementX / view.width);
        page.classList.toggle("over-wing", !!hit(event));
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
      scroll();
      cancelAnimationFrame(id);
      id = 0;
    }
    function restored() {
      delete canvas.dataset["lost"];
      scroll();
      wake();
    }
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("pointermove", move);
    page.addEventListener("pointerdown", down);
    page.addEventListener("lostpointercapture", up);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restored);
    motion.addEventListener("change", start);
    window.addEventListener("resize", scroll);
    document.addEventListener("visibilitychange", wake);
    const img = container.querySelector("img")!;
    function start() {
      if (motion.matches || started) {
        scroll();
        return;
      }
      started = true;
      available = !!canvas.getContext("webgl2", {
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
      scroll();
      if (!available) return;
      Promise.all([import("./world"), img.decode()])
        .then(async ([{ createWorld }]) => {
          if (destroyed) return;
          world = createWorld(canvas, img, inner);
          if (!world) {
            available = false;
            scroll();
            return;
          }
          wake();
          try {
            await world.populate();
          } finally {
            populated = true;
            if (destroyed) world.dispose();
          }
          wake();
        })
        .catch((error) => {
          if (destroyed) return;
          available = false;
          container.classList.remove("painted");
          scroll();
          console.warn("Unable to start the 3D landscape. Using the still scene.", error);
        });
    }
    start();
    if (!inner && location.hash)
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
    return () => {
      destroyed = true;
      study?.dispose();
      sound?.dispose();
      cancelAnimationFrame(id);
      if (populated) world?.dispose();
      resize.disconnect();
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("pointermove", move);
      page.removeEventListener("pointerdown", down);
      page.removeEventListener("lostpointercapture", up);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      motion.removeEventListener("change", start);
      window.removeEventListener("resize", scroll);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [inner]);
  return (
    <>
      <div className="meadow" ref={ref} aria-hidden="true">
        <img src="/meadow/alpine.webp" alt="" fetchPriority="high" />
        <div className="wing-still" />
        <canvas />
      </div>
      {!inner && <div className="thread-host" hidden />}
    </>
  );
}
