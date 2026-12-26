import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, ArrowUpRight, ArrowRight } from "lucide-react";
import { Portfolio, ProjectRow, SocialLinks, Sound } from "@/components/SiteChrome";
import { useState } from "react";
import { ScrollFillText } from "@/components/ScrollFillText";
import { scenic, stops, type StopId } from "@/components/meadow/journey";
import { education, experience, projects, profile } from "@/lib/portfolio-data";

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

function Waypoint({ id }: { id: StopId }) {
  const stop = stops.find((item) => item.id === id)!;
  return (
    <div
      id={id}
      className={scenic(id) ? "waypoint scenic" : "waypoint"}
      style={{ top: "calc(var(--travel) * " + stop.at / 100 + ")" }}
    />
  );
}
const instruments = ["Projects", "Experience", "Education", "Research"] as const;
function Studio() {
  const [index, select] = useState(1);
  return (
    <div className="copy" data-copy data-instrument={index}>
      <p className="chapter-note">03 &nbsp; Inside the studio</p>
      <div className="switches" role="group" aria-label="Studio displays">
        {instruments.map((label, i) => (
          <button type="button" key={label} aria-pressed={index === i} onClick={() => select(i)}>
            {label}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <h2>{instruments[index]}</h2>
        {index === 0 && (
          <>
            <article>
              <h3>{projects[0]!.title}</h3>
              <p>{projects[0]!.description}</p>
            </article>
            <Link to="/projects" className="text-link">
              All {projects.length} projects <ArrowUpRight size={18} />
            </Link>
          </>
        )}
        {index === 1 && (
          <>
            {experience.map((job) => (
              <article key={job.company}>
                <p className="eyebrow">{job.period}</p>
                <h3>
                  {job.role} · {job.company}
                </h3>
                <p>{job.detail}</p>
              </article>
            ))}
            <Link to="/education" className="text-link">
              Education &amp; credentials <ArrowUpRight size={18} />
            </Link>
            <a className="activity" href={profile.github} target="_blank" rel="noopener noreferrer">
              <span>
                GitHub contributions <ArrowUpRight size={17} />
              </span>
              <img
                loading="lazy"
                width="820"
                height="128"
                src="/api/public/github-contributions"
                alt="Mubeen Khalid’s GitHub contribution graph"
              />
            </a>
          </>
        )}
        {index === 2 && (
          <>
            {education.map((item) => (
              <article key={item.degree}>
                <p className="eyebrow">{item.period}</p>
                <h3>{item.degree}</h3>
                <p>{item.school}</p>
                <p>{item.detail}</p>
              </article>
            ))}
            <Link to="/education" className="text-link">
              View credentials <ArrowUpRight size={18} />
            </Link>
          </>
        )}
        {index === 3 && (
          <>
            <article>
              <h3>Explainable computer vision</h3>
              <p>
                In SkySight-XAI, I compare what a convolutional network and a Vision Transformer
                focus on when classifying aerial images.
              </p>
            </article>
            <article>
              <h3>Multi-agent systems</h3>
              <p>
                CityMind explores how agents plan routes and make decisions in a simulated city.
              </p>
            </article>
            <Link to="/experiments" className="text-link">
              Explore experiments <ArrowUpRight size={18} />
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

function Index() {
  return (
    <Portfolio home>
      <Sound />
      <main className="itinerary">
        <Waypoint id="top" />
        <section data-from={-2} data-to={3.4} className="moment intro" aria-label="Introduction">
          <div className="name" data-copy>
            <h1>
              <span>Mubeen</span>
              <span>Khalid</span>
            </h1>
            <p>AI/ML Software Developer</p>
          </div>
          <div className="intro-bar">
            <SocialLinks />
            <a className="explore" href="#about">
              <span className="circle">
                <ArrowDown size={18} />
              </span>
              Scroll to explore
            </a>
          </div>
        </section>
        <Waypoint id="about" />
        <section data-from={8} data-to={22} className="moment right">
          <div className="copy" data-copy>
            <h2 className="eyebrow">
              {" "}
              <span className="section-no">01</span> About me
            </h2>
            <ScrollFillText
              className="statement"
              text="I’m Mubeen, a software developer based in Islamabad, Pakistan. I build AI agents, computer vision tools, and the apps that put them to work."
            />
            <Link to="/experiments" className="text-link">
              Explore experiments <ArrowUpRight size={19} />
            </Link>
          </div>
        </section>
        <Waypoint id="work" />
        <section data-from={24.8} data-to={31.95} className="moment work">
          <div className="copy" data-copy>
            <p className="chapter-note">02 &nbsp; Woodland crossing</p>
            <h2>Selected work</h2>
            <div className="project-list">
              {projects.slice(0, 3).map((project) => (
                <ProjectRow featured project={project} key={project.id} />
              ))}
            </div>
            <Link to="/projects" className="pill">
              All {projects.length} projects <ArrowRight size={17} />
            </Link>
          </div>
        </section>
        <Waypoint id="observatory" />
        <Waypoint id="experience" />
        <section data-from={50.8} data-to={56.35} className="moment right career">
          <Studio />
        </section>
        <Waypoint id="contact" />
        <section data-from={59.1} data-to={64.1} className="moment hello">
          <div data-copy>
            <p className="chapter-note">04 &nbsp; Forest edge</p>
            <h2>Get in touch</h2>
            <a
              href={`mailto:${profile.email}`}
              className="text-link email-link"
              aria-label={profile.email}
            >
              {Array.from(profile.email).map((ch, i) => (
                <span
                  key={i}
                  className="email-ch"
                  aria-hidden="true"
                  style={{ ["--ch-delay" as string]: `${i * 18}ms` }}
                >
                  {ch}
                </span>
              ))}
              <span className="email-underline" aria-hidden="true" />
            </a>
          </div>
          <footer className="intro-bar">
            <SocialLinks />
            <a className="explore" href="#top">
              <span className="circle">
                <ArrowUp size={18} />
              </span>
              Back to top
            </a>
          </footer>
        </section>
        <Waypoint id="forest" />
        <Waypoint id="tree" />
        <section className="portal-fallback" aria-label="Next chapter">
          <a className="pill" href="#beyond">
            Enter the next chapter <ArrowRight size={18} />
          </a>
        </section>
        <Waypoint id="beyond" />
      </main>
      <div className="study-track" aria-hidden="true" />
    </Portfolio>
  );
}
