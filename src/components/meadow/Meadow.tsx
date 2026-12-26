import { useEffect, useRef } from "react";
import { ramp, threshold } from "./journey";
import { portalHref, portalReturnPhase, shouldEnterPortal } from "./portal";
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
    const sound = page.querySelector("audio");
    const curtain = page.querySelector<HTMLElement>(".curtain");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let available = false;
    let started = false;
    let travel = 0;
    const view: View = {
      width: 0,
      height: 0,
      phase: 0,
      inner,
      instrument: 1,
      reduced: motion.matches,
    };
    let world: Awaited<ReturnType<typeof createWorld>> = null;
    let destroyed = false;
    let id = 0,
      last = 0;
    let dragging: number | null = null;
    let prevX = 0,
      prevY = 0;
    let prefetched = false;
    let armed = false;
    let portalTimer: ReturnType<typeof setTimeout> | undefined;
    let leaving = false;
    const returnKey = "meadow.portal.return";
    function hasReturnMarker() {
      try { return sessionStorage.getItem(returnKey) === "yes"; } catch { return false; }
    }
    let returning = !inner && (hasReturnMarker() || window.history.state?.meadowPortalReturn === true);
    // Only a new deliberate gesture can re-arm the portal after the browser returns.
    let needsInteraction = returning;
    function allowReentry() {
      if (!returning && view.phase < 98) needsInteraction = false;
    }
    function cancelPortal() {
      if (portalTimer !== undefined) clearTimeout(portalTimer);
      portalTimer = undefined;
    }
    function prefetchPortal() {
      if (prefetched) return;
      prefetched = true;
      // A document and its first still are lightweight; do not preload the large videos.
      for (const href of [
        portalHref,
        matchMedia("(max-aspect-ratio: 899/1000)").matches
          ? "/portal/scene/phone.webp" : "/portal/scene/wide.webp",
      ]) {
        const link = document.createElement("link");
        link.rel = "prefetch";
        link.href = href;
        document.head.append(link);
      }
    }
    function checkPortal(phase: number, live: boolean, black: number) {
      if (inner || leaving || returning) return;
      if (live && phase < 99.5 && !needsInteraction) armed = true;
      if (live && phase >= 86) prefetchPortal();
      const ready = live && !!world && container.classList.contains("painted");
      if (!shouldEnterPortal(phase, black, ready, armed)) {
        cancelPortal();
        return;
      }
      if (portalTimer !== undefined) return;
      // Let the existing door finish closing and the black curtain paint.
      portalTimer = setTimeout(() => {
        portalTimer = undefined;
        if (destroyed || !shouldEnterPortal(view.phase, threshold(view.phase).black,
          !!world && !view.reduced && !canvas.dataset["lost"], armed)) return;
        leaving = true;
        window.history.scrollRestoration = "manual";
        try { sessionStorage.setItem(returnKey, "yes"); } catch { /* optional marker */ }
        window.history.replaceState({ ...window.history.state, meadowPortalReturn: true }, "");
        window.location.assign(portalHref);
      }, 240);
    }
    function onPageShow(event: PageTransitionEvent) {
      if (inner || !event.persisted || (!hasReturnMarker() && !window.history.state?.meadowPortalReturn)) return;
      leaving = false;
      returning = true;
      needsInteraction = true;
      armed = false;
      scroll();
    }

    const animate = (now: number) => {
      id = 0;
      if (
        !world ||
        view.reduced ||
        destroyed ||
        document.hidden ||
        canvas.dataset["lost"] ||
        (inner && scrollY > view.height)
      )
        return;
      if (studio) view.instrument = Number(studio.dataset["instrument"]);
      world.render(view, Math.min(0.075, (now - last) / 1000));
      last = now;
      container.classList.add("painted");
      if (!inner) checkPortal(view.phase, available && !view.reduced && !canvas.dataset["lost"], threshold(view.phase).black);
      if (!view.reduced && view.phase < 100) id = requestAnimationFrame(animate);
    };
    const wake = () => {
      if (world && !id && !view.reduced) id = requestAnimationFrame(animate);
    };
    const scroll = () => {
      view.reduced = motion.matches;
      if (view.reduced) container.classList.remove("painted");
      page.classList.toggle("scrolled", scrollY > 36);
      if (!inner) {
        const live = available && !view.reduced && !canvas.dataset["lost"];
        page.classList.toggle("touring", live);
        // Preserve the point on the trail when rotating a phone or resizing.
        const length = live ? page.offsetHeight - innerHeight : 0;
        if (length && travel && length !== travel) {
          window.scrollTo({ top: (length * view.phase) / 100, behavior: "instant" });
        }
        travel = length;
        if (returning && (length || !available)) {
          returning = false;
          try { sessionStorage.removeItem(returnKey); } catch { /* optional marker */ }
          const { meadowPortalReturn: _return, ...rest } = window.history.state ?? {};
          window.history.replaceState(rest, "");
          if (length) window.scrollTo({ top: (length * portalReturnPhase) / 100, behavior: "instant" });
        }
        let phase = travel ? Math.min(100, (100 * Math.max(0, scrollY)) / travel) : 0;
        // Browser restoration can happen *after* hydration. Never strand a
        // returning visitor beneath the opaque curtain or immediately re-enter.
        if (needsInteraction && travel && phase > 98.5) {
          window.scrollTo({ top: (travel * portalReturnPhase) / 100, behavior: "instant" });
          phase = portalReturnPhase;
        }
        view.phase = phase;
        page.classList.toggle("past-intro", phase > 3.3);
        page.classList.toggle("through", phase >= 97);
        const { veil, black } = threshold(phase);
        if (curtain) {
          curtain.style.background = black > 0 ? "black" : "#ffedbe";
          curtain.style.opacity = String(Math.max(veil, black));
        }
        checkPortal(phase, live, black);
        if (sound) {
          sound.volume =
            (0.78 -
              0.5 * ramp(phase, 44, 51) +
              0.21 * ramp(phase, 63, 67) -
              0.35 * ramp(phase, 69, 91)) *
            (1 - ramp(phase, 94, 99.85));
        }
        page.style.setProperty("--edge", String(1 - ramp(phase, 0.2, 3.3)));
        page.style.setProperty("--read", String(live ? (phase - 10) / 9.5 : 1));
        chapters.forEach(({ element, from, to }) => {
          const opacity = live
            ? ramp(phase, from, from + 1.4) * (1 - ramp(phase, to - 1.6, to))
            : 1;
          element.inert = opacity === 0;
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
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("wheel", allowReentry, { passive: true });
    window.addEventListener("touchstart", allowReentry, { passive: true });
    window.addEventListener("pointerdown", allowReentry, { passive: true });
    window.addEventListener("keydown", allowReentry);
    window.addEventListener("pointermove", move);
    page.addEventListener("pointerdown", down);
    page.addEventListener("lostpointercapture", up);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restored);
    motion.addEventListener("change", start);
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
        alpha: false,
        powerPreference: "high-performance",
      });
      scroll();
      if (!available) return;
      Promise.all([import("./world"), img.decode()])
        .then(async ([{ createWorld }]) => {
          if (destroyed) return;
          const created = await createWorld(canvas, img, inner);
          if (destroyed) {
            created?.dispose();
            return;
          }
          world = created;
          if (!world) {
            available = false;
            scroll();
          }
          wake();
        })
        .catch((error) => {
          if (destroyed) return;
          available = false;
          scroll();
          console.warn("Unable to start the 3D landscape. Using the still scene.", error);
        });
    }
    start();
    if (!inner && location.hash)
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
    return () => {
      destroyed = true;
      cancelPortal();
      cancelAnimationFrame(id);
      world?.dispose();
      resize.disconnect();
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("wheel", allowReentry);
      window.removeEventListener("touchstart", allowReentry);
      window.removeEventListener("pointerdown", allowReentry);
      window.removeEventListener("keydown", allowReentry);
      window.removeEventListener("pointermove", move);
      page.removeEventListener("pointerdown", down);
      page.removeEventListener("lostpointercapture", up);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      motion.removeEventListener("change", start);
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
      {!inner && <div aria-hidden="true" className="curtain" />}
    </>
  );
}
