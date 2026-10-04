import { Link } from "@tanstack/react-router";
import { useEffect } from "react";
import Lenis from "lenis";
import { profile, type Project } from "@/lib/portfolio-data";

export function useLenis() {
  useEffect(() => {
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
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

export function useScrollReveal() {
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

const navCls = "transition-colors hover:text-foreground";

export function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-[60] border-b border-border bg-background/80 backdrop-blur-md">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link to="/" className="font-display text-xl font-semibold tracking-wide">
          M.K.
        </Link>
        <div className="flex items-center gap-5 text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground md:gap-8">
          <Link to="/projects" className={navCls} activeProps={{ className: "text-foreground" }}>
            Projects
          </Link>
          <Link to="/education" className={navCls} activeProps={{ className: "text-foreground" }}>
            Education
          </Link>
          <a href={profile.cv} target="_blank" rel="noopener noreferrer" className={`hidden sm:inline ${navCls}`}>
            CV
          </a>
          <a
            href={`mailto:${profile.email}`}
            className="border border-foreground px-4 py-2 text-foreground transition-colors hover:bg-foreground hover:text-background"
          >
            Contact
          </a>
        </div>
      </nav>
    </header>
  );
}

export function SocialLinks({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-wrap gap-6 ${className}`}>
      <a href={profile.cv} target="_blank" rel="noopener noreferrer" className={navCls}>CV</a>
      <a href={profile.github} target="_blank" rel="noopener noreferrer" className={navCls}>GitHub</a>
      <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className={navCls}>LinkedIn</a>
      <a href={`mailto:${profile.email}`} className={navCls}>Email</a>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground sm:flex-row">
        <span>© 2026 {profile.name} — {profile.location}</span>
        <SocialLinks />
      </div>
    </footer>
  );
}

const btn =
  "inline-flex items-center border px-4 py-2 text-[10px] font-medium uppercase tracking-[0.25em] transition-colors";

export function ProjectRow({ project }: { project: Project }) {
  return (
    <div className="reveal group grid gap-4 py-8 md:grid-cols-[1fr_auto] md:items-center">
      <div className="flex items-baseline gap-6 px-2 md:gap-10 md:px-6">
        <span className="text-xs font-medium tracking-widest text-muted-foreground">{project.id}</span>
        <div>
          <span className="font-display block text-3xl font-medium tracking-tight transition-transform duration-300 group-hover:translate-x-2 md:text-5xl">
            {project.title}
          </span>
          <span className="mt-2 block text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
            {project.category} · {project.year}
          </span>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">{project.description}</p>
        </div>
      </div>
      <div className="flex gap-3 px-2 md:px-6">
        {project.live ? (
          <a href={project.live} target="_blank" rel="noopener noreferrer" className={`${btn} border-foreground bg-foreground text-background hover:bg-background hover:text-foreground`}>
            View Live
          </a>
        ) : (
          <span className={`${btn} cursor-not-allowed border-border text-muted-foreground`} title="Live link coming soon">
            View Live
          </span>
        )}
        <a href={project.repo} target="_blank" rel="noopener noreferrer" className={`${btn} border-foreground hover:bg-foreground hover:text-background`}>
          Code
        </a>
      </div>
    </div>
  );
}
