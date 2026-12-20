import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownRight, ArrowLeft, ArrowUpRight } from "lucide-react";
import "./-security-exhibit.css";

export const Route = createFileRoute("/experiments/security-codex")({
  head: () => ({ meta: [
    { title: "Security Codex | Mubeen Khalid" },
    { name: "description", content: "An interactive portfolio study in defensive security, evidence handoff, and human review." },
  ] }),
  component: SecurityExhibit,
});

const stages = [
  { number: "01", title: "Signal", caption: "Notice the change", detail: "A synthetic alert flags unusual sign-in activity. A signal is a reason to look closer, not a verdict." },
  { number: "02", title: "Evidence", caption: "Add context", detail: "The case file separates observations from assumptions. A planned maintenance window offers a plausible alternate explanation." },
  { number: "03", title: "Handoff", caption: "Make it reviewable", detail: "The next analyst receives a short timeline, the alternate explanation, and the question still open: does the maintenance record match the observed activity?" },
  { number: "04", title: "Human review", caption: "Record the decision", detail: "In this example, the analyst confirms the maintenance record and closes the alert with a written rationale. The alert alone triggers no response." },
];

function SecurityExhibit() {
  return (
    <div className="mk-codex">
      <header className="mk-codex-bar">
        <Link to="/experiments"><ArrowLeft size={16} aria-hidden="true" /> Experiments</Link>
        <span>FIELD STUDY / 04</span>
      </header>
      <main className="mk-codex-main">
        <div className="mk-codex-hero">
          <div>
            <p className="mk-codex-label">A defensive security case study</p>
            <h1>Security<br />Codex<span>.</span></h1>
            <p className="mk-codex-deck">From a noisy signal to a decision someone can explain.</p>
            <a className="mk-codex-cta" href="#sample-case">Open the sample case <ArrowDownRight size={18} aria-hidden="true" /></a>
          </div>
          <div className="mk-codex-plate" aria-hidden="true">
            <div className="mk-codex-plate-top"><span>FIG. 04</span><span>ANALYST DESK</span></div>
            <svg viewBox="0 0 380 260" fill="none">
              <circle cx="190" cy="130" r="105" stroke="#45645a" strokeDasharray="2 8" />
              <circle cx="190" cy="130" r="76" stroke="#45645a" />
              <path d="M18 130h43l12-23 13 47 15-24h31m117 0h48m20 0h45" stroke="#9cdab3" strokeWidth="2" />
              <circle cx="307" cy="130" r="10" fill="#e4c77a" />
              <path d="M145 99l45-25 45 25v31c0 26-14 48-45 64-31-16-45-38-45-64V99Z" fill="#1c4237" stroke="#9cdab3" strokeWidth="2" />
              <path d="m169 133 15 15 28-32" stroke="#e4c77a" strokeWidth="3" />
            </svg>
            <div className="mk-codex-plate-bottom">SIGNAL <span /> JUDGMENT</div>
          </div>
        </div>
        <section id="sample-case" className="mk-codex-case" aria-labelledby="case-title">
          <p className="mk-codex-label">Simulated case / 001</p>
          <h2 id="case-title">An unusual sign-in</h2>
          <p>Open each step to see what gets passed to the reviewer. This example uses fictional data.</p>
          <div className="mk-codex-log">
            {stages.map((stage, index) => (
              <details key={stage.number} open={index === 0}>
                <summary>
                  <span className="mk-codex-number">{stage.number}</span>
                  <strong>{stage.title}</strong>
                  <span className="mk-codex-caption">{stage.caption}</span>
                  <span className="mk-codex-toggle" aria-hidden="true" />
                </summary>
                <p>{stage.detail}</p>
              </details>
            ))}
          </div>
          <p className="mk-codex-note">This is a public portfolio exhibit. The original project site remains private.</p>
          <Link className="mk-codex-cta" to="/experiments">Browse the other experiments <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </section>
      </main>
    </div>
  );
}
