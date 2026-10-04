import { createFileRoute } from "@tanstack/react-router";
import portrait from "@/assets/portrait.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ava Sterling — Creative Director & Designer" },
      {
        name: "description",
        content:
          "Portfolio of Ava Sterling, a creative director crafting timeless, monochrome brand experiences and editorial design.",
      },
      { property: "og:title", content: "Ava Sterling — Creative Director & Designer" },
      {
        property: "og:description",
        content:
          "Portfolio of Ava Sterling, a creative director crafting timeless, monochrome brand experiences and editorial design.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const works = [
  { id: "01", title: "Maison Noir", category: "Brand Identity", year: "2026" },
  { id: "02", title: "Éditorial", category: "Print & Editorial", year: "2025" },
  { id: "03", title: "Studio Lumen", category: "Art Direction", year: "2025" },
  { id: "04", title: "Monochrome", category: "Digital Experience", year: "2024" },
];

const services = [
  "Brand Identity",
  "Art Direction",
  "Editorial Design",
  "Digital Experiences",
];

function Index() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Nav */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <span className="font-display text-xl font-semibold tracking-wide">
            A.S.
          </span>
          <div className="flex items-center gap-8 text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
            <a href="#work" className="transition-colors hover:text-foreground">
              Work
            </a>
            <a href="#about" className="transition-colors hover:text-foreground">
              About
            </a>
            <a
              href="#contact"
              className="border border-foreground px-4 py-2 text-foreground transition-colors hover:bg-foreground hover:text-background"
            >
              Contact
            </a>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section className="mx-auto grid max-w-6xl gap-12 px-6 pt-40 pb-24 md:grid-cols-2 md:items-center md:gap-16">
        <div className="animate-fade-up">
          <p className="text-xs font-medium uppercase tracking-[0.35em] text-muted-foreground">
            Creative Director — Paris
          </p>
          <h1 className="font-display mt-6 text-6xl leading-[0.95] font-medium tracking-tight text-balance md:text-8xl">
            Ava
            <br />
            Sterling
          </h1>
          <p className="mt-8 max-w-md text-base leading-relaxed text-muted-foreground">
            I craft timeless brand experiences in black and white — where
            restraint becomes the loudest statement.
          </p>
          <a
            href="#work"
            className="mt-10 inline-flex items-center gap-3 border border-foreground px-8 py-4 text-xs font-medium uppercase tracking-[0.25em] transition-colors hover:bg-foreground hover:text-background"
          >
            View Selected Work
          </a>
        </div>
        <div className="animate-fade-up-delayed">
          <div className="overflow-hidden border border-border">
            <img
              src={portrait}
              alt="Ava Sterling, creative director"
              width={1024}
              height={1280}
              className="h-full w-full object-cover grayscale"
            />
          </div>
        </div>
      </section>

      {/* Marquee divider */}
      <div className="border-y border-border py-6">
        <p className="text-center text-xs font-medium uppercase tracking-[0.5em] text-muted-foreground">
          Form · Contrast · Silence · Precision
        </p>
      </div>

      {/* Work */}
      <section id="work" className="mx-auto max-w-6xl px-6 py-24">
        <h2 className="font-display text-4xl font-medium tracking-tight md:text-5xl">
          Selected Work
        </h2>
        <div className="mt-12 divide-y divide-border border-y border-border">
          {works.map((work) => (
            <a
              key={work.id}
              href="#contact"
              className="group flex items-baseline justify-between gap-6 py-8 transition-colors hover:bg-secondary"
            >
              <div className="flex items-baseline gap-6 px-2 md:gap-10 md:px-6">
                <span className="text-xs font-medium tracking-widest text-muted-foreground">
                  {work.id}
                </span>
                <span className="font-display text-3xl font-medium tracking-tight transition-transform duration-300 group-hover:translate-x-2 md:text-5xl">
                  {work.title}
                </span>
              </div>
              <div className="flex items-baseline gap-6 px-2 text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground md:gap-10 md:px-6">
                <span className="hidden sm:inline">{work.category}</span>
                <span>{work.year}</span>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* About */}
      <section id="about" className="border-t border-border bg-secondary">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-24 md:grid-cols-2">
          <h2 className="font-display text-4xl font-medium tracking-tight md:text-5xl">
            About
          </h2>
          <div>
            <p className="text-base leading-relaxed text-muted-foreground">
              For over a decade I have partnered with fashion houses, galleries,
              and cultural institutions to distill their essence into pure,
              monochromatic visual languages. My practice is guided by a single
              belief: elegance is refusal.
            </p>
            <ul className="mt-10 grid grid-cols-2 gap-px border border-border bg-border">
              {services.map((service) => (
                <li
                  key={service}
                  className="bg-background px-6 py-5 text-xs font-medium uppercase tracking-[0.2em]"
                >
                  {service}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="mx-auto max-w-6xl px-6 py-24 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.35em] text-muted-foreground">
          Let's create together
        </p>
        <a
          href="mailto:hello@avasterling.com"
          className="font-display mt-6 inline-block text-4xl font-medium tracking-tight underline decoration-1 underline-offset-8 transition-opacity hover:opacity-60 md:text-6xl"
        >
          hello@avasterling.com
        </a>
      </section>

      {/* Footer */}
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground sm:flex-row">
          <span>© 2026 Ava Sterling</span>
          <div className="flex gap-8">
            <a href="#contact" className="transition-colors hover:text-foreground">
              Instagram
            </a>
            <a href="#contact" className="transition-colors hover:text-foreground">
              Behance
            </a>
            <a href="#contact" className="transition-colors hover:text-foreground">
              LinkedIn
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
