import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import Lenis from "lenis";
import portrait from "@/assets/portrait.jpg";
import { ScrollFillText } from "@/components/ScrollFillText";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ava Sterling — Creative Director & Designer" },
      {
        name: "description",
        content:
          "Portfolio of Ava Sterling, a creative director crafting timeless, monochrome brand experiences and editorial design.",
      },
      { property: "og:title", content: "Ava Sterling — Creative Director & Designer" },
      {
        property: "og:description",
        content:
          "Portfolio of Ava Sterling, a creative director crafting timeless, monochrome brand experiences and editorial design.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const works = [
  { id: "01", title: "Maison Noir", category: "Brand Identity", year: "2026" },
  { id: "02", title: "Éditorial", category: "Print & Editorial", year: "2025" },
  { id: "03", title: "Studio Lumen", category: "Art Direction", year: "2025" },
  { id: "04", title: "Monochrome", category: "Digital Experience", year: "2024" },
];

const services = [
  "Brand Identity",
  "Art Direction",
  "Editorial Design",
  "Digital Experiences",
];

function useLenis() {
  useEffect(() => {
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    // Anchor links through Lenis so smooth scrolling applies
    const onClick = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor) return;
      const target = document.querySelector(anchor.getAttribute("href")!);
      if (target) {
        e.preventDefault();
        lenis.scrollTo(target as HTMLElement, { offset: 0 });
      }
    };
    document.addEventListener("click", onClick);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("click", onClick);
      lenis.destroy();
    };
  }, []);
}

function useScrollReveal() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15 },
    );
    document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
}

