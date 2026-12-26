import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ProjectRow, PageTitle, Portfolio } from "@/components/SiteChrome";
import { projects } from "@/lib/portfolio-data";

const title = "Projects | Mubeen Khalid";
const description =
  "All AI/ML and software projects by Mubeen Khalid, with live demos and source code.";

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
  useEffect(() => {
    // Project links from the interactive studies include a fragment.
    const revealProject = () => {
      const row = document.getElementById(window.location.hash.slice(1));
      if (row instanceof HTMLDetailsElement) {
        row.open = true;
        row.scrollIntoView({ block: "start" });
      }
    };
    revealProject();
    window.addEventListener("hashchange", revealProject);
    return () => window.removeEventListener("hashchange", revealProject);
  }, []);

  return (
    <Portfolio>
      <main>
        <PageTitle eyebrow={`Portfolio · ${projects.length} projects`} title="Projects" />
        <div className="collection" id="collection">
          <div className="project-list">
            {projects.map((project) => (
              <ProjectRow key={project.id} project={project} />
            ))}
          </div>
        </div>
      </main>
    </Portfolio>
  );
}
