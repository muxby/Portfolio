import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, ArrowUpRight, ArrowRight } from "lucide-react";
import { Portfolio, ProjectRow, SocialLinks, Sound } from "@/components/SiteChrome";
import { experience, projects, profile } from "@/lib/portfolio-data";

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
  return (
    <Portfolio home>
      <Sound />
      <main>
        <section id="top" data-stop className="moment intro" aria-label="Introduction">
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
        <section id="about" data-stop className="moment right">
          <div className="copy" data-copy>
            <h2 className="eyebrow">About me</h2>
            <p className="statement">
              I’m Mubeen, a software developer based in Islamabad, Pakistan. I build AI agents,
              computer vision tools, and the apps that put them to work.
            </p>
            <Link to="/experiments" className="text-link">
              Explore experiments <ArrowUpRight size={19} />
            </Link>
          </div>
        </section>
        <section id="work" data-stop className="moment work">
          <div className="copy" data-copy>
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
        <section id="experience" data-stop className="moment right career">
          <div className="copy" data-copy>
            <h2>Experience</h2>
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
          </div>
        </section>
        <section id="contact" data-stop className="moment hello">
          <div data-copy>
            <h2>Get in touch</h2>
            <a href={`mailto:${profile.email}`} className="text-link">
              {profile.email} <ArrowUpRight />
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
      </main>
    </Portfolio>
  );
}
