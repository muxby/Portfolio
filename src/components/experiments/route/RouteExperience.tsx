import { useEffect, useRef, useState } from "react";
import type {
  CSSProperties,
  KeyboardEvent,
  PointerEvent,
  ReactNode,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  Hand,
  Map as MapIcon,
  MapPin,
  Menu,
  Minus,
  Plus,
  Volume2,
  VolumeX,
  X,
  KeyRound,
  CarFront,
  Route,
  ZoomIn,
  Headphones,
  Check,
  Building2,
} from "lucide-react";
import { stops, vehicles } from "./stops";
import { KeyArt, RideArt, StopArt } from "./Illustrations";
import type { WorldHandle, Pin } from "./world";
import {
  lastStopIndex,
  lastStopStorageKey,
  roadsideStops,
} from "./atlas-navigation";
import type { PropName } from "./atlas-navigation";
import { guideSteps } from "./artwork";
import type { AtlasIconName, GuideAsset, KeyAsset } from "./artwork";
import { sightLabels } from "./landmark-sights";
import {
  camperCredit,
  vehicleModels,
  vehiclePreviewUrl,
} from "./vehicle-models";
import type { Levels, RoadAudioFrame, RoadMixer } from "./road-audio";
import { AudioPanel, AudioCredits } from "./AudioPanel";
import { MobileDisclosure } from "./MobileDisclosure";
import {
  DistrictCard,
  DistrictMenu,
  DistrictPin,
  DistrictTextNotes,
  DistrictWayfinding,
} from "./ProjectDistrict";
import { DistrictJourney } from "./DistrictJourney";
import type { DistrictDirection, DistrictTravel } from "./district-drive";
import { district } from "./project-district";
import "./route.css";
import "./road-audio.css";
import "./mobile-map-controls.css";
import "./mobile-sheets.css";
type Stage = "cover" | "atlas" | "chapter";
type Panel =
  "help" | "garage" | "stops" | "projects" | "keys" | "about" | "mix" | null;
const keyName = "mk.field-drive.stamps.1",
  hero = "/experiments/route/highway.webp";
const css = (o: Record<string, string | number>) => o as CSSProperties;
function RouteSign({ mini = false }: { mini?: boolean }) {
  return (
    <svg
      className={mini ? "ff-rsign mini" : "ff-rsign"}
      aria-hidden="true"
      viewBox="0 0 64 66"
    >
      <path
        d="M4 10 17 4q15 8 30 0l13 6v20c0 20-17 26-28 32C21 56 4 50 4 30Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
      />
      <text
        x="32"
        y="24"
        textAnchor="middle"
        fill="currentColor"
        fontSize="10"
        fontFamily="Arial,sans-serif"
        fontWeight="900"
        letterSpacing="2"
      >
        FIELD
      </text>
      <path d="M10 29h44" stroke="currentColor" />
      <text
        x="32"
        y="49"
        textAnchor="middle"
        fill="currentColor"
        fontSize="23"
        fontFamily="Georgia,serif"
        fontStyle="italic"
        fontWeight="900"
      >
        08
      </text>
    </svg>
  );
}
function AtlasLoader({ progress }: { progress?: number }) {
  return (
    <div className="ff-loader" role="status">
      <svg aria-hidden="true" viewBox="0 0 220 100">
        <g fill="none" stroke="#a8b0a0" strokeWidth=".6">
          {Array.from({ length: 10 }, (_, i) => (
            <path
              key={i}
              d={
                "M-5 " +
                (9 + i * 11) +
                "Q28 " +
                (-26 + i * 12) +
                " 62 " +
                (19 + i * 8) +
                "T129 " +
                (25 + i * 9) +
                "T220 " +
                i * 11
              }
            />
          ))}
        </g>
        <path
          className="ff-trail"
          d="M17 71q23-14 36-13t27-17q12-17 32-9l20 7 24-22q17-8 41-2"
          fill="none"
          stroke="#b64735"
          strokeWidth="3"
        />
      </svg>
      <span>
        {progress === undefined
          ? "Unfolding the road atlas…"
          : "Preparing the field atlas · " + progress + "%"}
      </span>
    </div>
  );
}
/** These 2D props are optional and only load in the relevant panel or chapter. */
function OwnerProp({
  name,
  alt = "",
  fallback = null,
}: {
  name: PropName | GuideAsset | KeyAsset | AtlasIconName;
  alt?: string;
  fallback?: ReactNode;
}) {
  const [unavailable, setUnavailable] = useState(false);
  return unavailable ? (
    fallback
  ) : (
    <img
      alt={alt}
      className="ff-owner-prop"
      src={`/experiments/route/props/${name}.webp`}
      decoding="async"
      loading="lazy"
      onError={() => setUnavailable(true)}
    />
  );
}

const garageIllustrations = {
  1: {
    url: "/experiments/route/vehicles/trail-suv-garage.webp",
    alt: "Garage illustration of a sage green trail SUV with a roof rack",
  },
  2: {
    url: "/experiments/route/vehicles/desert-convertible-garage.webp",
    alt: "Garage illustration of a burnt orange convertible with a tan interior",
  },
} as const;

function GaragePreviewImage({ index }: { index: number }) {
  const [modelUnavailable, setModelUnavailable] = useState(false);
  const [artUnavailable, setArtUnavailable] = useState(false);
  const artwork =
    index === 1 || index === 2 ? garageIllustrations[index] : null;
  const modelUrl = modelUnavailable
    ? null
    : vehiclePreviewUrl(vehicleModels[index]);
  if (artwork && !artUnavailable) {
    return (
      <figure className="ff-garage-concept ff-garage-illustration">
        <img
          className="ff-vehicle-preview"
          src={artwork.url}
          alt={artwork.alt}
          loading="lazy"
          decoding="async"
          onError={() => setArtUnavailable(true)}
        />
        <figcaption className="ff-garage-art-caption">
          Garage illustration
        </figcaption>
      </figure>
    );
  }
  if (!modelUrl)
    return index === 0 ? (
      <div className="ff-garage-concept">
        <OwnerProp
          name="camper-concept"
          alt="Yellow vintage camper van concept"
          fallback={<RideArt id={0} />}
        />
      </div>
    ) : (
      <RideArt id={index} />
    );
  return (
    <div className="ff-garage-concept">
      <img
        className="ff-vehicle-preview"
        src={modelUrl}
        alt={vehicles[index]! + ", front three-quarter view"}
        loading="lazy"
        decoding="async"
        onError={() => setModelUnavailable(true)}
      />
    </div>
  );
}

function GaragePreview({
  index,
  visible,
  onToggle,
}: {
  index: number;
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="ff-garage-preview">
      <div id="ff-garage-preview-image" hidden={!visible}>
        {visible && <GaragePreviewImage index={index} key={index} />}
      </div>
      <button
        type="button"
        className="ff-garage-preview-toggle ff-desktop-only"
        aria-expanded={visible}
        aria-controls="ff-garage-preview-image"
        onClick={onToggle}
      >
        {visible ? "Hide preview" : "Show preview"}
      </button>
    </div>
  );
}

