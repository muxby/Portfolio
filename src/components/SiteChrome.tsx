import { Link } from "@tanstack/react-router";
import { useEffect } from "react";
import Lenis from "lenis";
import { ArrowUpRight, FileText, Github, Linkedin, Mail } from "lucide-react";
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
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 sm:px-6 sm:py-5">
        <div className="flex items-center gap-5 sm:gap-8 md:gap-10">
          {/* Logo */}
          <Link to="/" aria-label="Home" className="shrink-0">
            <span className="font-display flex h-8 w-8 items-center justify-center border border-foreground text-[11px] font-semibold tracking-[0.08em] text-foreground transition-colors hover:bg-foreground hover:text-background sm:h-9 sm:w-9 sm:text-xs">
              MK
            </span>
          </Link>
          <div className="flex min-w-0 items-center gap-5 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground sm:gap-6 sm:text-xs md:gap-8">
            <Link to="/" className={navCls} activeProps={{ className: "text-foreground" }}>Home</Link>
            <Link to="/projects" className={navCls} activeProps={{ className: "text-foreground" }}>Projects</Link>
            <Link to="/education" className={navCls} activeProps={{ className: "text-foreground" }}>Education</Link>
            <a href={profile.cv} target="_blank" rel="noopener noreferrer" aria-label="Open CV" title="CV" className={`hidden items-center gap-1.5 sm:inline-flex ${navCls}`}>
              <FileText size={15} strokeWidth={1.6} aria-hidden="true" /> CV
            </a>
          </div>
        </div>
        <a
          href="/#contact"
          aria-label="Go to contact section"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-foreground text-foreground transition-colors hover:bg-foreground hover:text-background sm:h-auto sm:w-auto sm:px-4 sm:py-2 sm:text-xs sm:font-medium sm:uppercase sm:tracking-[0.2em]"
        >
          <Mail className="sm:hidden" size={18} strokeWidth={1.6} aria-hidden="true" />
          <span className="hidden sm:inline">Contact</span>
        </a>
      </nav>
    </header>
  );
}

export function SocialLinks({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-5 gap-y-3 ${className}`}>
      <a href={profile.cv} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1.5 ${navCls}`} aria-label="Open CV"><FileText size={16} strokeWidth={1.6} aria-hidden="true" />CV</a>
      <a href={profile.github} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1.5 ${navCls}`} aria-label="Mubeen Khalid on GitHub"><Github size={16} strokeWidth={1.6} aria-hidden="true" />GitHub</a>
      <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1.5 ${navCls}`} aria-label="Mubeen Khalid on LinkedIn"><Linkedin size={16} strokeWidth={1.6} aria-hidden="true" />LinkedIn</a>
      <a href="/#contact" className={`inline-flex items-center gap-1.5 ${navCls}`} aria-label="Go to contact section"><Mail size={16} strokeWidth={1.6} aria-hidden="true" />Email</a>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background px-5 py-4 text-foreground sm:px-6">
      <SocialLinks className="mx-auto max-w-6xl justify-center text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground sm:text-xs sm:tracking-[0.18em]" />
    </footer>
  );
}

const btn =
  "inline-flex items-center border px-4 py-2 text-[10px] font-medium uppercase tracking-[0.25em] transition-colors";

export function ProjectRow({ project, compact = false }: { project: Project; compact?: boolean }) {
  return (
    <div className={`reveal group grid min-w-0 gap-4 py-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center ${compact ? "sm:py-5" : "sm:py-8"}`}>
      <div className="flex min-w-0 items-baseline gap-4 px-1 md:gap-10 md:px-6">
        <span className="text-[11px] font-medium tracking-widest text-muted-foreground">{project.id}</span>
        <div className="min-w-0">
          <span className={`font-display block text-2xl leading-tight font-medium break-words transition-transform duration-300 group-hover:translate-x-2 sm:text-3xl ${compact ? "md:text-4xl" : "md:text-5xl"}`}>
            {project.title}
          </span>
          <span className="mt-1.5 block text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground sm:mt-2 sm:text-xs sm:tracking-[0.2em]">
            {project.category} · {project.year}
          </span>
          <p className="mt-2 line-clamp-2 max-w-xl text-xs leading-relaxed text-muted-foreground sm:mt-3 sm:text-sm md:line-clamp-none">{project.description}</p>
        </div>
      </div>
      <div className="flex gap-3 px-2 md:px-6">
        {project.live ? (
          <a href={project.live} target="_blank" rel="noopener noreferrer" className={`${btn} gap-2 border-foreground bg-foreground text-background hover:bg-background hover:text-foreground`}>
            View Live <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        ) : (
          <span className={`${btn} cursor-not-allowed border-border text-muted-foreground`} title="Live link coming soon">
            View Live
          </span>
        )}
        {project.repo && (
          <a href={project.repo} target="_blank" rel="noopener noreferrer" className={`${btn} gap-2 border-foreground hover:bg-foreground hover:text-background`}>
            <Github size={14} aria-hidden="true" /> Code
          </a>
        )}
      </div>
    </div>
  );
}
