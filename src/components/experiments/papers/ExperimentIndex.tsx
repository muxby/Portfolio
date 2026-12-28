import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Bookmark, CopyCheck, Link2, List, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { exhibits } from "./exhibits";
import "./experiment-index.css";

type Exhibit = (typeof exhibits)[number];
const storageKey = "portfolio.saved-experiments.v1";

function readSaved() {
  if (typeof window === "undefined") return [];
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    return exhibits.filter(({ id }) => Array.isArray(ids) && ids.includes(id)).map(({ id }) => id);
  } catch {
    return [];
  }
}

function IndexRow({
  item,
  saved,
  onToggle,
}: {
  item: Exhibit;
  saved: boolean;
  onToggle: () => void;
}) {
  const link = useRef<HTMLAnchorElement>(null);
  const [copy, setCopy] = useState<"idle" | "copied" | { href: string }>("idle");

  useEffect(() => {
    if (copy !== "copied") return;
    const id = window.setTimeout(() => setCopy("idle"), 2200);
    return () => window.clearTimeout(id);
  }, [copy]);

  async function copyLink() {
    if (!link.current) return;
    const href = link.current.href;
    try {
      await navigator.clipboard.writeText(href);
      setCopy("copied");
    } catch {
      setCopy({ href });
    }
  }

  const body = (
    <>
      <span className="study-print" data-study={item.id} aria-hidden="true">
        {item.number}
      </span>
      <span className="study-info">
        <strong>
          {item.title} <ArrowUpRight size={16} aria-hidden="true" />
        </strong>
        <span>{item.description}</span>
      </span>
    </>
  );
  return (
    <li>
      {"href" in item ? (
        <a ref={link} href={item.href}>
          {body}
        </a>
      ) : (
        <Link ref={link} to={item.to}>
          {body}
        </Link>
      )}
      <div className="study-actions">
        <button
          type="button"
          aria-label={`Copy link to ${item.title}`}
          title="Copy link"
          onClick={copyLink}
        >
          {copy === "copied" ? (
            <CopyCheck size={18} aria-hidden="true" />
          ) : (
            <Link2 size={18} aria-hidden="true" />
          )}
          <span role="status">{copy === "copied" && "Copied"}</span>
        </button>
        <button
          type="button"
          aria-label={`Save ${item.title}`}
          aria-pressed={saved}
          title={saved ? "Remove from saved" : "Save experiment"}
          onClick={onToggle}
        >
          <Bookmark size={18} aria-hidden="true" fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      {typeof copy === "object" && (
        <label className="study-copy">
          Copy this link
          <input
            readOnly
            aria-label={`Link to ${item.title}`}
            value={copy.href}
            onFocus={(e) => e.currentTarget.select()}
            onClick={(e) => e.currentTarget.select()}
          />
        </label>
      )}
    </li>
  );
}

export function ExperimentIndex() {
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const filter = useRef<HTMLButtonElement>(null);
  const [saved, setSaved] = useState<Exhibit["id"][]>([]);
  const [temporary, setTemporary] = useState(false);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [onlySaved, setOnlySaved] = useState(false);

  function toggle(id: Exhibit["id"]) {
    const next = saved.includes(id) ? saved.filter((value) => value !== id) : [...saved, id];
    setSaved(next);
    if (onlySaved) filter.current?.focus();
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
  }

  function reset() {
    setOnlySaved(false);
    setQuery("");
  }

  function showIndex() {
    if (!temporary) setSaved(readSaved());
    setOpen(true);
    dialog.current?.showModal();
    if (window.matchMedia("(pointer: fine)").matches) search.current?.focus();
  }

  const needle = query.trim().toLowerCase();
  const results = exhibits.filter((item) => {
    if (onlySaved && !saved.includes(item.id)) return false;
    return [item.title, item.medium, item.description, item.number].some((value) =>
      value.toLowerCase().includes(needle),
    );
  });

  return (
    <>
      <button
        type="button"
        className="study-trigger"
        aria-label="Browse index"
        aria-haspopup="dialog"
        onClick={showIndex}
      >
        <List size={16} aria-hidden="true" />
        <span>
          <span>Browse </span>index
        </span>
      </button>
      <dialog
        ref={dialog}
        className="study-index"
        aria-labelledby="study-index-title"
        data-lenis-prevent=""
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        onClose={() => {
          setOpen(false);
          reset();
        }}
      >
        <div className="study-panel">
          <div className="study-title">
            <h2 id="study-index-title">
              Experiment index<span>.</span>
            </h2>
            <button type="button" aria-label="Close index" onClick={() => dialog.current?.close()}>
              <X size={21} aria-hidden="true" />
            </button>
          </div>
          <div className="study-tools">
            <label>
              <Search size={17} aria-hidden="true" />
              <input
                ref={search}
                type="search"
                placeholder="Search"
                aria-label="Search experiments"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            <button
              ref={filter}
              type="button"
              aria-pressed={onlySaved}
              onClick={() => setOnlySaved(!onlySaved)}
            >
              <Bookmark size={16} aria-hidden="true" /> Saved <span>{saved.length}</span>
            </button>
          </div>
          {temporary && (
            <p className="study-note" role="status">
              Browser storage is unavailable. Saved items will last until you leave this page.
            </p>
          )}
          {open && (
            <>
              <span className="sr-only" role="status">
                {results.length} {results.length === 1 ? "experiment" : "experiments"}
              </span>
              {results.length ? (
                <ul className="study-results">
                  {results.map((item) => (
                    <IndexRow
                      key={item.id}
                      item={item}
                      saved={saved.includes(item.id)}
                      onToggle={() => toggle(item.id)}
                    />
                  ))}
                </ul>
              ) : (
                <div className="study-empty">
                  <p>
                    {onlySaved && !saved.length
                      ? "No saved experiments yet."
                      : "No matching experiments."}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      reset();
                      search.current?.focus();
                    }}
                  >
                    Show all experiments
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
