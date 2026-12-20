import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CarFront,
  Compass,
  MapPin,
} from "lucide-react";
import { district } from "./project-district";
import "./project-district.css";

type Visit = (index: number) => void;
type Drive = () => void;

export function DistrictWayfinding({
  direction = "right",
  label = "Projects",
}: {
  direction?: "right" | "left" | "up";
  label?: string;
}) {
  const ExitArrow =
    direction === "left"
      ? ArrowLeft
      : direction === "up"
        ? ArrowUpRight
        : ArrowRight;
  return (
    <span className="ff-district-wayfinding">
      <span>{label}</span> <ExitArrow size={17} aria-hidden="true" />
    </span>
  );
}

export function DistrictPin({
  pinRef,
  i,
  active,
  showName = false,
  onVisit,
}: {
  pinRef: (node: HTMLButtonElement | null) => void;
  i: number;
  active: boolean;
  showName?: boolean;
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
          ? "Visit district project: " +
            exhibit.project.title +
            (showName ? ", " + exhibit.building : "")
          : "Projects: Explore the north Project District"
      }
      aria-current={active ? "location" : undefined}
      title={exhibit?.building ?? "Project District"}
      onClick={() => onVisit(i)}
    >
      {exhibit ? (
        <>
          <b>{exhibit.token}</b>
          {showName && !active && (
            <span
              className="ff-district-pin-name"
              data-side={i >= 3 ? "left" : "right"}
              aria-hidden="true"
            >
              {exhibit.building}
            </span>
          )}
        </>
      ) : (
        <DistrictWayfinding />
      )}
    </button>
  );
}

export function DistrictMenu({
  onVisit,
  onDrive,
}: {
  onVisit: Visit;
  onDrive?: Drive;
}) {
  return (
    <>
      <p className="ff-micro">NORTH MEADOW / FIVE EXHIBITS</p>
      <h2 id="ff-dialog-title">Project District</h2>
      <p>
        Five extra portfolio projects, across the hills beyond the highway.
        Visit any building directly.
      </p>
      <div className="ff-district-menu-actions">
        {onDrive && (
          <button
            type="button"
            className="ff-gold"
            data-primary
            onClick={onDrive}
          >
            Drive to Project District <CarFront size={17} aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          className={onDrive ? "ff-district-secondary" : "ff-gold"}
          data-primary={onDrive ? undefined : true}
          onClick={() => onVisit(-1)}
        >
          Show district on map <Compass size={17} aria-hidden="true" />
        </button>
      </div>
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
  onDrive,
  onReturnDrive,
  arrivedAtGate = false,
  backLabel = "Back to the highway",
}: {
  index: number;
  live: boolean;
  onBack: () => void;
  onMenu: () => void;
  onVisit: Visit;
  onDrive?: Drive;
  onReturnDrive?: Drive;
  arrivedAtGate?: boolean;
  backLabel?: string | undefined;
}) {
  const site = district[index];
  return (
    <aside
      className="ff-district-card"
      aria-labelledby="ff-district-card-title"
      data-district-card
    >
      <header className="ff-district-heading">
        <p className="ff-micro">
          {site
            ? "NORTH MEADOW / " + site.building.toUpperCase()
            : arrivedAtGate
              ? "ARRIVED / NORTH MEADOW GATE"
              : "FIELD DRIVE / NORTH MEADOW"}
        </p>
        <h2 id="ff-district-card-title" tabIndex={-1}>
          {site?.project.title ?? "Project District"}
        </h2>
      </header>
      <div className="ff-district-card-body">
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
        {!site && onDrive && (
          <button
            className="ff-district-secondary"
            type="button"
            onClick={onDrive}
          >
            Drive to Project District <CarFront size={16} aria-hidden="true" />
          </button>
        )}
        {onReturnDrive && (
          <button
            className="ff-district-secondary"
            type="button"
            onClick={onReturnDrive}
          >
            Drive back to Chicago <CarFront size={16} aria-hidden="true" />
          </button>
        )}
        <button
          className="ff-text-btn ff-district-return"
          type="button"
          onClick={onBack}
        >
          <ArrowLeft size={15} aria-hidden="true" /> {backLabel}
        </button>
      </div>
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