function Index() {
  useLenis();
  useScrollReveal();

  return (
    <div className="bg-background text-foreground">
      {/* Nav */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <span className="font-display text-xl font-semibold tracking-wide">
            A.S.
          </span>
          <div className="flex items-center gap-8 text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
            <a href="#work" className="transition-colors hover:text-foreground">
              Work
            </a>
            <a href="#about" className="transition-colors hover:text-foreground">
              About
            </a>
            <a
              href="#contact"
              className="border border-foreground px-4 py-2 text-foreground transition-colors hover:bg-foreground hover:text-background"
            >
              Contact
            </a>
          </div>
        </nav>
      </header>

      {/* Panel 1 — Hero */}
      <section className="stack-panel z-10 flex min-h-screen items-center border-b border-border bg-background shadow-[0_-40px_80px_rgba(0,0,0,0.25)]">
        <div className="mx-auto grid w-full max-w-6xl gap-12 px-6 pt-24 md:grid-cols-2 md:items-center md:gap-16">
          <div>
            <p className="reveal text-xs font-medium uppercase tracking-[0.35em] text-muted-foreground">
              Creative Director — Paris
            </p>
            <h1 className="reveal font-display mt-6 text-6xl leading-[0.95] font-medium tracking-tight text-balance md:text-8xl">
              <span className="reveal-line"><span>Ava</span></span>
              <span className="reveal-line"><span>Sterling</span></span>
            </h1>
            <p className="reveal mt-8 max-w-md text-base leading-relaxed text-muted-foreground">
              I craft timeless brand experiences in black and white — where
              restraint becomes the loudest statement.
            </p>
            <a
              href="#work"
              className="reveal mt-10 inline-flex items-center gap-3 border border-foreground px-8 py-4 text-xs font-medium uppercase tracking-[0.25em] transition-colors hover:bg-foreground hover:text-background"
            >
              View Selected Work
            </a>
          </div>
          <div className="reveal">
            <div className="overflow-hidden border border-border">
              <img
                src={portrait}
                alt="Ava Sterling, creative director"
                width={1024}
                height={1280}
                className="h-full w-full object-cover grayscale"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Panel 2 — Statement with scroll-fill text (overlaps hero) */}
      <section className="stack-panel z-20 flex min-h-screen items-center border-b border-border bg-secondary shadow-[0_-40px_80px_rgba(0,0,0,0.25)]">
        <div className="mx-auto w-full max-w-6xl px-6 py-32">
          <ScrollFillText
            className="font-display max-w-5xl text-4xl leading-[1.15] font-medium tracking-tight md:text-6xl"
            text="Hi, I'm Ava — a creative director with a name that sounds like an entrance. I build brands that people remember and products they don't have to think about. Identities, design systems and the interfaces they run on — and when the work needs art direction, motion or 3D, that gets made here too."
          />
        </div>
      </section>

      {/* Panel 3 — Work (overlaps statement) */}
      <section
        id="work"
        className="stack-panel z-30 min-h-screen border-b border-border bg-background shadow-[0_-40px_80px_rgba(0,0,0,0.25)]"
      >
        <div className="mx-auto max-w-6xl px-6 py-32">
          <p className="reveal text-xs font-medium uppercase tracking-[0.35em] text-muted-foreground">
            2019 — 2026
          </p>
          <h2 className="reveal font-display mt-4 text-5xl font-medium tracking-tight md:text-7xl">
            <span className="reveal-line"><span>Selected Work</span></span>
          </h2>
          <div className="mt-16 divide-y divide-border border-y border-border">
            {works.map((work) => (
              <a
                key={work.id}
                href="#contact"
                className="reveal group flex items-baseline justify-between gap-6 py-8 transition-colors hover:bg-background"
              >
                <div className="flex items-baseline gap-6 px-2 md:gap-10 md:px-6">
                  <span className="text-xs font-medium tracking-widest text-muted-foreground">
                    {work.id}
                  </span>
                  <span className="font-display text-3xl font-medium tracking-tight transition-transform duration-300 group-hover:translate-x-2 md:text-5xl">
                    {work.title}
                  </span>
                </div>
                <div className="flex items-baseline gap-6 px-2 text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground md:gap-10 md:px-6">
                  <span className="hidden sm:inline">{work.category}</span>
                  <span>{work.year}</span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Panel 4 — About (overlaps work) */}
      <section
        id="about"
        className="stack-panel z-40 flex min-h-screen items-center bg-foreground text-background shadow-[0_-40px_80px_rgba(0,0,0,0.4)]"
      >
        <div className="mx-auto grid w-full max-w-6xl gap-12 px-6 py-32 md:grid-cols-2">
          <h2 className="reveal font-display text-5xl font-medium tracking-tight md:text-7xl">
            <span className="reveal-line"><span>About</span></span>
          </h2>
          <div>
            <p className="reveal text-base leading-relaxed text-background/70">
              For over a decade I have partnered with fashion houses, galleries,
              and cultural institutions to distill their essence into pure,
              monochromatic visual languages. My practice is guided by a single
              belief: elegance is refusal.
            </p>
            <ul className="reveal mt-10 grid grid-cols-2 gap-px border border-background/20 bg-background/20">
              {services.map((service) => (
                <li
                  key={service}
                  className="bg-foreground px-6 py-5 text-xs font-medium uppercase tracking-[0.2em] text-background"
                >
                  {service}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Panel 5 — Contact (overlaps about) */}
      <section
        id="contact"
        className="stack-panel z-50 flex min-h-screen flex-col bg-background shadow-[0_-40px_80px_rgba(0,0,0,0.25)]"
      >
        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-6 py-32 text-center">
          <p className="reveal text-xs font-medium uppercase tracking-[0.35em] text-muted-foreground">
            Let's create together
          </p>
          <a
            href="mailto:hello@avasterling.com"
            className="reveal font-display mt-6 inline-block text-4xl font-medium tracking-tight underline decoration-1 underline-offset-8 transition-opacity hover:opacity-60 md:text-6xl"
          >
            <span className="reveal-line"><span>hello@avasterling.com</span></span>
          </a>
        </div>
        <footer className="border-t border-border">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground sm:flex-row">
            <span>© 2026 Ava Sterling</span>
            <div className="flex gap-8">
              <a href="#contact" className="transition-colors hover:text-foreground">
                Instagram
              </a>
              <a href="#contact" className="transition-colors hover:text-foreground">
                Behance
              </a>
              <a href="#contact" className="transition-colors hover:text-foreground">
                LinkedIn
              </a>
            </div>
          </div>
        </footer>
      </section>
    </div>
  );
}
