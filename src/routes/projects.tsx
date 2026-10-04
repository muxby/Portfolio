import { createFileRoute } from "@tanstack/react-router";
import { ProjectRow, SiteFooter, SiteHeader, useLenis, useScrollReveal } from "@/components/SiteChrome";
import { projects } from "@/lib/portfolio-data";

const title = "Projects — Mubeen Khalid";
const description = "All AI/ML and software projects by Mubeen Khalid, with live demos and source code.";

export const Route = createFileRoute("/projects")({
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
  component: ProjectsPage,
});

function ProjectsPage() {
  useLenis();
  useScrollReveal();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-6 pt-40 pb-32">
        <p className="reveal text-xs font-medium uppercase tracking-[0.35em] text-muted-foreground">github.com/muxby</p>
        <h1 className="reveal font-display mt-4 text-6xl font-medium tracking-tight md:text-8xl">
          <span className="reveal-line"><span>All Projects</span></span>
        </h1>
        <div className="mt-16 divide-y divide-border border-y border-border">
          {projects.map((p) => <ProjectRow key={p.id} project={p} />)}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
