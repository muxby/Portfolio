import { Overture } from "./Overture";
import { useEffect, useRef } from "react";
import { ramp } from "./journey";
import { scrollFraction, skillPage, toolkit } from "./toolkit";
import { retryAsset, retryUrl } from "./assetRetry";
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
    function progress(n: number) {
      if (!inner && !destroyed) page.dataset["loadingProgress"] = String(n);
    }
    const intro = page.querySelector<HTMLElement>(".overture");
    const chapters = Array.from(page.querySelectorAll<HTMLElement>("[data-from]"), (element) => ({
      element,
      copy: element.querySelector<HTMLElement>(":scope > [data-copy]"),
      role: element.dataset["role"],
      rail: element.classList.contains("rail-note"),
      cover: element.classList.contains("intro"),
      skills: element.classList.contains("toolkit"),
      from: Number(element.dataset["from"]),
      to: Number(element.dataset["to"]),
    }));
    const coverPanel = page.querySelector<HTMLElement>(".moment.intro");
    const controls = page.querySelectorAll<HTMLElement>(".site-header, .sound");
    const statement = page.querySelector<HTMLElement>(".statement");
    const skillPages = page.querySelectorAll<HTMLElement>(".toolkit-group");

    let activeSkill = -1;
    const host = page.querySelector<HTMLElement>(".thread-host");
    const track = page.querySelector<HTMLElement>(".study-track");
    const sound = inner ? null : new Soundscape(page);
    let study: ReturnType<typeof mountStudy> | undefined;
    let studyReady: Promise<void> | undefined;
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
    let populated = false;
    let readyForFrame = false;
    let smoothedPhase: number | undefined;
    let retryTimer = 0;
    let recoveryAttempts = 0;
    let scrollDirty = false;
    let initialAnchor = inner ? "" : location.hash.slice(1);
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
      if (destroyed || !host || !sound) return;
      // A deep link, an online event and startup can all ask for the same
      // renderer. They must wait for the same mount, including its retries.
      studyReady ??= retryAsset(async () => {
        if (destroyed) return;
        const { mountStudy } = await import("../../../portal-source/site/src/embedded.js");
        if (destroyed) return;
        study = mountStudy(host, sound, seek);
        wake();
        await study.ready;
      }).catch((error) => {
        console.warn("Unable to prepare One Thread", error);
      });
      return studyReady;
    }

    const animate = (now: number) => {
      id = 0;
      if (destroyed || document.hidden || (inner && scrollY > view.height)) return;
      if (scrollDirty) scroll(false);
      // Leave the GPU free for shader compilation behind the opaque intro.
      // Skipping only uncovers the page, it never cancels asset preparation.
      if (intro && !intro.dataset["done"] && !readyForFrame && !view.reduced) {
        wake();
        return;
      }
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
      // Show the interactive meadow as soon as it is ready. Keep the
      // accessible page scrollable until the rest of the route can render.
      const preview =
        !populated && scrollY < view.height && !view.reduced && !canvas.dataset["lost"];
      const outside = (live && !inside) || preview;
      if (world && outside) {
        const dt = Math.min(0.075, Math.max(0, (now - last) / 1000));
        const target = view.phase;
        // Snap long navigation jumps; damp only ordinary wheel/touch movement.
        smoothedPhase =
          smoothedPhase === undefined ||
          Math.abs(target - smoothedPhase) > 4 ||
          Math.abs(target - smoothedPhase) < 0.001
            ? target
            : smoothedPhase +
              (target - smoothedPhase) * (1 - Math.exp(-dt * (20 + 38 * ramp(target, 96, 97.7))));
        world.render({ ...view, phase: smoothedPhase }, dt);
        if (!container.classList.contains("painted")) container.classList.add("painted");
      }
      if (readyForFrame) {
        readyForFrame = false;
        progress(100);
      }
      last = now;
      if ((world && outside) || (inside && study && !view.reduced)) wake();
    };
    function wake() {
      if (!id && !destroyed && !document.hidden) id = requestAnimationFrame(animate);
    }
    const scroll = (measure = true) => {
      scrollDirty = false;
      view.reduced = motion.matches;
      if (view.reduced) container.classList.remove("painted");
      page.classList.toggle("scrolled", scrollY > 36);
      if (!inner && track && host) {
        const live = available && !view.reduced && !canvas.dataset["lost"];
        const wasTouring = page.classList.contains("touring");
        const activeChapter =
          !wasTouring && live && scrollY > innerHeight * 0.75
            ? chapters.find(({ element }) => {
                const bounds = element.getBoundingClientRect();
                return bounds.top < innerHeight * 0.5 && bounds.bottom > innerHeight * 0.5;
              })
            : undefined;
        page.classList.toggle("touring", live);
        // The track only changes size on layout or when switching modes.
        // Ordinary scroll frames can reuse it without forcing a layout read.
        const remeasure = measure || wasTouring !== live;
        const nextApproach = remeasure
          ? Math.max(1, track.offsetTop - (live ? innerHeight : 0))
          : approach;
        const nextContinuation = remeasure
          ? Math.max(1, track.offsetHeight - (live ? 0 : innerHeight))
          : continuation;
        const length = nextApproach + nextContinuation;
        if (travel && live && length !== travel) {
          const top =
            position.phase < 100
              ? scrollFraction(position.phase) * nextApproach
              : nextApproach + ((scrollY - approach) * nextContinuation) / continuation;
          window.scrollTo({ top, behavior: "instant" });
        }
        const destination = live && initialAnchor ? document.getElementById(initialAnchor) : null;
        if (live) initialAnchor = "";
        if (destination && page.contains(destination)) {
          destination.scrollIntoView({ behavior: "instant" });
        } else if (!wasTouring && live && scrollY >= approach - 1) {
          // Preserve the second chapter if the visitor reached it while
          // the foreground assets were downloading.
          window.scrollTo({
            top: nextApproach + (Math.max(0, scrollY - approach) * nextContinuation) / continuation,
            behavior: "instant",
          });
        } else if (activeChapter) {
          window.scrollTo({
            top: Math.max(
              0,
              scrollFraction((activeChapter.from + activeChapter.to) / 2) * nextApproach,
            ),
            behavior: "instant",
          });
        }
        approach = nextApproach;
        continuation = nextContinuation;
        travel = live ? length : 0;
        position = timeline(scrollY, approach, continuation, live);
        const phase = live ? position.phase : 0;
        view.phase = phase;
        const inside = live ? position.inside : scrollY >= approach - 1;
        page.classList.toggle("past-intro", phase > 3.3);
        page.classList.toggle("through", inside);
        const hidden = !(inside || (live ? phase >= 93 : scrollY > approach - innerHeight));
        if (host.hidden !== hidden) host.hidden = hidden;
        if (!live) host.style.clipPath = "inset(" + Math.max(0, approach - scrollY) + "px 0 0)";
        else if (!wasTouring) host.style.removeProperty("clip-path");
        const inactive = !inside || (live && position.reveal < 0.5);
        if (host.inert !== inactive) host.inert = inactive;
        if (position.phase > 78 || !host.hidden) prepare();
        sound?.move(inside ? Math.max(98, position.phase) : phase);
        const descent = String(ramp(phase, 0, 3.4));
        container.style.setProperty("--descent", descent);
        coverPanel?.style.setProperty("--descent", descent);
        const enter = String(ramp(phase, 93.8, 96.3));
        controls.forEach((control) => control.style.setProperty("--enter", enter));
        // Scope inherited properties to the letters that actually change.
        // A trip down the railway must not restyle hundreds of offscreen spans.
        statement?.style.setProperty(
          "--read",
          String(live ? Math.min(1, Math.max(0, (phase - 9.6) / 10.4)) : 1),
        );
        const skillIndex = live ? skillPage(phase, skillPages.length) : -1;
        if (activeSkill !== skillIndex) {
          activeSkill = skillIndex;
          skillPages.forEach((panel, i) => {
            const hide = live && i !== skillIndex;
            if (panel.hidden !== hide) panel.hidden = hide;
          });
        }
        chapters.forEach(({ element, copy, from, to, cover, role, rail, skills }) => {
          if (live && element.inert && (phase <= from || phase >= to)) return;
          const fade = skills ? toolkit.fade : Math.min(1.4, (to - from) * 0.21);
          const opacity =
            live && !cover ? ramp(phase, from, from + fade) * (1 - ramp(phase, to - fade, to)) : 1;
          if (opacity && role !== undefined) view.instrument = Number(role);
          if (opacity && (role !== undefined || rail)) {
            element.style.setProperty(
              "--letters",
              String(
                live
                  ? ramp(phase, from, from + (to - from) * (role !== undefined ? 0.39 : 0.68))
                  : 1,
              ),
            );
          }
          const inert = opacity === 0 || (cover && phase >= 3.4);
          if (element.inert && inert) return;
          if (element.inert !== inert) element.inert = inert;
          // Keep the panel fade and lift off the inherited letter styles.
          element.style.opacity = live ? String(opacity) : "";
          if (copy && !cover) {
            const lift = (1 - opacity) * (phase - from < fade ? 5 : -5);
            copy.style.translate = live ? `0 ${lift}svh` : "";
          }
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
    if (track) resize.observe(track);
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
        if (!inner && event.pointerType !== "touch")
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
    function lost(event: Event) {
      event.preventDefault();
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
    const queueScroll = () => {
      scrollDirty = true;
      wake();
    };
    function online() {
      recoveryAttempts = 0;
      clearTimeout(retryTimer);
      if (!study) studyReady = undefined;
      if (!started) start();
      if (position.phase > 78 || (host && !host.hidden)) prepare();
      wake();
    }
    window.addEventListener("online", online);
    window.addEventListener("scroll", queueScroll, { passive: true });
    window.addEventListener("pointermove", move);
    page.addEventListener("pointerdown", down);
    page.addEventListener("lostpointercapture", up);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restored);
    motion.addEventListener("change", start);
    const onResize = () => scroll();
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", wake);
    const img = container.querySelector("img")!;
    function start() {
      if (motion.matches) progress(100);
      if (motion.matches || started) {
        scroll();
        return;
      }
      started = true;
      const supported = !!(
        canvas.getContext("webgl2", {
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }) ??
        canvas.getContext("webgl2", {
          antialias: false,
          alpha: true,
          powerPreference: "default",
        })
      );
      scroll();
      if (!supported) {
        progress(100);
        return;
      }
      progress(3);

      Promise.all([
        import("./world"),
        retryAsset((attempt) => {
          if (attempt) img.src = retryUrl("/meadow/alpine.webp", attempt);
          return img.decode();
        }),
      ])
        .then(async ([{ createWorld }]) => {
          if (destroyed) return;
          world = createWorld(canvas, img, inner);
          if (!world) {
            available = false;
            progress(100);
            scroll();
            return;
          }
          wake();
          try {
            progress(8);
            const assets = await world.populate(progress);
            if (destroyed) return;
            // Make the full route available even if the visitor skips the intro
            // while the second WebGL context is compiling its shaders.
            populated = available = true;
            scroll();
            if (!inner) {
              await Promise.all([
                prepare(),
                world
                  .warmup(
                    view,
                    () => !destroyed && !view.reduced && !intro?.dataset["done"],
                    progress,
                  )
                  .catch((error) => {
                    console.warn("Preparing the remaining scenes on demand", error);
                  }),
                assets?.graph,
                document.fonts.ready,
              ]);
            }
            if (!destroyed) {
              readyForFrame = true;
              wake();
            }
          } finally {
            if (destroyed && !populated) world.dispose();
          }
        })
        .catch((error) => {
          if (destroyed) return;
          available = false;
          if (!populated) {
            world?.dispose();
            world = null;
          }
          started = false;
          if (recoveryAttempts++ < 2)
            retryTimer = window.setTimeout(start, 1800 * recoveryAttempts);
          else progress(100);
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
      window.removeEventListener("online", online);
      clearTimeout(retryTimer);
      window.removeEventListener("scroll", queueScroll);
      window.removeEventListener("pointermove", move);
      page.removeEventListener("pointerdown", down);
      page.removeEventListener("lostpointercapture", up);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      motion.removeEventListener("change", start);
      window.removeEventListener("resize", onResize);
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
      {!inner && <Overture />}
    </>
  );
}
