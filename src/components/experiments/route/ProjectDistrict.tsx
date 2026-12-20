import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  CarFront,
  Compass,
  MapPin,
  X,
} from "lucide-react";
import { DistrictSignFace, DistrictSignArrow } from "./DistrictSignArt";
import { district } from "./project-district";
import { MobileDisclosure } from "./MobileDisclosure";
import "./project-district.css";
import "./district-sign-art.css";

type Visit = (index: number) => void;
type Drive = () => void;

export function DistrictWayfinding({
  direction = "right",
  label = "Projects",
}: {
  direction?: "right" | "left" | "up";
  label?: string;
}) {
  return (
    <span
      className="ff-district-wayfinding"
      data-sign-length={label.length > 12 ? "long" : undefined}
    >
      <DistrictSignFace />
      <span aria-hidden="true" className="ff-district-sign-wake" />
      <span className="ff-district-board-copy">
        <span>{label}</span>
        <DistrictSignArrow direction={direction} />
      </span>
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
  onReturnDrive,
}: {
  onVisit: Visit;
  onDrive?: Drive;
  onReturnDrive?: Drive;
}) {
  return (
    <>
      <p className="ff-micro">NORTH MEADOW / FIVE EXHIBITS</p>
      <h2 id="ff-dialog-title">Project District</h2>
      <p className="ff-desktop-only">
        Five extra portfolio projects, across the hills beyond the highway.
        Visit any building directly.
      </p>
      <div className="ff-district-menu-actions">
        {onDrive ? (
          <button
            type="button"
            className="ff-gold"
            data-primary
            onClick={onDrive}
          >
            Drive to Project District <CarFront size={17} aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            className="ff-gold"
            data-primary
            onClick={() => onVisit(-1)}
          >
            Show district on map <Compass size={17} aria-hidden="true" />
          </button>
        )}
      </div>
      <MobileDisclosure label="Browse projects">
        {onDrive && (
          <div className="ff-district-menu-actions ff-district-alternate">
            <button
              type="button"
              className="ff-district-secondary"
              onClick={() => onVisit(-1)}
            >
              Show district on map <Compass size={17} aria-hidden="true" />
            </button>
          </div>
        )}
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
        {onDrive && (
          <p className="ff-district-drive-hint ff-desktop-only">
            Follow the highway to the Illinois turnoff, then take North Meadow
            Road to the gate. Show the district on the map if you prefer an
            immediate visit.
          </p>
        )}
        {onReturnDrive && (
          <button
            type="button"
            className="ff-district-secondary"
            onClick={onReturnDrive}
          >
            Drive back to Chicago
          </button>
        )}
      </MobileDisclosure>
    </>
  );
}

export function DistrictCard({
  index,
  live,
  onBack,
  onMenu,
  onStates,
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
  onStates: () => void;
  onVisit: Visit;
  onDrive?: Drive;
  onReturnDrive?: Drive;
  arrivedAtGate?: boolean;
  backLabel?: string | undefined;
}) {
  const site = district[index];
  const description = site ? (
    <>
      <p>{site.project.description}</p>
      <p className="ff-district-field-note">{site.idea}</p>
    </>
  ) : null;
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
        <button
          type="button"
          className="ff-district-mobile-close"
          aria-label={backLabel}
          onClick={onBack}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <div className="ff-district-card-body">
        {site ? (
          <>
            <div className="ff-district-description ff-desktop-only">
              {description}
            </div>
            <a className="ff-gold" href={site.project.path}>
              View this portfolio project <ArrowDownRight size={16} />
            </a>
          </>
        ) : (
          <>
            <p className="ff-desktop-only">
              {live
                ? "Tap a lettered building on the map, or open the list."
                : "The project list works even without the interactive map."}
            </p>
            <button type="button" className="ff-gold" onClick={onMenu}>
              Choose a project <MapPin size={16} />
            </button>
          </>
        )}
        <button className="ff-text-btn ff-state-choice" type="button" onClick={onStates}>
          <Compass size={16} aria-hidden="true" /> Choose a highway state
        </button>
        {(site || onDrive || onReturnDrive) && (
          <MobileDisclosure
            key={index}
            label={site ? "Project details" : "More district options"}
          >
            {site && (
              <>
                <div className="ff-mobile-only ff-district-description">
                  {description}
                </div>
                <button
                  className="ff-text-btn"
                  type="button"
                  onClick={() => onVisit((index + 1) % district.length)}
                >
                  Next project <ArrowRight size={15} />
                </button>
              </>
            )}
            {!site && onDrive && (
              <button
                className="ff-district-secondary"
                type="button"
                onClick={onDrive}
              >
                Drive to Project District{" "}
                <CarFront size={16} aria-hidden="true" />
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
          </MobileDisclosure>
        )}
        <button
          className="ff-text-btn ff-district-return ff-desktop-only"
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
