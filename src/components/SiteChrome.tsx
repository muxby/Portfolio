import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Lenis from "lenis";
import {
  ArrowDown,
  ChevronDown,
  ArrowUp,
  ArrowUpRight,
  FileText,
  Github,
  Linkedin,
  Mail,
  Menu,
  Plus,
  X,
} from "lucide-react";
import { profile, type Project } from "@/lib/portfolio-data";
import { scenic, stops } from "./meadow/journey";
import { Meadow } from "./meadow/Meadow";
import "./meadow/portfolio.css";

function useLenis() {
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let lenis: Lenis | undefined;
    function setup() {
      lenis?.destroy();
      lenis = motion.matches
        ? undefined
        : new Lenis({ lerp: 0.095, autoRaf: true, allowNestedScroll: true });
    }
    function follow(event: MouseEvent) {
      if (
        !lenis ||
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      const target = link && document.getElementById(link.hash.slice(1));
      if (target) {
        event.preventDefault();
        lenis.resize();
        lenis.scrollTo(target, { duration: 1.25, easing: (t) => t * t * (3 - 2 * t) });
      }
    }
    setup();
    document.addEventListener("click", follow);
    motion.addEventListener("change", setup);
    return () => {
      lenis?.destroy();
      document.removeEventListener("click", follow);
      motion.removeEventListener("change", setup);
    };
  }, []);
}

export function Portfolio({ children, home = false }: { children: ReactNode; home?: boolean }) {
  useLenis();
  return (
    <div className={home ? "portfolio home" : "portfolio inner"}>
      <Meadow inner={!home} />
      <SiteHeader home={home} />
      {children}
      {!home && <SiteFooter />}
    </div>
  );
}

function Chapters() {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const list = ref.current!;
    function close(event: Event) {
      if (!list.contains(event.target as Node)) list.open = false;
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && list.open) {
        list.open = false;
        list.querySelector("summary")?.focus();
      }
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  return (
    <details
      className="chapters"
      ref={ref}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }}
    >
      <summary>
        Journey <ChevronDown size={14} />
      </summary>
      <div>
        {stops.map(({ id, label }) => (
          <a
            key={id}
            className={scenic(id) ? "scenic" : undefined}
            href={"#" + id}
            onClick={() => {
              ref.current!.open = false;
            }}
          >
            {label}
          </a>
        ))}
      </div>
    </details>
  );
}

function SiteHeader({ home }: { home: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!expanded) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setExpanded(false);
        menu.current?.focus();
      }
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [expanded]);
  return (
    <header
      className="site-header"
      data-open={expanded}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setExpanded(false);
      }}
    >
      {/* Native in-page anchors work even when the current URL already has the same hash. */}
      <a
        href={home ? "#top" : "/"}
        aria-label="Mubeen Khalid home"
        className="wordmark"
        onClick={() => setExpanded(false)}
      >
        <svg viewBox="0 0 67 33" fill="currentColor" aria-hidden="true">
          <path d="M0 32 6.5 1h9l4 18L31 1h9l-6.5 31h-8.2l3.6-17.5L18 31h-3.7L10.6 15 7.1 32zM36 32l6.5-31h8.2L48 13.7 58.6 1H67L54 16l7.3 16h-9.1l-5.8-13.1L44 32z" />
        </svg>
      </a>
      <button
        ref={menu}
        type="button"
        className="menu-trigger"
        aria-expanded={expanded}
        aria-controls="primary"
        aria-label={expanded ? "Close menu" : "Open menu"}
        onClick={() => setExpanded((value) => !value)}
      >
        {expanded ? <X /> : <Menu />}
      </button>
      <nav
        id="primary"
        aria-label="Portfolio"
        onClick={(event) => {
          if ((event.target as Element).closest("a")) setExpanded(false);
        }}
      >
        {home ? (
          <a href="#top" aria-current="page">
            Home
          </a>
        ) : (
          <Link to="/">Home</Link>
        )}
        {home && <Chapters />}
        <Link to="/projects">Projects</Link>
        <Link to="/experiments">Experiments</Link>
        <Link to="/education">Education</Link>
      </nav>
      {home ? (
        <a href="#contact" className="pill contact" onClick={() => setExpanded(false)}>
          Contact <ArrowUpRight size={17} />
        </a>
      ) : (
        <Link className="pill contact" to="/" hash="contact">
          Contact <ArrowUpRight size={17} />
        </Link>
      )}
    </header>
  );
}

export function SocialLinks({ email = false }: { email?: boolean }) {
  return (
    <div className="social">
      <a
        href={profile.github}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Mubeen Khalid on GitHub"
        title="GitHub"
      >
        <Github aria-hidden="true" />
      </a>
      <a
        href={profile.linkedin}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Mubeen Khalid on LinkedIn"
        title="LinkedIn"
      >
        <Linkedin aria-hidden="true" />
      </a>
      <a
        href={profile.cv}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Open CV"
        title="CV"
      >
        <FileText aria-hidden="true" />
        <span>CV</span>
      </a>
      {email && (
        <Link to="/" hash="contact" aria-label="Go to contact section">
          <Mail aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

export function Sound() {
  const ref = useRef<HTMLAudioElement>(null);
  const [on, setOn] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <button
      type="button"
      className="sound"
      aria-pressed={on}
      aria-label="Meadow sounds"
      onClick={() => {
        const sound = ref.current!;
        setFailed(false);
        if (sound.paused) void sound.play().catch(() => setFailed(true));
        else sound.pause();
      }}
    >
      <audio
        src="/meadow/breeze.mp3"
        preload="none"
        loop
        ref={ref}
        onPlay={() => setOn(true)}
        onPause={() => setOn(false)}
      />
      <span aria-hidden="true" className="waveform">
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
      {failed ? "Retry sound" : on ? "Sound on" : "Sound off"}
    </button>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <SocialLinks email />
      <a href="#top">
        Back to top <ArrowUp size={16} />
      </a>
    </footer>
  );
}

export function PageTitle({ title, eyebrow }: { title: string; eyebrow: string }) {
  return (
    <div id="top" className="page-title">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
      </div>
      <a className="circle" href="#collection" aria-label={`Browse ${title}`}>
        <ArrowDown />
      </a>
    </div>
  );
}

export function ProjectRow({
  project,
  featured = false,
}: {
  project: Project;
  featured?: boolean;
}) {
  return (
    <details
      id={`project-${project.id}`}
      className="project"
      name={featured ? "featured-project" : undefined}
    >
      <summary>
        <span className="order">{project.id}</span>
        <span className="project-title">{project.title}</span>
        <span className="field">{project.category.split(" · ")[0]}</span>
        <Plus strokeWidth={1.5} aria-hidden="true" />
      </summary>
      <div className="project-info">
        <span>
          {project.category} · {project.year}
        </span>
        <p>{project.description}</p>
        {project.live && (
          <a className="text-link" href={project.live} target="_blank" rel="noopener noreferrer">
            View live <ArrowUpRight size={17} />
          </a>
        )}
        {project.repo && (
          <a className="text-link" href={project.repo} target="_blank" rel="noopener noreferrer">
            View code <Github size={17} />
          </a>
        )}
      </div>
    </details>
  );
}
