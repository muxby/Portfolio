import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import "./-experiments-hub.css";

export const Route = createFileRoute("/experiments/")({
  head: () => ({
    meta: [
      { title: "Experiments | Mubeen Khalid" },
      { name: "description", content: "Three interactive ways to explore Mubeen Khalid’s portfolio." },
    ],
  }),
  component: Experiments,
});

const exhibits = [
  {
    id: "zero", number: "01", to: "/experiments/zero",
    title: "Field Zero", medium: "Interactive manifesto",
    description: "Trace a mark in the frost and descend into an interactive city.",
  },
  {
    id: "sweet", number: "02", to: "/experiments/sweet",
    title: "Field Supply", medium: "Tactile project catalog",
    description: "Pull, peel, and turn through a collection of projects.",
  },
  {
    id: "route", number: "03", to: "/experiments/route",
    title: "Field Drive", medium: "Cinematic road trip",
    description: "Drive a miniature relief map between a transit works, market arcade, and orbital observatory.",
  },
] as const;

function Diagram({ id }: { id: (typeof exhibits)[number]["id"] }) {
  if (id === "zero") return (
    <div className="mk-exp-art mk-exp-zero" aria-hidden="true">
      <i /><i /><i /><i /><span>0.</span>
    </div>
  );
  if (id === "sweet") return (
    <div className="mk-exp-art mk-exp-sweet" aria-hidden="true">
      <span className="mk-exp-paper">FIELD<br />NOTES</span>
      <span className="mk-exp-tape">PRESS HERE</span>
      <span className="mk-exp-peel"><ArrowUpRight size={23} /></span>
    </div>
  );
  return (
    <div className="mk-exp-art mk-exp-road" aria-hidden="true">
      <svg viewBox="0 0 400 230" preserveAspectRatio="xMidYMid slice">
        <circle cx="270" cy="72" r="40" fill="#ffd073" />
        <path d="M0 140 70 71l22 34 26-4 49 48 42-13 52 25 62-58 77 27v100H0Z" fill="#8b4d40" />
        <path d="M0 171 55 126l42-18 34 35 45 22 39-33 31 10 35 20 31-5 88 7v66H0Z" fill="#4d393a" />
        <path d="M160 230q46-66 54-66 5-1 9-4h9q-12 6 4 17 34 22 66 53Z" fill="#201d25" />
        <path d="M225 165q-20 9 25 65" fill="none" stroke="#edb46d" strokeWidth="2" strokeDasharray="7 6" />
      </svg>
      <span>FIELD ROUTE / 03</span>
    </div>
  );
}

function Experiments() {
  return (
    <div className="mk-exp">
      <header className="mk-exp-bar">
        <Link to="/" className="mk-exp-brand"><span>MK</span> Mubeen Khalid</Link>
        <nav aria-label="Portfolio">
          <Link to="/projects">Projects <ArrowUpRight size={15} aria-hidden="true" /></Link>
        </nav>
      </header>
      <main className="mk-exp-main">
        <div className="mk-exp-hero">
          <p className="mk-exp-kicker"><span /> Independent portfolio studies</p>
          <h1>Experiments<span>.</span></h1>
          <div className="mk-exp-intro">
            <p>Same body of work, three different ways in. Choose a study in type, touch, or motion.</p>
            <a href="#studies" aria-label="Browse the three studies"><ArrowDownRight size={30} aria-hidden="true" /></a>
          </div>
        </div>
        <section id="studies" className="mk-exp-studies" aria-label="Interactive studies">
          {exhibits.map((item) => (
            <Link to={item.to} className="mk-exp-card" key={item.id}>
              <p className="mk-exp-index"><span>/{item.number}</span>{item.medium}</p>
              <Diagram id={item.id} />
              <div className="mk-exp-card-title"><h2>{item.title}</h2><ArrowUpRight size={24} aria-hidden="true" /></div>
              <p className="mk-exp-desc">{item.description}</p>
            </Link>
          ))}
        </section>
      </main>
      <footer className="mk-exp-end"><Link to="/">Back to the portfolio</Link><span>MK / 01–03</span></footer>
    </div>
  );
}
