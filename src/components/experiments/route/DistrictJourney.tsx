import { ArrowRight, CarFront } from "lucide-react";
import "./district-journey.css";

export function DistrictJourney({
  outbound,
  atGate,
  seconds,
  destination,
  onSkip,
}: {
  outbound: boolean;
  atGate: boolean;
  seconds: number;
  destination?: string | undefined;
  onSkip: () => void;
}) {
  return (
    <aside
      className="ff-district-journey"
      aria-labelledby="ff-district-trip-title"
    >
      <CarFront size={23} aria-hidden="true" />
      <div>
        <p className="ff-micro">
          {atGate ? "DISTRICT ARRIVAL" : "NORTH MEADOW ROAD"}
        </p>
        <h2 id="ff-district-trip-title" tabIndex={-1} role="status">
          {atGate
            ? "Entering North Meadow Gate"
            : outbound
              ? "Driving to Project District"
              : destination
                ? `Leaving Projects for ${destination}`
                : "Driving back to Chicago"}
        </h2>
        {seconds > 0 && (
          <p aria-hidden="true">
            About {seconds}s {destination ? "to the highway" : "remaining"}
          </p>
        )}
      </div>
      <button type="button" className="ff-district-secondary" onClick={onSkip}>
        {outbound ? "Skip to district" : `Skip to ${destination ?? "Chicago"}`}{" "}
        <ArrowRight size={16} aria-hidden="true" />
      </button>
    </aside>
  );
}
