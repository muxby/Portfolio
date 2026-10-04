import { createFileRoute } from "@tanstack/react-router";
import { SiteFooter, SiteHeader, useLenis, useScrollReveal } from "@/components/SiteChrome";
import { education } from "@/lib/portfolio-data";

const title = "Education — Mubeen Khalid";
const description = "Academic background of Mubeen Khalid, AI/ML software developer from Islamabad, Pakistan.";

export const Route = createFileRoute("/education")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EducationPage,
});

function EducationPage() {
  useLenis();
  useScrollReveal();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-6 pt-40 pb-32">
        <p className="reveal text-xs font-medium uppercase tracking-[0.35em] text-muted-foreground">Academic background</p>
        <h1 className="reveal font-display mt-4 text-6xl font-medium tracking-tight md:text-8xl">
          <span className="reveal-line"><span>Education</span></span>
        </h1>
        <div className="mt-16 divide-y divide-border border-y border-border">
          {education.map((e) => (
            <div key={e.degree} className="reveal grid gap-4 px-2 py-10 md:grid-cols-[200px_1fr] md:px-6">
              <span className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">{e.period}</span>
              <div>
                <h2 className="font-display text-3xl font-medium tracking-tight md:text-5xl">{e.degree}</h2>
                <p className="mt-2 text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">{e.school}</p>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">{e.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
