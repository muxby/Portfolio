import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  Building2,
  Compass,
  MapPin,
} from "lucide-react";
import { district } from "./project-district";
import "./project-district.css";

type Visit = (index: number) => void;

export function DistrictPin({
  pinRef,
  i,
  active,
  onVisit,
}: {
  pinRef: (node: HTMLButtonElement | null) => void;
  i: number;
  active: boolean;
  onVisit: Visit;
}) {
  const exhibit = district[i];
  return (
    <button
      type="button"
      className={
        exhibit ? "ff-district-pin" : "ff-district-pin ff-district-hub"
      }
      ref={pinRef}
      aria-label={
        exhibit
          ? "Visit district project: " + exhibit.project.title
          : "Explore the north Project District"
      }
      aria-current={active ? "location" : undefined}
      title={exhibit?.building ?? "Project District"}
      onClick={() => onVisit(i)}
    >
      {exhibit ? (
        <b>{exhibit.token}</b>
      ) : (
        <>
          <Building2 size={15} /> Project District
        </>
      )}
    </button>
  );
}

export function DistrictMenu({ onVisit }: { onVisit: Visit }) {
  return (
    <>
      <p className="ff-micro">NORTH MEADOW / FIVE EXHIBITS</p>
      <h2 id="ff-dialog-title">Project District</h2>
      <p>
        Five extra portfolio projects, across the hills beyond the highway.
        Visit any building directly.
      </p>
      <button
        type="button"
        className="ff-gold ff-district-overview"
        data-primary
        onClick={() => onVisit(-1)}
      >
        Show district on map <Compass size={17} />
      </button>
      <ol className="ff-district-menu">
        {district.map((site, i) => (
          <li key={site.id}>
            <button
              type="button"
              aria-label={"Open district project: " + site.project.title}
              onClick={() => onVisit(i)}
            >
              <b>{site.token}</b>
              <span>
                <strong>{site.project.title}</strong>
                <small>{site.building}</small>
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
    </>
  );
}

export function DistrictCard({
  index,
  live,
  onBack,
  onMenu,
  onVisit,
}: {
  index: number;
  live: boolean;
  onBack: () => void;
  onMenu: () => void;
  onVisit: Visit;
}) {
  const site = district[index];
  return (
    <aside
      className="ff-district-card"
      aria-labelledby="ff-district-card-title"
      data-district-card
    >
      <p className="ff-micro">
        {site
          ? "NORTH MEADOW / " + site.building.toUpperCase()
          : "FIELD DRIVE / NORTH MEADOW"}
      </p>
      <h2 id="ff-district-card-title" tabIndex={-1}>
        {site?.project.title ?? "Project District"}
      </h2>
      {site ? (
        <>
          <p>{site.project.description}</p>
          <p className="ff-district-field-note">{site.idea}</p>
          <a className="ff-gold" href={site.project.path}>
            View this portfolio project <ArrowDownRight size={16} />
          </a>
          <button
            className="ff-text-btn"
            type="button"
            onClick={() => onVisit((index + 1) % district.length)}
          >
            Next project <ArrowRight size={15} />
          </button>
        </>
      ) : (
        <>
          <p>
            {live
              ? "Tap a lettered building on the map, or open the list."
              : "The project list works even without the interactive map."}
          </p>
          <button type="button" className="ff-gold" onClick={onMenu}>
            Choose a project <MapPin size={16} />
          </button>
        </>
      )}
      <button
        className="ff-text-btn ff-district-return"
        type="button"
        onClick={onBack}
      >
        <ArrowLeft size={15} /> Back to the highway
      </button>
    </aside>
  );
}

export function DistrictTextNotes() {
  return (
    <section aria-labelledby="ff-district-text-title" id="ff-district-text">
      <h2 id="ff-district-text-title">Project District</h2>
      <p>Five more portfolio exhibits beyond the eight-stop highway.</p>
      <ul>
        {district.map(({ id, building, project }) => (
          <li key={id}>
            <a href={project.path}>{project.title}</a> · {building}
            <p>{project.description}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
