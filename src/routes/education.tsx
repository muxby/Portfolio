import { createFileRoute } from "@tanstack/react-router";
import { PageTitle, Portfolio } from "@/components/SiteChrome";
import { education, certifications } from "@/lib/portfolio-data";

const title = "Education | Mubeen Khalid";
const description =
  "Academic background of Mubeen Khalid, AI/ML software developer from Islamabad, Pakistan.";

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
  return (
    <Portfolio>
      <main>
        <PageTitle eyebrow="Academic background" title="Education" />
        <div className="collection" id="collection">
          {education.map((e) => (
            <article className="credential" key={e.degree}>
              <p className="eyebrow">{e.period}</p>
              <div>
                <h2>{e.degree}</h2>
                <p>{e.school}</p>
                <p>{e.detail}</p>
              </div>
            </article>
          ))}
          {certifications.map((c) => (
            <article className="credential certification" key={c.title}>
              <p className="eyebrow">Certification</p>
              <div>
                <h2>{c.title}</h2>
                <p>{c.issuer}</p>
                <p>{c.detail}</p>
              </div>
            </article>
          ))}
        </div>
      </main>
    </Portfolio>
  );
}