function CamperCredit({ long = false }: { long?: boolean }) {
  if (vehicleModels[0]?.revision !== camperCredit.revision) return null;
  return (
    <p className="ff-model-credit">
      <a href={camperCredit.source} target="_blank" rel="noreferrer">
        {long ? camperCredit.title : "Camper model"}
      </a>{" "}
      by{" "}
      <a href={camperCredit.authorUrl} target="_blank" rel="noreferrer">
        {camperCredit.author}
      </a>
      {" · "}
      <a href={camperCredit.licenseUrl} target="_blank" rel="noreferrer">
        {camperCredit.license}
      </a>
      {long &&
        ". Adapted with simplified geometry, resized and reoriented, with cream-and-ochre colors and tinted glazing."}
    </p>
  );
}

function AtlasIcon({
  name,
  fallback,
}: {
  name: AtlasIconName;
  fallback: ReactNode;
}) {
  return (
    <span className="ff-atlas-icon" aria-hidden="true">
      <OwnerProp name={name} fallback={fallback} />
    </span>
  );
}
function SuppliedKeychain({
  i,
  small = false,
}: {
  i: number;
  small?: boolean;
}) {
  const stop = stops[i]!;
  return (
    <span
      className={
        small
          ? "ff-key ff-key-illustration small"
          : "ff-key ff-key-illustration"
      }
      aria-hidden="true"
    >
      <OwnerProp
        name={`key-${stop.key}`}
        fallback={<KeyArt i={i} small={small} />}
      />
    </span>
  );
}
function RoadGuide({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  return (
    <>
      <div className="ff-guide-head">
        <p className="ff-micro">ROAD ATLAS / QUICK GUIDE</p>
        <h2 id="ff-dialog-title">How to explore</h2>
        <p className="ff-mobile-hint">Drag the map or tap a stop.</p>
      </div>
      <div className="ff-guide-actions">
        <MobileDisclosure label="Quick guide" className="ff-guide-more">
          <ol className="ff-guide-steps" aria-label="Map guide steps">
            {guideSteps.map((item, i) => (
              <li key={item.prop}>
                <button
                  aria-current={i === step ? "step" : undefined}
                  aria-controls="ff-guide-detail"
                  onClick={() => setStep(i)}
                >
                  <span className="ff-guide-image">
                    <OwnerProp
                      name={item.prop}
                      fallback={
                        i === 0 ? (
                          <Hand size={25} />
                        ) : i === 1 ? (
                          <MapPin size={25} />
                        ) : (
                          <KeyRound size={25} />
                        )
                      }
                    />
                  </span>
                  <span>{item.title}</span>
                </button>
              </li>
            ))}
          </ol>
          <p
            id="ff-guide-detail"
            className="ff-guide-detail"
            aria-live="polite"
          >
            {guideSteps[step]!.note}
          </p>
        </MobileDisclosure>
        <button data-primary className="ff-gold" onClick={onDone}>
          Let’s drive <ArrowRight size={17} />
        </button>
      </div>
    </>
  );
}

export default function RouteExperience() {
  const [stage, setStage] = useState<Stage>("cover"),
    [panel, setPanel] = useState<Panel>(null),
    [sel, setSel] = useState(-1),
    [districtView, setDistrictView] = useState(-2),
    [districtTravel, setDistrictTravel] = useState<DistrictTravel>("highway"),
    [ride, setRide] = useState(0),
    [garage, setGarage] = useState(0),
    [garagePreview, setGaragePreview] = useState(true),
    [sound, setSound] = useState(false),
    [marks, setMarks] = useState<string[]>([]),
    [engine, setEngine] = useState("loading"),
    [hydrated, setHydrated] = useState(false),
    [openPage, setOpenPage] = useState(0),
    [atlasView, setAtlasView] = useState<"states" | "detours">("states"),
    [savedStop, setSavedStop] = useState(-1),
    [inspecting, setInspecting] = useState(false),
    [sight, setSight] = useState(0),
    [seconds, setSeconds] = useState(0);
  const previousDistrictTravel = useRef<DistrictTravel>("highway");
  const districtOrigin = useRef<{
    stop: number;
    stage: "atlas" | "chapter";
    sight: number;
    inspecting: boolean;
    openPage: number;
  } | null>(null);
  const mapEl = useRef<HTMLCanvasElement>(null),
    world = useRef<WorldHandle | null>(null),
    pinEls = useRef<(HTMLButtonElement | null)[]>([]),
    districtPinEls = useRef<(HTMLButtonElement | null)[]>([]),
    currentDistrict = useRef(-2),
    mapWrap = useRef<HTMLDivElement>(null),
    panelBox = useRef<HTMLDivElement>(null),
    lastBtn = useRef<HTMLElement | null>(null),
    storyRef = useRef<HTMLElement>(null),
    detourRef = useRef<HTMLButtonElement>(null),
    jumpToDetour = useRef(false),
    soundCtx = useRef<AudioContext | null>(null),
    drag = useRef(new Map<number, { x: number; y: number }>()),
    lastSel = useRef(-1),
    lastRide = useRef(0),
    lastTravel = useRef<"jump" | "drive" | "view">("jump"),
    suppressMapClick = useRef(false);
  const lastArticle = useRef(-1);
  const mixer = useRef<RoadMixer | null>(null),
    levelsRef = useRef<Levels>({ master: 0.78, music: 0.59, effects: 0.8 });
  const lastAudioFrame = useRef<RoadAudioFrame>({
    pan: 0,
    speed: 0,
    proximity: 0.5,
    stop: 0,
    vehicle: 0,
  });
  const audibleMap = useRef(false);
  const [levels, setLevels] = useState<Levels>(levelsRef.current);
  useEffect(() => {
    audibleMap.current = stage === "atlas" && !panel;
    const f = lastAudioFrame.current;
    mixer.current?.frame(audibleMap.current ? f : { ...f, speed: 0 });
  }, [stage, panel]);
  function motionSound(f: RoadAudioFrame) {
    lastAudioFrame.current = f;
    mixer.current?.frame(audibleMap.current ? f : { ...f, speed: 0 });
  }
  function setLevel(name: keyof Levels, value: number) {
    const next = { ...levelsRef.current, [name]: value };
    levelsRef.current = next;
    setLevels(next);
    mixer.current?.levels(next);
  }
  const [film, setFilm] = useState(false);
  useEffect(() => {
    const q = matchMedia("(prefers-reduced-motion: reduce)");
    const conn = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    const sync = () =>
      setFilm(
        !q.matches &&
          !conn?.saveData &&
          !["slow-2g", "2g"].includes(conn?.effectiveType || ""),
      );
    sync();
    q.addEventListener("change", sync);
    return () => q.removeEventListener("change", sync);
  }, []);
  const [cold, setCold] = useState(false),
    [coverPercent, setCoverPercent] = useState(0);
  const posterEl = useRef<HTMLImageElement>(null);
  useEffect(() => {
    let cancel = false,
      pieces = 0;
    const timer = setTimeout(() => {
      if (!cancel && pieces < 2) setCold(true);
    }, 160);
    const settle = () => {
      if (cancel) return;
      pieces++;
      setCoverPercent(pieces * 50);
      if (pieces === 2) {
        clearTimeout(timer);
        setCold(false);
      }
    };
    const image = posterEl.current;
    if (image) {
      void image.decode().then(settle, settle);
    } else settle();
    void document.fonts
      .load("700 60px FieldTitle", "FIELDDRIVE")
      .then(settle, settle);
    return () => {
      cancel = true;
      clearTimeout(timer);
    };
  }, []);
  const entry = useRef<HTMLButtonElement>(null),
    notesMenu = useRef<HTMLButtonElement>(null);
  function closeAudio() {
    mixer.current?.dispose();
    mixer.current = null;
    const previous = soundCtx.current;
    soundCtx.current = null;
    if (previous && previous.state !== "closed")
      void previous.close().catch(() => {});
  }
  function soundOn(on: boolean) {
    if (!on) {
      closeAudio();
      setSound(false);
      return;
    }
    if (soundCtx.current) return;
    try {
      // Resume directly inside the gesture, before the lazy audio chunk or sample fetch.
      const c = new AudioContext({ latencyHint: "interactive" });
      soundCtx.current = c;
      setSound(true);
      void Promise.all([c.resume(), import("./road-audio")])
        .then(([, lib]) => {
          if (soundCtx.current !== c) return;
          mixer.current = lib.createRoadMixer(c, levelsRef.current);
          motionSound(lastAudioFrame.current);
          if (document.hidden) void c.suspend().catch(() => {});
        })
        .catch(() => {
          if (soundCtx.current === c) {
            closeAudio();
            setSound(false);
          }
        });
    } catch {
      closeAudio();
      setSound(false);
    }
  }
  useEffect(() => {
    setHydrated(true);
    try {
      const m = JSON.parse(localStorage.getItem(keyName) || "[]");
      if (Array.isArray(m))
        setMarks(
          Array.from(
            new Set(m.filter((k: unknown) => stops.some((s) => s.key === k))),
          ),
        );
    } catch {}
    try {
      setSavedStop(lastStopIndex(localStorage.getItem(lastStopStorageKey)));
    } catch {
      // The atlas still works when browsing storage is unavailable.
    }
    return () => {
      closeAudio();
    };
  }, []);
  useEffect(() => {
    const visibility = () => {
      const a = soundCtx.current;
      if (!a) return;
      if (document.hidden) void a.suspend().catch(() => {});
      else void a.resume().catch(() => {});
    };
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, []);
  const entered = stage !== "cover";
  useEffect(() => {
    if (!entered || !mapEl.current) return;
    const ctrl = new AbortController();
    let inst: WorldHandle | null = null;
    setEngine("loading");
    const timeout = window.setTimeout(() => {
      ctrl.abort();
      if (world.current === inst) world.current = null;
      setEngine("list");
    }, 25_000);
    const reveal = (mode: string) => {
      if (ctrl.signal.aborted) return;
      window.clearTimeout(timeout);
      setEngine(mode);
    };
    const pl = (p: Pin[]) =>
      p.forEach((pt, i) => {
        const e = pinEls.current[i]!;
        if (!e) return;
        e.style.transform =
          "translate(" + pt.x.toFixed(2) + "px," + pt.y.toFixed(2) + "px)";
        e.style.visibility = pt.hidden ? "hidden" : "visible";
        e.toggleAttribute("data-label-left", !!pt.labelLeft);
      });
    const districtPins = (pins: Pin[]) =>
      pins.forEach((pin, i) => {
        const element = districtPinEls.current[i];
        if (!element) return;
        element.style.transform = `translate(${pin.x}px,${pin.y}px)`;
        element.style.visibility = pin.hidden ? "hidden" : "visible";
      });
    import("./world")
      .then((w) => {
        if (!ctrl.signal.aborted && mapEl.current)
          return w.createWorld(
            mapEl.current,
            pl,
            matchMedia("(prefers-reduced-motion: reduce)").matches,
            reveal,
            ctrl.signal,
            setSeconds,
            motionSound,
            districtPins,
            setDistrictTravel,
          );
        return undefined;
      })
      .then((h) => {
        if (h && !ctrl.signal.aborted) {
          inst = h;
          world.current = h;
          h.vehicle(lastRide.current);
          if (currentDistrict.current >= -1)
            h.district(currentDistrict.current);
          else if (lastSel.current >= 0)
            h.select(lastSel.current, lastTravel.current);
        }
      })
      .catch((e) => {
        if (!ctrl.signal.aborted) {
          console.warn("Field Drive: map data unavailable", String(e));
          reveal("list");
        }
      });
    return () => {
      window.clearTimeout(timeout);
      ctrl.abort();
      if (world.current === inst) world.current = null;
    };
  }, [entered]);
  useEffect(() => {
    if (stage !== "atlas" || panel || engine === "loading") return;
    if (document.activeElement === document.body)
      mapWrap.current?.focus({ preventScroll: true });
  }, [engine, panel, stage]);
  useEffect(() => {
    const surface = mapWrap.current;
    if (!surface || stage !== "atlas" || (panel && panel !== "help")) return;
    const clear = () => drag.current.clear();
    const wheel = (e: WheelEvent) => {
      if (!(e.target instanceof Element)) return;
      e.preventDefault();
      if (panel === "help") setPanel(null);
      const rect = surface.getBoundingClientRect();
      const unit =
        e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? surface.clientHeight : 1;
      const delta = Math.max(-165, Math.min(165, e.deltaY * unit));
      world.current?.zoom(
        Math.exp(-delta * (e.ctrlKey ? 0.009 : 0.0025)),
        e.clientX - rect.x,
        e.clientY - rect.y,
      );
    };
    surface.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", clear);
    return () => {
      surface.removeEventListener("wheel", wheel);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", clear);
    };
  }, [stage, panel]);
  useEffect(() => {
    if (stage !== "atlas" || (panel && panel !== "help")) drag.current.clear();
  }, [stage, panel]);
  useEffect(() => {
    if (panel) {
      const dialog = panelBox.current;
      const primary = dialog?.querySelector<HTMLElement>("[data-primary]");
      const first = dialog?.querySelector<HTMLElement>("button");
      (primary?.getClientRects().length ? primary : first)?.focus({
        preventScroll: true,
      });
    }
  }, [panel]);
  useEffect(() => {
    if (stage !== "chapter") {
      lastArticle.current = -1;
      return;
    }
    if (panel || (!jumpToDetour.current && lastArticle.current === sel)) return;
    lastArticle.current = sel;
    const article = storyRef.current;
    if (!article) return;
    if (jumpToDetour.current) {
      jumpToDetour.current = false;
      const target = detourRef.current;
      if (target) {
        article.scrollTo({
          top:
            target.getBoundingClientRect().top -
            article.getBoundingClientRect().top +
            article.scrollTop -
            84,
          behavior: "instant",
        });
        target.focus({ preventScroll: true });
        return;
      }
    }
    article.focus({ preventScroll: true });
    article.scrollTo({ top: 0, behavior: "instant" });
  }, [stage, sel, panel]);
  function closePanel() {
    setPanel(null);
    requestAnimationFrame(() =>
      lastBtn.current?.isConnected
        ? lastBtn.current.focus({ preventScroll: true })
        : mapWrap.current?.focus({ preventScroll: true }),
    );
  }
  function open(p: Panel) {
    const focused = document.activeElement as HTMLElement | null;
    if (focused && !panelBox.current?.contains(focused))
      lastBtn.current = focused;
    setGarage(ride);
    if (p === "garage") setGaragePreview(true);
    if (p === "stops" || p === "keys" || p === "projects")
      mixer.current?.cue("paper");
    setPanel(p);
  }
  function start(a: boolean) {
    if (a) soundOn(true);
    setStage("atlas");
    setPanel(null);
  }
  function select(
    n: number,
    view: "atlas" | "chapter" | "detour" = "atlas",
    drive = true,
  ) {
    const idx = (n + stops.length) % stops.length;
    const stop = stops[idx];
    if (!stop) return;
    districtOrigin.current = null;
    if (view !== "atlas") mixer.current?.cue("paper");
    lastSel.current = idx;
    currentDistrict.current = -2;
    setDistrictView(-2);
    lastTravel.current = drive && view === "atlas" ? "drive" : "jump";
    setSight(0);
    setInspecting(false);
    setSel(idx);
    setSavedStop(idx);
    try {
      // Store only the validated key, never an external URL or arbitrary route state.
      localStorage.setItem(lastStopStorageKey, stop.key);
    } catch {}
    world.current?.select(idx, lastTravel.current);
    setPanel(null);
    jumpToDetour.current = view === "detour";
    setOpenPage(view === "detour" ? 1 : 0);
    setStage(view === "atlas" ? "atlas" : "chapter");
    if (view === "atlas")
      requestAnimationFrame(() =>
        mapWrap.current?.focus({ preventScroll: true }),
      );
  }
  function inspectLandmark() {
    if (sel < 0 || !world.current) return;
    if (inspecting) world.current.select(sel, "view");
    else {
      if (seconds > 0) world.current.select(sel, "jump");
      world.current.inspect(sel, sight);
    }
    setInspecting(!inspecting);
    if (
      matchMedia(
        "(max-width: 720px), (max-height: 540px) and (pointer: coarse)",
      ).matches
    )
      requestAnimationFrame(() =>
        document
          .getElementById("ff-stop-card-title")
          ?.focus({ preventScroll: true }),
      );
  }
  function chooseSight(n: number, open = false) {
    if (sel < 0) return;
    const count = sightLabels[sel]?.length || 1;
    const i = (n + count) % count;
    setSight(i);
    if (open || inspecting) {
      if (seconds > 0) world.current?.select(sel, "jump");
      world.current?.inspect(sel, i);
      setInspecting(true);
      if (open)
        requestAnimationFrame(() =>
          mapWrap.current?.focus({ preventScroll: true }),
        );
    }
  }
  useEffect(() => {
    const from = previousDistrictTravel.current;
    previousDistrictTravel.current = districtTravel;
    if (panel || stage !== "atlas") return;
    if (
      (from === "approaching" || from === "entering") &&
      districtTravel === "district"
    )
      document
        .getElementById("ff-district-card-title")
        ?.focus({ preventScroll: true });
    else if (from === "departing" && districtTravel === "highway")
      mapWrap.current?.focus({ preventScroll: true });
  }, [districtTravel, panel, stage]);
  const districtDriving =
    districtTravel === "approaching" ||
    districtTravel === "entering" ||
    districtTravel === "departing";
  const districtCanDrive =
    (engine === "3d" || engine === "2d") && !districtDriving;
  function driveDistrict(direction: DistrictDirection) {
    if (!world.current || districtDriving) return;
    districtOrigin.current = null;
    currentDistrict.current = direction === "out" ? -1 : -2;
    lastSel.current = -1;
    setDistrictView(currentDistrict.current);
    setInspecting(false);
    setSel(-1);
    setPanel(null);
    setStage("atlas");
    world.current.driveDistrict(direction);
    requestAnimationFrame(() =>
      (
        document.getElementById("ff-district-trip-title") ??
        document.getElementById("ff-district-card-title") ??
        mapWrap.current
      )?.focus({ preventScroll: true }),
    );
  }
  function visitDistrict(n: number) {
    if (n < -1 || n >= district.length) return;
    if (sel >= 0 && stage !== "cover" && !districtDriving)
      districtOrigin.current = {
        stop: sel,
        stage,
        sight,
        inspecting,
        openPage,
      };
    currentDistrict.current = n;
    lastSel.current = -1;
    setDistrictView(n);
    setInspecting(false);
    setSel(-1);
    setSeconds(0);
    setPanel(null);
    setStage("atlas");
    world.current?.district(n);
    requestAnimationFrame(() =>
      document
        .getElementById("ff-district-card-title")
        ?.focus({ preventScroll: true }),
    );
  }
  function backFromDistrict() {
    const origin = districtOrigin.current;
    if (world.current && (districtTravel === "district" || districtTravel === "spur")) {
      // The vehicle is physically north of the highway, not just viewing
      // an exhibit by camera. Leave on the connector instead of resetting.
      if (origin) select(origin.stop);
      else driveDistrict("back");
      return;
    }
    if (!origin) {
      overview();
      return;
    }
    districtOrigin.current = null;
    currentDistrict.current = -2;
    lastSel.current = origin.stop;
    lastTravel.current = "view";
    setDistrictView(-2);
    setSel(origin.stop);
    setSight(origin.sight);
    setInspecting(origin.inspecting);
    setPanel(null);
    setSeconds(0);
    setOpenPage(origin.openPage);
    setStage(origin.stage);
    world.current?.select(origin.stop, "view");
    if (origin.inspecting) world.current?.inspect(origin.stop, origin.sight);
    if (origin.stage === "atlas")
      requestAnimationFrame(() =>
        mapWrap.current?.focus({ preventScroll: true }),
      );
  }
  function overview() {
    districtOrigin.current = null;
    currentDistrict.current = -2;
    setDistrictView(-2);
    setInspecting(false);
    setSight(0);
    setSeconds(0);
    setSel(-1);
    lastSel.current = -1;
    world.current?.reset();
    setStage("atlas");
    setPanel(null);
    requestAnimationFrame(() =>
      mapWrap.current?.focus({ preventScroll: true }),
    );
  }
  function collect(n: number) {
    const s = stops[n]!;
    if (marks.includes(s.key)) return;
    mixer.current?.cue("key");
    const m = [...marks, s.key];
    setMarks(m);
    try {
      localStorage.setItem(keyName, JSON.stringify(m));
    } catch {}
  }
  function fromArticle() {
    setStage("atlas");
    setPanel(null);
    requestAnimationFrame(() =>
      mapWrap.current?.focus({ preventScroll: true }),
    );
  }
  useEffect(() => {
    const k = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        if (panel) {
          closePanel();
        } else if (stage === "chapter") {
          fromArticle();
        } else if (stage === "atlas" && districtView >= -1) {
          backFromDistrict();
        } else if (stage === "atlas" && sel >= 0) {
          if (inspecting) inspectLandmark();
          else overview();
        }
      }
    };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [panel, stage, sel, inspecting, districtView]);
  function modalKeys(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "Tab") return;
    const all = Array.from(
      e.currentTarget.querySelectorAll<HTMLElement>(
        "a[href],button:not([disabled]),input:not([disabled]),summary",
      ),
    ).filter((x) => x.offsetParent !== null);
    if (!all.length) return;
    const a = all[0]!,
      z = all[all.length - 1]!;
    if (e.shiftKey && document.activeElement === a) {
      e.preventDefault();
      z.focus();
    } else if (!e.shiftKey && document.activeElement === z) {
      e.preventDefault();
      a.focus();
    }
  }
  function mapKey(e: KeyboardEvent<HTMLDivElement>) {
    if (panel || e.target !== e.currentTarget) return;
    if (e.key.toLowerCase() === "p" && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      open("projects");
      return;
    }
    const vector: { [k: string]: [number, number] } = {
      ArrowLeft: [75, 0],
      ArrowRight: [-75, 0],
      ArrowUp: [0, 65],
      ArrowDown: [0, -65],
    };
    const v = vector[e.key]!;
    if (v) {
      e.preventDefault();
      world.current?.pan(...v);
    } else if (["+", "=", "-", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      if (e.key === "Home") overview();
      else if (e.key === "End") select(7, "atlas", false);
      else world.current?.zoom(e.key === "-" ? 0.8 : 1.25);
    }
  }
  function pointer(e: PointerEvent<HTMLDivElement>, phase: 0 | 1 | 2) {
    const held = drag.current;
    if (phase === 2) {
      held.delete(e.pointerId);
      return;
    }
    if ((panel && panel !== "help") || stage !== "atlas") return;
    if (phase === 0) {
      if (e.button !== 0 || held.size >= 2) return;
      if (!held.size) suppressMapClick.current = false;
      if (panel === "help") setPanel(null);
      held.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const control = (e.target as HTMLElement).closest("button,a");
      if (held.size === 2) {
        suppressMapClick.current = true;
        for (const id of held.keys()) {
          try {
            e.currentTarget.setPointerCapture(id);
          } catch {
            /* OS may have released a pointer between events. */
          }
        }
      } else if (!control) e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    const now = { x: e.clientX, y: e.clientY },
      prev = held.get(e.pointerId);
    if (!prev) return;
    held.set(e.pointerId, now);
    const peer = Array.from(held.entries()).find(
      ([id]) => id !== e.pointerId,
    )?.[1];
    const dx = now.x - prev.x,
      dy = now.y - prev.y,
      worldNow = world.current;
    if (!peer) {
      if (!(e.target as HTMLElement).closest("button,a")) {
        if (Math.abs(dx) + Math.abs(dy) > 3) suppressMapClick.current = true;
        worldNow?.pan(dx, dy);
      }
      return;
    }
    const before = Math.hypot(prev.x - peer.x, prev.y - peer.y),
      after = Math.hypot(now.x - peer.x, now.y - peer.y);
    const box = e.currentTarget.getBoundingClientRect();
    worldNow?.pan(dx / 2, dy / 2, true);
    if (before > 5 && after > 5)
      worldNow?.zoom(
        after / before,
        (now.x + peer.x) / 2 - box.x,
        (now.y + peer.y) / 2 - box.y,
      );
  }
  const s = sel >= 0 ? stops[sel]! : null;
  const remembered = savedStop >= 0 ? stops[savedStop] : undefined;
  const sights = sel >= 0 ? sightLabels[sel] : undefined;
  const detour =
    sel >= 0
      ? (roadsideStops[sel] as
          { name: string; prop?: PropName; alt?: string } | undefined)
      : undefined;
  return (
    <main className={"field-film mode-" + stage}>
      <a
        href="/experiments"
        className="ff-back"
        aria-label="Back to Experiments"
      >
        <ArrowLeft size={17} />
        <span>Experiments</span>
      </a>
      {stage === "cover" ? (
        <section className="ff-cover" aria-labelledby="ff-title">
          <img
            ref={posterEl}
            className="ff-highway"
            src={hero}
            fetchPriority="high"
            alt="A straight highway running toward red mesas beneath a blue desert sky."
          />
          {film && (
            <video
              className="ff-cover-film"
              aria-hidden="true"
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              poster={hero}
              onError={() => setFilm(false)}
              src="/experiments/route/opening.mp4"
            />
          )}
          <div className="ff-grade" />
          <svg
            className="ff-hero-line"
            viewBox="0 0 1440 900"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M-20 522C15 538 28 508 43 486S72 457 98 471S152 469 175 468S192 435 217 446S244 454 258 447S277 446 290 452S306 448 319 451S347 463 364 448S375 434 389 437S410 421 431 428S453 443 473 430S493 398 514 407S531 426 551 419S580 408 594 413S609 424 627 416S657 398 674 410S704 426 725 415S750 423 771 416S800 431 827 420S854 400 875 409S906 407 919 395S945 394 966 378S999 379 1018 359S1049 340 1080 324S1148 318 1162 281S1180 215 1198 197S1240 175 1261 183S1305 190 1325 181S1346 153 1370 151S1392 129 1438 134"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <div className="ff-cover-main">
            <p className="ff-presents">
              Mubeen Khalid <i>×</i> <b>Experiments</b>
            </p>
            <div className="ff-title-lock">
              <span className="ff-title-side">ILL.</span>
              <h1 id="ff-title" aria-label="Field Drive">
                <span>Field</span>
                <span>Drive</span>
              </h1>
              <span className="ff-title-side">CAL.</span>
            </div>
            <p className="ff-sub">
              <b>8</b> <em>States</em> <b>8</b> <em>Projects</em>
            </p>
            <p className="ff-kicker">
              A portfolio journey
              <br />
              along the American
              <br />
              mother road
            </p>
          </div>
          <div className="ff-entry-actions">
            <button
              className="ff-gold"
              ref={entry}
              disabled={!hydrated}
              onClick={() => start(true)}
            >
              Start your journey
            </button>
            <button
              className="ff-entry-quiet"
              disabled={!hydrated}
              onClick={() => start(false)}
            >
              Enter without audio
            </button>
            {remembered && (
              <button
                className="ff-resume"
                onClick={() => select(savedStop, "atlas", false)}
              >
                <MapPin size={15} />
                <span>
                  Resume last stop: <b>{remembered.region}</b>
                </span>
              </button>
            )}
          </div>
          <div className="ff-cover-bottom">
            EIGHT STOPS. ONE OPEN ROAD.
            <br />A FIELD GUIDE TO WORK
            <br />
            BY MUBEEN KHALID.
          </div>
          {cold && <AtlasLoader progress={coverPercent} />}
          <noscript>
            <div className="ff-nojs">
              <strong>Field Drive: the roadbook</strong>
              <p>
                The interactive map needs JavaScript. All eight project notes
                are available below.
              </p>
              <a href="#ff-text-road">Read the field notes ↓</a>
            </div>
          </noscript>
        </section>
      ) : (
        <>
          <section
            aria-label="Interactive westbound map"
            data-atlas-loading={engine === "loading" || undefined}
            className={
              "ff-map " +
              (stage === "chapter" ? "ff-map-asleep" : "") +
              (panel === "help" ? " ff-first-map" : "")
            }
            aria-hidden={stage === "chapter" || !!(panel && panel !== "help")}
            inert={stage === "chapter" || !!(panel && panel !== "help")}
          >
            <div
              ref={mapWrap}
              className="ff-map-surface"
              data-highway-labels={districtView >= -1 || undefined}
              role="region"
              aria-label="Interactive map. Use arrow keys to pan, plus and minus to zoom, or P for Projects."
              tabIndex={engine === "loading" ? -1 : 0}
              onKeyDown={mapKey}
              onPointerDown={(e) => pointer(e, 0)}
              onPointerMove={(e) => pointer(e, 1)}
              onPointerUp={(e) => pointer(e, 2)}
              onPointerCancel={(e) => pointer(e, 2)}
              onLostPointerCapture={(e) => {
                if (!e.currentTarget.hasPointerCapture(e.pointerId))
                  pointer(e, 2);
              }}
              onPointerLeave={(e) => {
                if (!e.currentTarget.hasPointerCapture(e.pointerId))
                  pointer(e, 2);
              }}
              onClickCapture={(e) => {
                if (suppressMapClick.current && e.detail > 0) {
                  e.preventDefault();
                  e.stopPropagation();
                  suppressMapClick.current = false;
                }
              }}
            >
              <div className="ff-ocean" />{" "}
              <canvas
                ref={mapEl}
                data-engine={engine}
                className="ff-canvas"
                aria-hidden="true"
              />
              {engine === "loading" && <AtlasLoader />}
              {engine === "list" && (
                <div className="ff-map-failure">
                  <h2>Travel by roadbook</h2>
                  <p>
                    The illustrated map couldn’t load. Every stop is still
                    available.
                  </p>
                  <button className="ff-gold" onClick={() => open("stops")}>
                    Browse all stops
                  </button>
                  <button
                    className="ff-text-btn"
                    onClick={() => open("projects")}
                  >
                    Browse Projects
                  </button>
                </div>
              )}
              {stops.map((st, i) => (
                <button
                  key={st.key}
                  ref={(e) => {
                    pinEls.current[i] = e;
                  }}
                  className={"ff-pin " + (sel === i ? "ff-pin-active" : "")}
                  aria-label={"Visit " + st.region + ": " + st.project}
                  title={st.region}

                  onClick={() => select(i)}
                >
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  <b>{districtView >= -1 ? st.region : st.short}</b>
                </button>
              ))}
              {sights &&
                engine === "3d" &&
                sights.map((name, i) => (
                  <button
                    key={name}
                    ref={(e) => {
                      pinEls.current[stops.length + i] = e;
                    }}
                    type="button"
                    className={
                      "ff-pin ff-pin-sight " +
                      (i === sight ? "ff-sight-current" : "")
                    }
                    aria-current={i === sight ? "location" : undefined}
                    aria-label={"Inspect " + name}
                    title={name}
                    onClick={() => chooseSight(i, true)}
                  >
                    <span>{String(i + 1)}</span>
                    <b>{String(i + 1)}</b>
                  </button>
                ))}
              {Array.from({ length: district.length + 1 }, (_, i) => (
                <DistrictPin
                  key={i}
                  i={i - 1}
                  active={districtView === i - 1}
                  showName={districtView === -1}
                  pinRef={(node) => {
                    districtPinEls.current[i] = node;
                  }}
                  onVisit={visitDistrict}
                />
              ))}
              <button
                ref={(node) => {
                  districtPinEls.current[district.length + 1] = node;
                }}
                type="button"
                className="ff-district-pin ff-district-junction"
                aria-label="District turnoff: drive to Project District"
                onClick={() => driveDistrict("out")}
              >
                <DistrictWayfinding direction="left" />
              </button>
              <button
                ref={(node) => {
                  districtPinEls.current[district.length + 2] = node;
                }}
                type="button"
                className="ff-district-pin ff-district-junction ff-district-gate-pin"
                aria-label="North Meadow Gate: visit Project District"
                onClick={() => visitDistrict(-1)}
              >
                <DistrictWayfinding direction="up" label="North Meadow Gate" />
              </button>
            </div>
            <div className="ff-map-bar">
              <button
                className="ff-map-brand"
                onClick={() => open("about")}
                aria-label="Field Drive atlas notes"
              >
                <span>
                  8 <em>States</em>
                  <br /> 8 <em>Projects</em>
                </span>
              </button>
              <button
                onClick={() => open("stops")}
                ref={notesMenu}
                aria-label="Open road atlas menu"
              >
                <AtlasIcon name="icon-state" fallback={<MapIcon />} />
                <span>States</span>
              </button>
              <button
                className="ff-projects-tab"
                onClick={() => open("projects")}
                aria-keyshortcuts="P"
                aria-label="Open Project District"
                aria-pressed={districtView >= -1}
              >
                <Building2 />
                <span>Projects</span>
              </button>
              <button
                className="ff-current"
                onClick={overview}
                aria-label="Full map overview"
                aria-keyshortcuts="Home"
              >
                <Compass />
                <span>Full map</span>
              </button>
              <button
                className="ff-keys-tab"
                aria-label={
                  "Open keychains, " + marks.length + " of 8 collected"
                }
                onClick={() => open("keys")}
              >
                <AtlasIcon name="icon-collectible" fallback={<KeyRound />} />
                <span>{marks.length} / 8</span>
              </button>
            </div>
            <div className="ff-top-right">
              <button
                className="ff-round"
                aria-label={sound ? "Mute sound" : "Enable sound"}
                aria-pressed={sound}
                onClick={() => soundOn(!sound)}
              >
                {sound ? <Volume2 /> : <VolumeX />}
              </button>
            </div>
            <div
              className="ff-compass"
              role="img"
              aria-label="Map compass, north"
            >
              <Compass size={27} />
              <b>N</b>
            </div>
            <div className="ff-zoom">
              <button
                aria-label="Zoom in"
                onClick={() => world.current?.zoom(1.28)}
              >
                <AtlasIcon name="icon-zoom-in" fallback={<Plus />} />
              </button>
              <button
                aria-label="Zoom out"
                onClick={() => world.current?.zoom(0.78)}
              >
                <AtlasIcon name="icon-zoom-out" fallback={<Minus />} />
              </button>
              <button aria-label="Reset map overview" onClick={overview}>
                <AtlasIcon name="icon-center" fallback={<MapIcon />} />
              </button>
            </div>
            <div className="ff-bottom-left">
              <button className="ff-car-control" onClick={() => open("garage")}>
                <RideArt id={ride} />
                <span>Swap vehicle</span>
              </button>
              <button className="ff-about" onClick={() => open("about")}>
                Atlas notes
              </button>
            </div>
            {districtDriving ? (
              <DistrictJourney
                outbound={districtTravel !== "departing"}
                atGate={districtTravel === "entering"}
                destination={s?.region}
                seconds={seconds}
                onSkip={() => world.current?.skipDistrictDrive()}
              />
            ) : districtView >= -1 ? (
              <DistrictCard
                index={districtView}
                live={engine === "3d" || engine === "2d"}
                arrivedAtGate={districtTravel === "district"}
                backLabel={
                  districtOrigin.current
                    ? `Back to ${stops[districtOrigin.current.stop]!.region}`
                    : undefined
                }
                onVisit={visitDistrict}
                onBack={backFromDistrict}
                onMenu={() => open("projects")}
                onStates={() => {
                  setAtlasView("states");
                  open("stops");
                }}
                {...(districtCanDrive && districtTravel === "highway"
                  ? { onDrive: () => driveDistrict("out") }
                  : {})}
                {...(districtCanDrive &&
                (districtTravel === "district" || districtTravel === "spur")
                  ? { onReturnDrive: () => driveDistrict("back") }
                  : {})}
              />
            ) : s ? (
              <div className="ff-poi" data-inspecting={inspecting}>
                <button
                  className="ff-poi-close"
                  aria-label="Return to overview"
                  onClick={overview}
                >
                  <X size={16} />
                </button>
                <small>
                  STOP 0{sel + 1} / 08 · {s.city}
                </small>
                <h2 id="ff-stop-card-title" tabIndex={-1}>
                  {s.region}
                </h2>
                <p className="ff-stop-project">{s.project}</p>
                <button
                  className="ff-gold"
                  onClick={() => select(sel, "chapter")}
                >
                  Explore the stop <ArrowRight size={17} />
                </button>
                <span className="sr-only" role="status" aria-live="polite">
                  {seconds > 0
                    ? `Driving to ${s.city}`
                    : `Viewing the stop at ${s.city}`}
                </span>
                {seconds > 0 && (
                  <div className="ff-driving">
                    <p aria-hidden="true">
                      Driving to {s.city} · ~{seconds}s
                    </p>
                    <button onClick={() => world.current?.select(sel, "jump")}>
                      Jump to stop
                    </button>
                  </div>
                )}
                {inspecting && (
                  <button
                    className="ff-mobile-return"
                    onClick={inspectLandmark}
                  >
                    <ArrowLeft size={15} aria-hidden="true" /> Back to stop view
                  </button>
                )}
                <MobileDisclosure
                  key={sel + ":" + inspecting}
                  label="Landmarks & options"
                >
                  <div
                    className="ff-projects-exit"
                    aria-label="Project District options"
                  >
                    <button
                      type="button"
                      className="ff-district-secondary"
                      onClick={() => visitDistrict(-1)}
                    >
                      <Building2 size={15} aria-hidden="true" /> Go to Projects
                    </button>
                    {districtCanDrive && (
                      <button
                        type="button"
                        className="ff-district-secondary"
                        onClick={() => driveDistrict("out")}
                      >
                        Drive to Projects{" "}
                        <ArrowRight size={15} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  {engine === "3d" && sights && (
                    <div
                      className="ff-sight-group"
                      role="group"
                      aria-label="Local landmarks"
                    >
                      <div className="ff-sight-switch">
                        <button
                          aria-label="Previous landmark"
                          onClick={() => chooseSight(sight - 1)}
                        >
                          <ChevronLeft size={15} />
                        </button>
                        <p aria-live="polite">
                          <b>{sights[sight]}</b>
                          <small>
                            Landmark {sight + 1} of {sights.length}
                          </small>
                        </p>
                        <button
                          aria-label="Next landmark"
                          onClick={() => chooseSight(sight + 1)}
                        >
                          <ChevronRight size={15} />
                        </button>
                      </div>
                      <button
                        className={
                          "ff-landmark-focus" +
                          (inspecting ? " ff-desktop-only" : "")
                        }
                        aria-pressed={inspecting}
                        onClick={inspectLandmark}
                      >
                        <AtlasIcon
                          name="icon-landmark"
                          fallback={<ZoomIn size={16} />}
                        />
                        {inspecting ? "Back to stop view" : "Inspect landmark"}
                      </button>
                    </div>
                  )}
                </MobileDisclosure>
              </div>
            ) : (
              <button className="ff-map-caption" onClick={() => open("stops")}>
                <MapPin size={17} />
                <span>Choose a stop</span>
                <ChevronRight size={16} />
              </button>
            )}
            <span className="ff-map-coords">
              ROUTE ATLAS &nbsp; / &nbsp; 8 STATES
            </span>
          </section>
          {stage === "chapter" && s && (
            <article
              className="ff-chapter-page"
              ref={storyRef}
              aria-hidden={!!(panel && panel !== "help")}
              inert={!!(panel && panel !== "help")}
              tabIndex={-1}
              style={css({ "--stop": s.color })}
            >
              <div className="ff-chapter-top">
                <button onClick={fromArticle}>
                  <ArrowLeft size={17} /> Back to map
                </button>
                <button onClick={() => open("stops")}>
                  <MapIcon size={16} /> All stops
                </button>
                <button
                  onClick={() => open("projects")}
                  aria-label="Project District options from this stop"
                >
                  <Building2 size={16} /> Projects
                </button>
              </div>
              <div className="ff-chapter-hero">
                <StopArt i={sel} />
                <div className="ff-chapter-head">
                  <small>WESTBOUND / FIELD NOTE &nbsp; 0{sel + 1}</small>
                  <h1>{s.region}</h1>
                  <p>
                    {s.city} &nbsp;·&nbsp; {s.project}
                  </p>
                </div>
              </div>
              <section className="ff-story">
                <p className="ff-micro">
                  MILE {s.mile.toLocaleString("en-US")} &nbsp; / &nbsp;
                  PORTFOLIO ROADBOOK
                </p>
                <h2>{s.tag}.</h2>
                <p>{s.story}</p>
                <div className="ff-detour">
                  <MapPin />
                  <div>
                    <small>Roadside detour</small>
                    {detour && <h3>{detour.name}</h3>}
                    <button
                      ref={detourRef}
                      aria-expanded={openPage === 1}
                      aria-controls="ff-detour-content"
                      onClick={() => {
                        mixer.current?.cue("paper");
                        setOpenPage(openPage ? 0 : 1);
                      }}
                    >
                      {openPage ? "Close the field note" : "Take a closer look"}{" "}
                      {openPage ? "−" : "+"}
                    </button>
                    <div id="ff-detour-content" hidden={openPage !== 1}>
                      <p>{s.detour}</p>
                      {openPage === 1 && detour?.prop && (
                        <figure className="ff-detour-art">
                          <OwnerProp
                            key={detour.prop}
                            name={detour.prop}
                            alt={detour.alt ?? ""}
                          />
                        </figure>
                      )}
                    </div>
                  </div>
                </div>
                <div className="ff-souvenir">
                  <SuppliedKeychain i={sel} />
                  <div>
                    <small>FROM {s.region.toUpperCase()}</small>
                    <h3>A little souvenir.</h3>
                    <p>
                      Keep this project's enamel keychain in your road atlas.
                    </p>
                    <button
                      className="ff-gold"
                      disabled={marks.includes(s.key)}
                      onClick={() => collect(sel)}
                    >
                      {marks.includes(s.key) ? (
                        <>
                          <Check size={17} /> Keychain collected
                        </>
                      ) : (
                        <>
                          Collect keychain <KeyRound size={17} />
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <div className="ff-next">
                  <button onClick={fromArticle}>
                    <MapIcon size={17} /> Return to the map
                  </button>
                  <button onClick={() => select((sel + 1) % 8)}>
                    Next: {stops[(sel + 1) % 8]!.region}{" "}
                    <ArrowRight size={16} />
                  </button>
                </div>
              </section>
            </article>
          )}
        </>
      )}
      {panel && (
        <div
          className={"ff-panel-back " + (panel === "help" ? "ff-help-bg" : "")}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closePanel();
          }}
        >
          <div
            role="dialog"
            aria-modal={panel !== "help"}
            tabIndex={-1}
            aria-labelledby="ff-dialog-title"
            onKeyDown={panel === "help" ? undefined : modalKeys}
            ref={panelBox}
            key={panel}
            className={"ff-sheet ff-sheet-" + panel}
          >
            <button
              className="ff-close"
              aria-label="Close dialog"
              onClick={closePanel}
            >
              <X size={19} />
            </button>
            {panel === "help" && <RoadGuide onDone={closePanel} />}
            {panel === "garage" && (
              <>
                <p className="ff-micro">MOTOR POOL / 0{garage + 1} OF 03</p>
                <h2 id="ff-dialog-title">Choose your ride</h2>
                <div className="ff-garage">
                  <button
                    aria-label="Previous vehicle"
                    onClick={() => setGarage((garage + 2) % 3)}
                  >
                    <ChevronLeft />
                  </button>
                  <GaragePreview
                    index={garage}
                    visible={garagePreview}
                    onToggle={() => setGaragePreview((open) => !open)}
                  />
                  <button
                    aria-label="Next vehicle"
                    onClick={() => setGarage((garage + 1) % 3)}
                  >
                    <ChevronRight />
                  </button>
                </div>
                <h3>{vehicles[garage]!}</h3>
                <div className="ff-garage-actions">
                  <MobileDisclosure
                    label="Vehicle details & credits"
                    className="ff-garage-more"
                  >
                    <button
                      className="ff-text-btn ff-mobile-only"
                      type="button"
                      aria-controls="ff-garage-preview-image"
                      aria-expanded={garagePreview}
                      onClick={() => setGaragePreview((open) => !open)}
                    >
                      {garagePreview ? "Hide preview" : "Show preview"}
                    </button>
                    <p>
                      {
                        [
                          "The long-way-round classic.",
                          "Built for a detour off the highway.",
                          "Take the scenic route with the top down.",
                        ][garage]!
                      }
                    </p>
                    {garage === 0 && <CamperCredit />}
                    {garage !== 0 && (
                      <p className="ff-model-credit">
                        <a
                          href="/experiments/route/vehicles/credits.txt"
                          target="_blank"
                          rel="noreferrer"
                        >
                          Vehicle model credits
                        </a>
                      </p>
                    )}
                  </MobileDisclosure>
                  <button
                    data-primary
                    className="ff-gold"
                    onClick={() => {
                      mixer.current?.cue("latch");
                      setRide(garage);
                      lastRide.current = garage;
                      world.current?.vehicle(garage);
                      closePanel();
                    }}
                  >
                    Drive this vehicle <CarFront size={17} />
                  </button>
                </div>
              </>
            )}
            {panel === "stops" && (
              <>
                <p className="ff-micro">WESTBOUND / THE ITINERARY</p>
                <h2 id="ff-dialog-title">The road atlas</h2>
                <div
                  className="ff-atlas-switch"
                  role="group"
                  aria-label="Atlas view"
                >
                  <button
                    aria-pressed={atlasView === "states"}
                    aria-controls="ff-atlas-list"
                    onClick={() => setAtlasView("states")}
                  >
                    <AtlasIcon
                      name="icon-state"
                      fallback={<MapIcon size={16} />}
                    />{" "}
                    States
                  </button>
                  <button
                    aria-pressed={atlasView === "detours"}
                    aria-controls="ff-atlas-list"
                    onClick={() => setAtlasView("detours")}
                  >
                    <AtlasIcon
                      name="icon-detour"
                      fallback={<MapPin size={16} />}
                    />{" "}
                    Detours
                  </button>
                </div>
                <p className="ff-atlas-desc" aria-live="polite">
                  {atlasView === "states"
                    ? "Choose a state to see its stop on the map."
                    : "Choose a detour to open its field note."}
                </p>
                <div
                  id="ff-atlas-list"
                  className={
                    "ff-stop-list " +
                    (atlasView === "detours" ? "ff-detour-list" : "")
                  }
                >
                  {stops.map((v, i) => (
                    <button
                      key={v.key}
                      onClick={() =>
                        select(i, atlasView === "detours" ? "detour" : "atlas")
                      }
                    >
                      <span>0{i + 1}</span>
                      <b>
                        {atlasView === "states"
                          ? v.region
                          : roadsideStops[i]!.name}
                      </b>
                      <small>
                        {atlasView === "states" ? v.project : v.region}
                      </small>
                      <ChevronRight size={16} />
                    </button>
                  ))}
                </div>
                <div className="ff-atlas-extras">
                  <div
                    className="ff-project-destination"
                    aria-label="Separate Project District destination"
                  >
                    <p className="ff-micro">DISTRICT DESTINATION</p>
                    <button type="button" onClick={() => visitDistrict(-1)}>
                      <Building2 size={18} aria-hidden="true" />
                      <span>
                        <strong>Project District</strong>
                        <small>Five projects · North Meadow Road</small>
                      </span>
                      <ChevronRight size={16} aria-hidden="true" />
                    </button>
                    {districtCanDrive && (
                      <button
                        type="button"
                        className="ff-district-secondary ff-desktop-only"
                        onClick={() => driveDistrict("out")}
                      >
                        Drive to Project District{" "}
                        <ArrowRight size={15} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <MobileDisclosure label="More atlas options">
                    {districtCanDrive && (
                      <button
                        type="button"
                        className="ff-district-secondary ff-mobile-only"
                        onClick={() => driveDistrict("out")}
                      >
                        Drive to Project District{" "}
                        <ArrowRight size={15} aria-hidden="true" />
                      </button>
                    )}
                    <button className="ff-text-btn" onClick={() => open("mix")}>
                      Sound mix & credits
                    </button>
                    <button
                      className="ff-text-btn ff-mobile-notes"
                      onClick={() => open("about")}
                    >
                      Atlas notes
                    </button>
                    <button
                      className="ff-text-btn"
                      onClick={() => open("help")}
                    >
                      How to explore
                    </button>
                  </MobileDisclosure>
                </div>
              </>
            )}
            {panel === "projects" && (
              <DistrictMenu
                onVisit={visitDistrict}
                {...(districtCanDrive
                  ? { onDrive: () => driveDistrict("out") }
                  : {})}
                {...(districtCanDrive &&
                (districtTravel === "district" || districtTravel === "spur")
                  ? { onReturnDrive: () => driveDistrict("back") }
                  : {})}
              />
            )}
            {panel === "keys" && (
              <>
                <p className="ff-micro">SOUVENIRS / {marks.length} OF 08</p>
                <h2 id="ff-dialog-title">Your keychains</h2>
                <div className="ff-key-packing">
                  <OwnerProp
                    name="weathered-suitcase"
                    alt="A weathered travel suitcase"
                  />
                  <p>Collect a keepsake from each project’s roadbook.</p>
                </div>
                <div className="ff-keys">
                  {stops.map((v, i) => (
                    <button
                      className={marks.includes(v.key) ? "ff-found" : ""}
                      key={v.key}
                      onClick={() => select(i)}
                      aria-label={
                        v.region +
                        ", " +
                        (marks.includes(v.key) ? "collected" : "not collected")
                      }
                    >
                      <SuppliedKeychain i={i} small />
                      <span>{v.short}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
            {panel === "mix" && (
              <AudioPanel
                levels={levels}
                onLevel={setLevel}
                sound={sound}
                onToggle={() => soundOn(!sound)}
              />
            )}
            {panel === "about" && (
              <>
                <p className="ff-micro">CREDITS / FIELD DRIVE</p>
                <h2 id="ff-dialog-title">Atlas notes</h2>
                <p>
                  An original interactive roadbook for Mubeen Khalid’s projects.
                  Stops connect real places to portfolio stories; they aren’t
                  project work locations.
                </p>
                <MobileDisclosure label="Artwork & credits">
                  <p>
                    Opening footage and roadside illustrations supplied by
                    Mubeen Khalid. The terrain treatment, roadside geometry, and
                    music were created for this edition. State shapes and the
                    relief basemap use public-domain Natural Earth data.
                    Exaggerated terrain, props and mileage are illustrative.
                  </p>
                  <CamperCredit long />
                  <p className="ff-model-credit">
                    <a
                      href="/experiments/route/vehicles/credits.txt"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Vehicle model credits
                    </a>
                  </p>
                  <AudioCredits />
                </MobileDisclosure>
                <button data-primary className="ff-gold" onClick={closePanel}>
                  Return to the road <ArrowRight size={16} />
                </button>
              </>
            )}
          </div>
        </div>
      )}
      <noscript>
        <section id="ff-text-road" className="ff-text-road">
          <h2>The westbound roadbook</h2>
          {stops.map((v, i) => (
            <article key={v.key}>
              <small>
                STOP 0{i + 1} / {v.region}
              </small>
              <h3>{v.project}</h3>
              <p>{v.story}</p>
              <p>{v.detour}</p>
            </article>
          ))}
          <DistrictTextNotes />
          <a href="/experiments">Back to Experiments</a>
        </section>
      </noscript>
    </main>
  );
}
