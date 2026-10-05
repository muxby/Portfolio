import { createFileRoute } from "@tanstack/react-router";
import { SiteFooter, SiteHeader, useLenis, useScrollReveal } from "@/components/SiteChrome";
import { education, certifications } from "@/lib/portfolio-data";

const title = "Education | Mubeen Khalid";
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
      <main className="mx-auto max-w-6xl px-5 pt-36 pb-24 sm:px-6 sm:pt-40 sm:pb-32">
        <p className="reveal text-[10px] font-medium uppercase tracking-[0.25em] text-muted-foreground sm:text-xs sm:tracking-[0.35em]">Academic background</p>
        <h1 className="reveal font-display mt-4 text-5xl font-medium tracking-tight sm:text-6xl md:text-8xl">
          <span className="reveal-line"><span>Education</span></span>
        </h1>
        <div className="mt-10 divide-y divide-border border-y border-border sm:mt-16">
          {education.map((e) => (
             <div key={e.degree} className="reveal grid min-w-0 gap-4 px-1 py-8 sm:px-2 md:grid-cols-[200px_minmax(0,1fr)] md:px-6 md:py-10">
              <span className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">{e.period}</span>
              <div>
                 <h2 className="font-display text-3xl leading-tight font-medium tracking-tight md:text-5xl">{e.degree}</h2>
                <p className="mt-2 text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">{e.school}</p>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">{e.detail}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Certifications */}
        <section className="mt-20 sm:mt-28 md:mt-36">
          <p className="reveal text-[10px] font-medium uppercase tracking-[0.25em] text-muted-foreground sm:text-xs sm:tracking-[0.35em]">Credentials</p>
          <h2 className="reveal font-display mt-4 text-4xl font-medium tracking-tight sm:text-5xl md:text-7xl">
            <span className="reveal-line"><span>Certifications</span></span>
          </h2>
          <div className="mt-10 divide-y divide-border border-y border-border sm:mt-16">
            {certifications.map((c) => (
              <div key={c.title} className="reveal grid min-w-0 gap-4 px-1 py-8 sm:px-2 md:grid-cols-[200px_minmax(0,1fr)] md:px-6 md:py-10">
                <span className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">{c.issuer}</span>
                <div>
                  <h3 className="font-display text-2xl leading-tight font-medium tracking-tight md:text-4xl">{c.title}</h3>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">{c.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
