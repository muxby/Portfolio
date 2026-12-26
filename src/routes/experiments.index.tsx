import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { PageTitle, Portfolio } from "@/components/SiteChrome";
import "./-experiments-hub.css";

export const Route = createFileRoute("/experiments/")({
  head: () => ({
    meta: [
      { title: "Experiments | Mubeen Khalid" },
      {
        name: "description",
        content: "Interactive design and engineering studies from Mubeen Khalid’s portfolio.",
      },
    ],
  }),
  component: Experiments,
});

const exhibits = [
  {
    id: "zero",
    number: "01",
    to: "/experiments/zero",
    title: "Field Zero",
    medium: "Interactive manifesto",
    description: "Trace a mark in the frost and descend into an interactive city.",
  },
  {
    id: "sweet",
    number: "02",
    to: "/experiments/sweet",
    title: "Field Supply",
    medium: "Tactile project catalog",
    description: "Pull, peel, and turn through a collection of projects.",
  },
  {
    id: "route",
    number: "03",
    to: "/experiments/route",
    title: "Field Drive",
    medium: "Cinematic road trip",
    description:
      "Follow a westbound 3D road trip across eight states, explore Mubeen’s projects, and collect their keychains.",
  },
  {
    id: "codex",
    number: "04",
    to: "/experiments/security-codex",
    title: "Security Codex",
    medium: "Scroll-led defense archive",
    description: "Explore the original illustrated archive of defense, privacy, and access.",
  },
  {
    id: "dragon",
    number: "05",
    href: "https://dragonvalley.mubeenkhalid.com/",
    title: "Dragon Valley",
    medium: "Playable 3D portfolio",
    description:
      "Explore Aetherion, a dragon’s realm of villages, castle halls, and playable trials.",
  },
] as const;

function Diagram({ id }: { id: (typeof exhibits)[number]["id"] }) {
  if (id === "zero")
    return (
      <div className="mk-exp-art mk-exp-zero" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <span>0.</span>
      </div>
    );
  if (id === "sweet")
    return (
      <div className="mk-exp-art mk-exp-sweet" aria-hidden="true">
        <span className="mk-exp-paper">
          FIELD
          <br />
          NOTES
        </span>
        <span className="mk-exp-tape">PRESS HERE</span>
        <span className="mk-exp-peel">
          <ArrowUpRight size={23} />
        </span>
      </div>
    );
  if (id === "dragon")
    return (
      <div className="mk-exp-art mk-exp-dragon" aria-hidden="true">
        <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice">
          <circle cx="277" cy="91" r="39" fill="#d9b370" />
          <path d="M0 145 72 86l39 46 46-63 82 81 44-27 117 50v77H0Z" fill="#506a60" />
          <path d="M0 180 73 142l45 14 39-31 71 58 57-39 115 51v55H0Z" fill="#334e45" />
          <path d="M0 215 100 185l57 12 47-12 54 13 35-25 107 40v37H0Z" fill="#203b35" />
          <path
            d="M143 158c19-9 34-18 47-28-12-22-31-34-58-43 26 0 52 7 79 24 20-18 36-25 62-27-18 9-28 21-34 36l15-1 13 6-18 6-20 1c-18 18-44 28-79 31Z"
            fill="#172825"
          />
          <path
            d="M176 250c12-18 38-21 61-28 24-7 23-14 13-20"
            fill="none"
            stroke="#bc9060"
            strokeWidth="2"
          />
        </svg>
        <span>AETHERION / 05</span>
      </div>
    );
  if (id === "codex")
    return (
      <div className="mk-exp-art mk-exp-codex" aria-hidden="true">
        <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice">
          <path
            d="M0 48H400M0 96H400M0 144H400M0 192H400M49 0V250M99 0V250M149 0V250M199 0V250M249 0V250M299 0V250M349 0V250"
            stroke="#253e39"
          />
          <circle cx="200" cy="129" r="92" fill="none" stroke="#38554a" strokeDasharray="2 7" />
          <path
            d="M47 135h44l9-20 11 40 12-20h23m104 0h37m26 0h37"
            fill="none"
            stroke="#a7e4b3"
            strokeWidth="2"
          />
          <path
            d="M151 99l51-28 49 28v37c0 28-18 52-49 67-31-15-51-39-51-67z"
            fill="#183a32"
            stroke="#a7e4b3"
            strokeWidth="2"
          />
          <path d="m177 137 17 17 31-37" fill="none" stroke="#e7e0a7" strokeWidth="3" />
          <circle cx="300" cy="135" r="10" fill="#d6be77" />
        </svg>
        <span>SIGNAL → JUDGMENT / 04</span>
      </div>
    );
  return (
    <div className="mk-exp-art mk-exp-road" aria-hidden="true">
      <svg viewBox="0 0 400 230" preserveAspectRatio="xMidYMid slice">
        <circle cx="270" cy="72" r="40" fill="#ffd073" />
        <path d="M0 140 70 71l22 34 26-4 49 48 42-13 52 25 62-58 77 27v100H0Z" fill="#8b4d40" />
        <path
          d="M0 171 55 126l42-18 34 35 45 22 39-33 31 10 35 20 31-5 88 7v66H0Z"
          fill="#4d393a"
        />
        <path d="M160 230q46-66 54-66 5-1 9-4h9q-12 6 4 17 34 22 66 53Z" fill="#201d25" />
        <path
          d="M225 165q-20 9 25 65"
          fill="none"
          stroke="#edb46d"
          strokeWidth="2"
          strokeDasharray="7 6"
        />
      </svg>
      <span>FIELD ROUTE / 03</span>
    </div>
  );
}

function Experiments() {
  return (
    <Portfolio>
      <main className="mk-exp">
        <PageTitle title="Experiments" eyebrow="Interactive studies" />
        <div id="collection" className="collection">
          <section id="studies" className="mk-exp-studies" aria-label="Interactive studies">
            {exhibits.map((item) => {
              const card = (
                <>
                  <p className="mk-exp-index">
                    <span>/{item.number}</span>
                    {item.medium}
                  </p>
                  <Diagram id={item.id} />
                  <div className="mk-exp-card-title">
                    <h2>{item.title}</h2>
                    <ArrowUpRight size={24} aria-hidden="true" />
                  </div>
                  <p className="mk-exp-desc">{item.description}</p>
                </>
              );
              return "href" in item ? (
                <a href={item.href} className="mk-exp-card" key={item.id}>
                  {card}
                </a>
              ) : (
                <Link to={item.to} className="mk-exp-card" key={item.id}>
                  {card}
                </Link>
              );
            })}
          </section>
        </div>
      </main>
    </Portfolio>
  );
}
