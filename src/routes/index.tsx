import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import Lenis from "lenis";
import portrait from "@/assets/portrait.jpg";
import { ScrollFillText } from "@/components/ScrollFillText";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mubeen Khalid — AI/ML Software Developer" },
      {
        name: "description",
        content:
          "Portfolio of Mubeen Khalid, a software developer specializing in artificial intelligence and machine learning.",
      },
      { property: "og:title", content: "Mubeen Khalid — AI/ML Software Developer" },
      {
        property: "og:description",
        content:
          "Portfolio of Mubeen Khalid, a software developer specializing in artificial intelligence and machine learning.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const works = [
  {
    id: "01",
    title: "CITY-MIND",
    category: "Artificial Intelligence",
    year: "2026",
    href: "https://github.com/muxby/CITY-MIND",
  },
  {
    id: "02",
    title: "Hospital MIS",
    category: "Management Dashboard",
    year: "2025",
    href: "https://github.com/muxby/Hospital-MIS",
  },
  {
    id: "03",
    title: "Retail Asset Tracker",
    category: "Stock Availability",
    year: "2025",
    href: "https://github.com/muxby/Retail-Asset-Tracker",
  },
  {
    id: "04",
    title: "Chrono Rift",
    category: "Classic Game — C++",
    year: "2024",
    href: "https://github.com/muxby/Chrono-rift",
  },
];

