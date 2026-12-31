import { Plus } from "lucide-react";
import { createFileRoute } from "@tanstack/react-router";
import { PageTitle, Portfolio } from "@/components/SiteChrome";
import { experience } from "@/lib/portfolio-data";

const title = "Experience | Mubeen Khalid";
const description =
  "Mubeen Khalid’s experience in student leadership and AI education.";

export const Route = createFileRoute("/experience")({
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
  component: ExperiencePage,
});

function ExperiencePage() {
  return (
    <Portfolio>
      <main>
        <PageTitle eyebrow={`Portfolio · ${experience.length} roles`} title="Experience" />
        <div className="collection" id="collection">
          <div className="project-list">
            {experience.map(({ role, company, period, detail }) => (
              <details className="project" key={company}>
                <summary>
                  <span className="project-title">{role}</span>
                  <span className="field">{company}</span>
                  <Plus strokeWidth={1.5} aria-hidden="true" />
                </summary>
                <div className="project-info">
                  <span>
                    {company} · {period}
                  </span>
                  <p>{detail}</p>
                </div>
              </details>
            ))}
          </div>
        </div>
      </main>
    </Portfolio>
  );
}
