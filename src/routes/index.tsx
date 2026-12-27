import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, Plus, ArrowUpRight, ArrowRight } from "lucide-react";
import { Portfolio, SocialLinks, Sound } from "@/components/SiteChrome";
import { footerShare } from "@/components/meadow/portal";
import { destinations, lastShot } from "../../portal-source/site/src/timeline.js";
import { useState } from "react";
import { ScrollFillText } from "@/components/ScrollFillText";
import { scenic, stops, type StopId } from "@/components/meadow/journey";
import { education, experience, skills, certifications, profile } from "@/lib/portfolio-data";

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
const toolkit = [
  ["Programming", skills.languages],
  ["Machine learning", skills.aiml],
  ["Web & mobile", skills.frameworks],
  ["Data & infrastructure", [...skills.databases, ...skills.tools]],
] as const;
const instruments = ["Experience", "Education", "Credentials"] as const;
function Studio() {
  const [index, select] = useState(0);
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
            {experience.map((job) => (
              <article key={job.company}>
                <p className="eyebrow">{job.period}</p>
                <h3>
                  {job.role} · {job.company}
                </h3>
                <p>{job.detail}</p>
              </article>
            ))}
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
        {index === 1 && (
          <>
            {education.map((item) => (
              <article key={item.degree}>
                <p className="eyebrow">{item.period}</p>
                <h3>{item.degree}</h3>
                <p>{item.school}</p>
                <p>{item.detail}</p>
              </article>
            ))}
          </>
        )}
        {index === 2 && (
          <>
            {certifications.map((item) => (
              <article key={item.title}>
                <p className="eyebrow">{item.issuer}</p>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </article>
            ))}
            <Link to="/education" className="text-link">
              Education &amp; credentials <ArrowUpRight size={18} />
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

// Match the embedded camera's own Chapter 04 marker, including the space
// reserved after the last shot for the contact footer.
const projectPosition = ((1 - footerShare) * destinations.get("#work")!) / lastShot;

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
        <Waypoint id="toolkit" />
        <section data-from={24.8} data-to={31.95} className="moment work">
          <div className="copy" data-copy>
            <p className="chapter-note">02 &nbsp; Woodland crossing</p>
            <h2>My toolkit</h2>
            <div className="project-list">
              {toolkit.map(([name, items], i) => (
                <details className="project" name="toolkit" key={name}>
                  <summary>
                    <span className="order">0{i + 1}</span>
                    <span className="project-title">{name}</span>
                    <Plus strokeWidth={1.5} aria-hidden="true" />
                  </summary>
                  <div className="project-info">
                    <p>{items.join(" · ")}</p>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>
        <Waypoint id="observatory" />
        <Waypoint id="experience" />
        <section data-from={50.8} data-to={56.35} className="moment right career">
          <Studio />
        </section>
        <section data-from={59.1} data-to={64.1} className="moment departure scenic">
          <div data-copy>
            <p className="chapter-note">04 &nbsp; Forest railway</p>
            <h2>Fern Hollow</h2>
            <a href="#forest" className="text-link">
              Walk to the station <ArrowRight size={19} />
            </a>
          </div>
        </section>
        <Waypoint id="forest" />
        <Waypoint id="railway" />
        <Waypoint id="tree" />
        <section className="portal-fallback" aria-label="Next chapter">
          <a className="pill" href="#beyond">
            Enter the next chapter <ArrowRight size={18} />
          </a>
        </section>
        <Waypoint id="beyond" />
      </main>
      <div className="study-track" aria-hidden="true">
        <div
          id="work"
          style={{
            top: `calc((100% - var(--study-inset)) * ${projectPosition} + var(--study-inset) - 100dvh)`,
          }}
        />
        <div id="contact" />
      </div>
    </Portfolio>
  );
}
