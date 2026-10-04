import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef } from "react";
import portrait from "@/assets/portrait.jpg";
import { ScrollFillText } from "@/components/ScrollFillText";
import { ProjectRow, SocialLinks, SiteHeader, useLenis, useScrollReveal } from "@/components/SiteChrome";
import { experience, profile, projects } from "@/lib/portfolio-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mubeen Khalid — AI/ML Software Developer" },
      {
        name: "description",
        content:
          "Portfolio of Mubeen Khalid, a software developer in Islamabad, Pakistan specializing in artificial intelligence and machine learning.",
      },
      { property: "og:title", content: "Mubeen Khalid — AI/ML Software Developer" },
      {
        property: "og:description",
        content:
          "Portfolio of Mubeen Khalid, a software developer in Islamabad, Pakistan specializing in artificial intelligence and machine learning.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const services = [
  "Machine Learning",
  "Deep Learning",
  "Data Analysis",
  "Full-Stack Development",
];

function Index() {
  useLenis();
  useScrollReveal();
  const aboutTrackRef = useRef<HTMLElement>(null);
  const statementTrackRef = useRef<HTMLElement>(null);

  return (
    <div className="bg-background text-foreground">
      <SiteHeader />

      {/* Panel 1 — Hero */}
      <section className="stack-panel z-10 flex min-h-[100svh] items-center overflow-hidden border-b border-border bg-background shadow-[0_-40px_80px_rgba(0,0,0,0.25)]">
        <div aria-hidden="true" className="fluid-field">
          <span className="fluid-blob" />
          <span className="fluid-blob fluid-blob-b" />
          <span className="fluid-blob fluid-blob-c" />
        </div>
        <span aria-hidden="true" className="hero-outline hidden md:block">
          Intelligence
        </span>
        <div className="relative mx-auto grid w-full max-w-6xl min-w-0 gap-8 px-5 pt-32 pb-9 sm:px-6 md:grid-cols-2 md:items-center md:gap-16 md:pt-24 md:pb-0">
          <div className="glass-panel px-6 py-8 sm:p-10 md:p-12">
            <p className="reveal text-[10px] leading-relaxed font-medium uppercase tracking-[0.18em] text-muted-foreground sm:text-xs sm:tracking-[0.35em]">
              Software Developer — AI / ML · {profile.location}
            </p>
            <h1 className="reveal font-display mt-4 text-6xl leading-[0.95] font-medium tracking-tight text-balance sm:mt-6 md:text-8xl">
              <span className="reveal-line"><span>Mubeen</span></span>
              <span className="reveal-line"><span>Khalid</span></span>
            </h1>
            <p className="reveal mt-5 max-w-md text-sm leading-relaxed text-muted-foreground sm:mt-8 sm:text-base">
              I build intelligent software — machine learning models, data
              systems, and the products that bring them to life.
            </p>
            <div className="reveal mt-6 flex flex-wrap items-center gap-x-6 gap-y-5 sm:mt-10">
              <a
                href="#work"
                className="inline-flex items-center gap-3 border border-foreground px-5 py-3 text-[10px] font-medium uppercase tracking-[0.2em] transition-colors hover:bg-foreground hover:text-background sm:px-8 sm:py-4 sm:text-xs"
              >
                View Projects
              </a>
              <SocialLinks className="text-[10px] font-medium uppercase tracking-[0.13em] text-muted-foreground sm:text-xs sm:tracking-[0.2em]" />
            </div>
            <div className="reveal mt-16 hidden md:block">
              <span className="scroll-cue text-[10px] font-medium uppercase tracking-[0.3em] text-muted-foreground">
                Scroll
                <span className="scroll-cue-line" aria-hidden="true" />
              </span>
            </div>
          </div>
          <div className="reveal">
            <div className="glass-panel p-2 sm:p-3">
              <div className="group relative">
                <span
                  aria-hidden="true"
                  className="absolute -top-3 -left-3 h-6 w-6 border-t-2 border-l-2 border-flame transition-transform duration-500 group-hover:-translate-x-1 group-hover:-translate-y-1"
                />
                <span
                  aria-hidden="true"
                  className="absolute -right-3 -bottom-3 h-6 w-6 border-r-2 border-b-2 border-flame transition-transform duration-500 group-hover:translate-x-1 group-hover:translate-y-1"
                />
                <div className="overflow-hidden rounded-[0.9rem] border border-border">
                  <img
                    src={portrait}
                    alt="Mubeen Khalid, software developer"
                    width={1024}
                    height={1280}
                    className="h-[min(31svh,300px)] w-full object-cover object-[center_27%] grayscale transition-transform duration-700 ease-out group-hover:scale-[1.03] md:h-auto"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Panel 2 — Statement: pinned while the text fills, then releases */}
      <section
        ref={statementTrackRef}
        className="relative z-20 h-[240svh] bg-secondary sm:h-[300svh]"
      >
        <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden border-b border-border shadow-[0_-40px_80px_rgba(0,0,0,0.25)]">
          <div className="mx-auto w-full max-w-6xl px-5 sm:px-6">
            <ScrollFillText
              mode="letter"
              trackRef={statementTrackRef}
              gray="oklch(0.38 0 0)"
              className="font-display max-w-5xl text-[1.875rem] leading-[1.16] font-medium tracking-tight max-[359px]:text-[1.65rem] sm:text-4xl md:text-6xl"
              text="Hi, I'm Mubeen — a software developer working at the intersection of code and intelligence. I train models, wrangle data, and ship products that learn. From neural networks to full-stack apps, if it solves a real problem, I want to build it."
            />
          </div>
        </div>
      </section>

      {/* Panel 3 — Work (overlaps statement). Two projects on phones so the
          whole panel, including the "View All Projects" button, still fits the
          sticky viewport. */}
      <section
        id="work"
        className="stack-panel z-30 min-h-[100svh] border-b border-border bg-background shadow-[0_-40px_80px_rgba(0,0,0,0.25)]"
      >
        <div className="mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-center px-5 py-24 sm:px-6 sm:py-32">
          <p className="reveal text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground sm:text-xs sm:tracking-[0.35em]">
            github.com/muxby
          </p>
          <h2 className="reveal font-display mt-3 text-4xl font-medium tracking-tight sm:text-5xl md:text-7xl">
            <span className="reveal-line"><span>Projects</span></span>
          </h2>
          <div className="mt-8 divide-y divide-border border-y border-border sm:mt-16">
            {projects.slice(0, 3).map((p, i) =>
              i === 2 ? (
                <div key={p.id} className="hidden md:block">
                  <ProjectRow project={p} />
                </div>
              ) : (
                <ProjectRow key={p.id} project={p} />
              ),
            )}
          </div>
          <Link
            to="/projects"
            className="reveal mt-6 inline-flex self-start border border-foreground px-6 py-3 text-[10px] font-medium uppercase tracking-[0.2em] transition-colors hover:bg-foreground hover:text-background sm:mt-10 sm:px-8 sm:py-4 sm:text-xs sm:tracking-[0.25em]"
          >
            View All Projects
          </Link>
        </div>
      </section>

      {/* Professional experience */}
      <section className="stack-panel z-[35] min-h-[100svh] border-b border-border bg-secondary shadow-[0_-40px_80px_rgba(0,0,0,0.25)]">
        <div className="mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-center px-5 py-24 sm:px-6 sm:py-32">
          <p className="reveal text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground sm:text-xs sm:tracking-[0.35em]">
            Career
          </p>
          <h2 className="reveal font-display mt-3 text-3xl leading-tight font-medium tracking-tight sm:text-5xl md:text-7xl">
            <span className="reveal-line"><span>Professional Experience</span></span>
          </h2>
          <div className="mt-8 divide-y divide-border border-y border-border sm:mt-16">
            {experience.map((x) => (
              <div key={x.role + x.company} className="reveal grid gap-3 px-2 py-6 sm:py-10 md:grid-cols-[200px_1fr] md:px-6">
                <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground sm:text-xs sm:tracking-[0.2em]">{x.period}</span>
                <div>
                  <h3 className="font-display text-2xl font-medium tracking-tight sm:text-3xl md:text-4xl">{x.role}</h3>
                  <p className="mt-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground sm:mt-2 sm:text-xs sm:tracking-[0.2em]">{x.company}</p>
                  <p className="mt-3 max-w-xl text-xs leading-relaxed text-muted-foreground sm:mt-4 sm:text-sm">{x.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Panel 4 — About: pinned while the text fills, then releases */}
      <section
        id="about"
        ref={aboutTrackRef}
        className="relative z-40 h-[240svh] bg-foreground text-background sm:h-[300svh]"
      >
        <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden shadow-[0_-40px_80px_rgba(0,0,0,0.4)]">
          <div className="mx-auto w-full max-w-6xl px-5 sm:px-6">
            <p className="text-xs font-medium uppercase tracking-[0.35em] text-background/50">
              About
            </p>
            <ScrollFillText
              dark
              mode="letter"
              trackRef={aboutTrackRef}
              className="font-display mt-5 max-w-5xl text-[1.6rem] leading-[1.16] font-medium tracking-tight max-[359px]:text-[1.38rem] sm:mt-8 sm:text-3xl md:text-5xl"
              text="I'm a software developer focused on artificial intelligence and machine learning. I turn raw data into models, and models into products — from smart-city intelligence and hospital management systems to retail tracking and games. My stack spans Python, TypeScript and C++, and my goal is simple: build software that thinks."
            />
            <ul className="mt-7 grid grid-cols-2 gap-px border border-background/20 bg-background/20 sm:mt-12 md:grid-cols-4">
              {services.map((service) => (
                <li
                  key={service}
                  className="bg-foreground px-3 py-3 text-[10px] font-medium uppercase tracking-[0.12em] text-background sm:px-6 sm:py-5 sm:text-xs sm:tracking-[0.2em]"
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
        className="stack-panel z-50 flex min-h-[100svh] flex-col bg-background shadow-[0_-40px_80px_rgba(0,0,0,0.25)]"
      >
        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-5 py-32 text-center sm:px-6">
          <p className="reveal text-xs font-medium uppercase tracking-[0.35em] text-muted-foreground">
            Let's build something intelligent
          </p>
          <a
            href="mailto:mubeen.khalid173@gmail.com"
            className="email-link reveal font-display mt-6 inline-block max-w-full text-[1.45rem] font-medium tracking-tight sm:text-3xl md:text-6xl"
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
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-5 px-5 py-8 text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground sm:flex-row sm:items-center sm:px-6 sm:text-xs sm:tracking-[0.2em]">
            <span>© 2026 {profile.name} — {profile.location}</span>
            <SocialLinks />
          </div>
        </footer>
      </section>
    </div>
  );
}