const services = [
  "Machine Learning",
  "Deep Learning",
  "Data Analysis",
  "Full-Stack Development",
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
  const aboutTrackRef = useRef<HTMLElement>(null);
  const statementTrackRef = useRef<HTMLElement>(null);

  return (
    <div className="bg-background text-foreground">
      {/* Nav */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <span className="font-display text-xl font-semibold tracking-wide">
            M.K.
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
      <section className="stack-panel z-10 flex min-h-screen items-center overflow-hidden border-b border-border bg-background shadow-[0_-40px_80px_rgba(0,0,0,0.25)]">
        <span aria-hidden="true" className="hero-outline">
          Intelligence
        </span>
        <div className="relative mx-auto grid w-full max-w-6xl gap-12 px-6 pt-24 md:grid-cols-2 md:items-center md:gap-16">
          <div>
            <p className="reveal text-xs font-medium uppercase tracking-[0.35em] text-muted-foreground">
              Software Developer — AI / ML
            </p>
            <h1 className="reveal font-display mt-6 text-6xl leading-[0.95] font-medium tracking-tight text-balance md:text-8xl">
              <span className="reveal-line"><span>Mubeen</span></span>
              <span className="reveal-line"><span>Khalid</span></span>
            </h1>
            <p className="reveal mt-8 max-w-md text-base leading-relaxed text-muted-foreground">
              I build intelligent software — machine learning models, data
              systems, and the products that bring them to life.
            </p>
            <a
              href="#work"
              className="reveal mt-10 inline-flex items-center gap-3 border border-foreground px-8 py-4 text-xs font-medium uppercase tracking-[0.25em] transition-colors hover:bg-foreground hover:text-background"
            >
              View Selected Work
            </a>
            <div className="reveal mt-16 hidden md:block">
              <span className="scroll-cue text-[10px] font-medium uppercase tracking-[0.3em] text-muted-foreground">
                Scroll
                <span className="scroll-cue-line" aria-hidden="true" />
              </span>
            </div>
          </div>
          <div className="reveal">
            <div className="group relative">
              <span
                aria-hidden="true"
                className="absolute -top-3 -left-3 h-6 w-6 border-t-2 border-l-2 border-flame transition-transform duration-500 group-hover:-translate-x-1 group-hover:-translate-y-1"
              />
              <span
                aria-hidden="true"
                className="absolute -right-3 -bottom-3 h-6 w-6 border-r-2 border-b-2 border-flame transition-transform duration-500 group-hover:translate-x-1 group-hover:translate-y-1"
              />
              <div className="overflow-hidden border border-border">
                <img
                  src={portrait}
                  alt="Mubeen Khalid, software developer"
                  width={1024}
                  height={1280}
                  className="h-full w-full object-cover grayscale transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Panel 2 — Statement: pinned while the text fills, then releases */}
      <section
        ref={statementTrackRef}
        className="relative z-20 h-[300vh] bg-secondary"
      >
        <div className="sticky top-0 flex h-screen items-center overflow-hidden border-b border-border shadow-[0_-40px_80px_rgba(0,0,0,0.25)]">
          <div className="mx-auto w-full max-w-6xl px-6">
            <ScrollFillText
              mode="letter"
              trackRef={statementTrackRef}
              className="font-display max-w-5xl text-4xl leading-[1.15] font-medium tracking-tight md:text-6xl"
              text="Hi, I'm Mubeen — a software developer working at the intersection of code and intelligence. I train models, wrangle data, and ship products that learn. From neural networks to full-stack apps, if it solves a real problem, I want to build it."
            />
          </div>
        </div>
      </section>

      {/* Panel 3 — Work (overlaps statement) */}
      <section
        id="work"
        className="stack-panel z-30 min-h-screen border-b border-border bg-background shadow-[0_-40px_80px_rgba(0,0,0,0.25)]"
      >
        <div className="mx-auto max-w-6xl px-6 py-32">
          <p className="reveal text-xs font-medium uppercase tracking-[0.35em] text-muted-foreground">
            github.com/muxby
          </p>
          <h2 className="reveal font-display mt-4 text-5xl font-medium tracking-tight md:text-7xl">
            <span className="reveal-line"><span>Selected Work</span></span>
          </h2>
          <div className="mt-16 divide-y divide-border border-y border-border">
            {works.map((work) => (
              <a
                key={work.id}
                href={work.href}
                target="_blank"
                rel="noopener noreferrer"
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

      {/* Panel 4 — About: pinned while the text fills, then releases */}
      <section
        id="about"
        ref={aboutTrackRef}
        className="relative z-40 h-[300vh] bg-foreground text-background"
      >
        <div className="sticky top-0 flex h-screen items-center overflow-hidden shadow-[0_-40px_80px_rgba(0,0,0,0.4)]">
          <div className="mx-auto w-full max-w-6xl px-6">
            <p className="text-xs font-medium uppercase tracking-[0.35em] text-background/50">
              About
            </p>
            <ScrollFillText
              dark
              mode="letter"
              trackRef={aboutTrackRef}
              className="font-display mt-8 max-w-5xl text-3xl leading-[1.2] font-medium tracking-tight md:text-5xl"
              text="I'm a software developer focused on artificial intelligence and machine learning. I turn raw data into models, and models into products — from smart-city intelligence and hospital management systems to retail tracking and games. My stack spans Python, TypeScript and C++, and my goal is simple: build software that thinks."
            />
            <ul className="mt-12 grid grid-cols-2 gap-px border border-background/20 bg-background/20 md:grid-cols-4">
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
            Let's build something intelligent
          </p>
          <a
            href="mailto:mubeen.khalid173@gmail.com"
            className="email-link reveal font-display mt-6 inline-block text-3xl font-medium tracking-tight md:text-6xl"
          >
            <span className="reveal-line">
              <span>
                {Array.from("mubeen.khalid173@gmail.com").map((ch, i) => (
                  <span
                    key={i}
                    className="email-ch"
                    style={{ ["--ch-delay" as string]: `${i * 18}ms` }}
                  >
                    {ch}
                  </span>
                ))}
              </span>
            </span>
            <span className="email-underline" aria-hidden="true" />
          </a>
        </div>
        <footer className="border-t border-border">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground sm:flex-row">
            <span>© 2026 Mubeen Khalid</span>
            <div className="flex gap-8">
              <a
                href="https://github.com/muxby"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-foreground"
              >
                GitHub
              </a>
              <a
                href="mailto:mubeen.khalid173@gmail.com"
                className="transition-colors hover:text-foreground"
              >
                Email
              </a>
            </div>
          </div>
        </footer>
      </section>
    </div>
  );
}
