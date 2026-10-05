import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { ScrollFillText } from "@/components/ScrollFillText";
import { ProjectRow, SocialLinks, SiteFooter, SiteHeader, useLenis, useScrollReveal } from "@/components/SiteChrome";
import { experience, projects } from "@/lib/portfolio-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mubeen Khalid | AI/ML Software Developer" },
      {
        name: "description",
        content:
          "Portfolio of Mubeen Khalid, a software developer in Islamabad, Pakistan specializing in artificial intelligence and machine learning.",
      },
      { property: "og:title", content: "Mubeen Khalid | AI/ML Software Developer" },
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

function Index() {
  useLenis();
  useScrollReveal();
  const statementTrackRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    const playVideo = () => {
      video.play().catch(() => {});
    };
    playVideo();
    video.addEventListener("canplay", playVideo);
    video.addEventListener("loadedmetadata", playVideo);

    // Seamless loop without trailing black frame flash
    const handleTimeUpdate = () => {
      if (video.duration && video.duration - video.currentTime < 0.12) {
        video.currentTime = 0;
        video.play().catch(() => {});
      }
    };
    video.addEventListener("timeupdate", handleTimeUpdate);

    return () => {
      video.removeEventListener("canplay", playVideo);
      video.removeEventListener("loadedmetadata", playVideo);
      video.removeEventListener("timeupdate", handleTimeUpdate);
    };
  }, []);

  return (
    <div className="bg-background text-foreground">
      <SiteHeader />

      {/* Opening panel */}
      <section className="stack-panel z-10 flex min-h-[88svh] items-center overflow-hidden border-b border-border bg-white text-foreground shadow-[0_-40px_80px_rgba(0,0,0,0.25)] md:min-h-[100svh]">
        <div className="relative mx-auto w-full max-w-6xl min-w-0 px-5 pt-24 pb-12 sm:px-6 sm:pt-28 sm:pb-16 md:py-24">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-6">
              <h1 className="reveal font-display text-[4.5rem] leading-[0.84] font-medium tracking-tight text-balance sm:text-8xl md:text-9xl">
                <span className="reveal-line"><span>Mubeen</span></span>
                <span className="reveal-line"><span>Khalid</span></span>
              </h1>
              <div className="reveal mt-10 flex flex-col items-start gap-7 sm:mt-12 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-8 sm:gap-y-5">
                <a
                  href="#work"
                  className="inline-flex items-center gap-3 border border-foreground px-5 py-3 text-[10px] font-medium uppercase tracking-[0.2em] transition-colors hover:bg-foreground hover:text-background sm:px-8 sm:py-4 sm:text-xs"
                >
                  View Projects
                </a>
                <SocialLinks className="hero-social grid grid-cols-2 gap-x-6 gap-y-4 text-[11px] font-semibold uppercase tracking-[0.13em] text-foreground min-[420px]:flex sm:text-xs sm:tracking-[0.2em]" />
              </div>
            </div>

            <div className="reveal flex items-center justify-center lg:col-span-6 lg:justify-end">
              <div className="relative w-full max-w-lg overflow-hidden bg-white sm:max-w-xl lg:max-w-none lg:scale-110 xl:scale-125 lg:origin-right">
                <video
                  ref={videoRef}
                  src="/dragon-animation.mp4"
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="auto"
                  style={{
                    aspectRatio: "16 / 9",
                    backgroundColor: "transparent",
                  }}
                  className="pointer-events-none block h-auto w-full scale-[1.05] object-cover mix-blend-multiply contrast-[1.08] brightness-[1.04]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pinned statement */}
      <section
        ref={statementTrackRef}
        className="relative z-20 h-[240svh] bg-secondary sm:h-[300svh]"
      >
        <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden border-b border-border bg-secondary shadow-[0_-40px_80px_rgba(0,0,0,0.25)]">
          <div className="mx-auto w-full max-w-6xl px-5 sm:px-6">
            <ScrollFillText
              mode="letter"
              trackRef={statementTrackRef}
              gray="oklch(0.68 0 0)"
              className="font-display max-w-5xl text-[1.875rem] leading-[1.16] font-medium tracking-tight max-[359px]:text-[1.65rem] sm:text-4xl md:text-6xl"
              text="Hi, I'm Mubeen, a software developer working at the intersection of code and intelligence. I train models, wrangle data, and ship products that learn. From neural networks to full stack apps, if it solves a real problem, I want to build it."
            />
          </div>
        </div>
      </section>

      {/* Projects */}
      <section
        id="work"
        className="stack-panel z-30 min-h-[100svh] border-b border-border bg-background shadow-[0_-40px_80px_rgba(0,0,0,0.25)]"
      >
        <div className="mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-center px-5 py-20 sm:px-6 sm:py-20 lg:py-12">
          <p className="reveal text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground sm:text-xs sm:tracking-[0.35em]">
            github.com/muxby
          </p>
          <h2 className="reveal font-display mt-3 text-4xl font-medium tracking-tight sm:text-5xl md:text-7xl">
            <span className="reveal-line"><span>Projects</span></span>
          </h2>
          <div className="mt-8 divide-y divide-border border-y border-border sm:mt-10 lg:mt-6">
            {projects.slice(0, 3).map((p, i) =>
              i === 2 ? (
                <div key={p.id} className="hidden md:block">
                  <ProjectRow project={p} compact />
                </div>
              ) : (
                <ProjectRow key={p.id} project={p} compact />
              ),
            )}
          </div>
          <Link
            to="/projects"
            className="reveal mt-6 inline-flex self-start border border-foreground bg-foreground px-6 py-3 text-[10px] font-medium uppercase tracking-[0.2em] text-background transition-colors hover:bg-background hover:text-foreground sm:mt-7 sm:px-8 sm:py-4 sm:text-xs sm:tracking-[0.25em] lg:mt-5"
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

      {/* GitHub activity */}
      <section className="stack-panel z-[38] flex min-h-[100svh] items-center border-b border-border bg-foreground text-background shadow-[0_-40px_80px_rgba(0,0,0,0.25)]">
        <div className="mx-auto w-full max-w-6xl min-w-0 px-5 py-20 sm:px-6 sm:py-24">
          <p className="reveal text-[10px] font-medium uppercase tracking-[0.2em] text-background/60 sm:text-xs sm:tracking-[0.35em]">
            GitHub Activity
          </p>
          <h2 className="reveal font-display mt-3 text-4xl font-medium tracking-tight sm:text-5xl md:text-7xl">
            <span className="reveal-line"><span>Contributions</span></span>
          </h2>
          <a
            href="https://github.com/muxby"
            target="_blank"
            rel="noopener noreferrer"
            className="reveal mt-8 block max-w-full overflow-hidden border border-background/20 bg-background p-2 sm:mt-14 sm:p-6"
            aria-label="View Mubeen Khalid's GitHub profile"
          >
            <div className="w-full overflow-hidden">
              <img
                src="/api/public/github-contributions"
                alt="Mubeen Khalid GitHub contribution graph"
                className="block h-auto w-full max-w-full"
              />
            </div>
          </a>
        </div>
      </section>

      {/* Contact */}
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
        <SiteFooter />
      </section>
    </div>
  );
}
