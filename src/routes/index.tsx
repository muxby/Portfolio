import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUpRight, ArrowRight } from "lucide-react";
import { Portfolio, SocialLinks, Sound } from "@/components/SiteChrome";
import { footerShare } from "@/components/meadow/portal";
import {
  destinations,
  lastShot,
} from "../../portal-source/site/src/timeline.js";
import { Fragment, type CSSProperties } from "react";
import { ScrollFillText } from "@/components/ScrollFillText";
import { scenic, stops, type StopId } from "@/components/meadow/journey";
import {
  education,
  experience,
  skills,
  certifications,
  profile,
} from "@/lib/portfolio-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mubeen Khalid | AI/ML Software Developer" },
      {
        name: "description",
        content:
          "Portfolio of Mubeen Khalid, a software developer in Islamabad, Pakistan specializing in artificial intelligence and machine learning.",
      },
      {
        property: "og:title",
        content: "Mubeen Khalid | AI/ML Software Developer",
      },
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
  ["Web, mobile & desktop", skills.frameworks],
  ["Data & infrastructure", [...skills.databases, ...skills.tools]],
] as const;
// Scatter adjacent letters within each line, keeping lines in reading order.
function LetterLine({
  text,
  line,
  ordered = false,
}: {
  text: string;
  line: number;
  ordered?: boolean;
}) {
  let cursor = 0;
  return (
    <span className="journey-line" aria-label={text}>
      {text.split(" ").map((word, i, words) => (
        <Fragment key={i}>
          {i > 0 && " "}
          <span aria-hidden="true" className="journey-word">
            {Array.from(word, (letter, j) => (
              <span
                key={j}
                style={
                  {
                    "--delay": ordered
                      ? (cursor++ * 0.45) / text.length
                      : line * 0.18 +
                        (i / words.length) * 0.16 +
                        ((i * 7 + j * 13) % 17) * 0.008,
                  } as CSSProperties
                }
              >
                {letter}
              </span>
            ))}
          </span>
        </Fragment>
      ))}
    </span>
  );
}

function RailNotes() {
  return (
    <>
      <Waypoint id="education" />
      {education.map((item) => (
        <section
          className="moment rail-note"
          key={item.degree}
          data-from={72.7}
          data-to={77.6}
        >
          <div className="copy" data-copy>
            <h2 className="folio-label">Education</h2>
            <h3>
              <LetterLine text={item.degree} line={0} />
            </h3>
            <p>
              <LetterLine text={item.school} line={1} />
            </p>
            <p>
              <LetterLine text={item.period} line={2} />
            </p>
          </div>
        </section>
      ))}
      <Waypoint id="certifications" />
      {certifications.map((item) => (
        <section
          className="moment right rail-note"
          key={item.title}
          data-from={79.1}
          data-to={83.8}
        >
          <div className="copy" data-copy>
            <h2 className="folio-label">Certifications</h2>
            <h3>
              <LetterLine text={item.title} line={0} />
            </h3>
            <p>
              <LetterLine text={item.issuer} line={1} />
            </p>
            <p>
              <LetterLine text={item.detail} line={2} />
            </p>
            <Link to="/education" className="text-link">
              Academic background <ArrowUpRight size={16} />
            </Link>
          </div>
        </section>
      ))}
    </>
  );
}

// Match the embedded camera's own Chapter 04 marker, including the space
// reserved after the last shot for the contact footer.
const projectPosition =
  ((1 - footerShare) * destinations.get("#work")!) / lastShot;

function Index() {
  return (
    <Portfolio home>
      <Sound />
      <main className="itinerary">
        <Waypoint id="top" />
        <section
          data-from={-2}
          data-to={3.4}
          className="moment intro"
          aria-label="Introduction"
        >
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
            <ScrollFillText
              className="statement"
              text="I’m Mubeen, a software developer based in Islamabad, Pakistan. I build AI agents, computer vision tools, and the apps that put them to work."
            />
          </div>
        </section>
        <Waypoint id="toolkit" />
        <section
          data-from={23.7}
          data-to={34.2}
          className="moment work toolkit"
        >
          <div className="copy" data-copy>
            <div className="toolkit-roll" aria-label="Technical skills">
              {toolkit.map(([name, items], i) => (
                <div
                  className="toolkit-group"
                  key={name}
                  style={{ "--group": i } as CSSProperties}
                >
                  <h3>{name}</h3>
                  <div className="toolkit-letters">
                    {items.map((item, j) => (
                      <span
                        className="toolkit-item"
                        key={item}
                        aria-label={item}
                      >
                        {Array.from(item).map((letter, k) => (
                          <span
                            aria-hidden="true"
                            key={k}
                            style={
                              {
                                "--offset":
                                  (j / Math.max(1, items.length - 1)) * 0.6 +
                                  ((k * 17 + j * 13) % 11) / 35,
                              } as CSSProperties
                            }
                          >
                            {letter === " " ? "\u00a0" : letter}
                          </span>
                        ))}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
        <Waypoint id="observatory" />
        <Waypoint id="experience" />
        {experience.map((job, i) => (
          <section
            key={job.company}
            className="moment right studio-role"
            data-from={49.6 + i * 2.85}
            data-to={52.45 + i * 2.85}
            data-role={i}
          >
            <div data-copy className="copy">
              <p className="folio-label">Experience</p>
              <h2>
                <LetterLine text={job.role} line={0} ordered />
              </h2>
              <p className="role-company">{job.company}</p>
              <p className="role-date">{job.period}</p>
              <p>{job.detail}</p>
              {i === 0 && (
                <a
                  className="activity graph-fallback"
                  href={profile.github}
                  target="_blank"
                  rel="noopener noreferrer"
                >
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
              )}
            </div>
          </section>
        ))}
        <section
          data-from={59.1}
          data-to={64.1}
          className="moment departure scenic"
        >
          <div data-copy>
            <a href="#forest" className="text-link">
              Walk to the station <ArrowRight size={19} />
            </a>
          </div>
        </section>
        <Waypoint id="forest" />
        <Waypoint id="railway" />
        <RailNotes />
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
