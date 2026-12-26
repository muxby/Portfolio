import { createFileRoute } from "@tanstack/react-router";

const graphUrl = "https://ghchart.rshah.org/151515/muxby";

// Snapshot of the public graph above, ordered by week, then Sunday to Saturday.
// Keep the date visible if the upstream service is unavailable.
const snapshot =
  "00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000111101101000000100010100000000011010111100011201111000000000000000001000000000001000000000000000000000000000100000002010000100001000010000000001000001131110110000000001000004004200000101110000101011000000010000310110010001100020000000000201410001001000011110101112134330";

function unavailableGraph() {
  const palette = ["#eee", "#626262", "#484848", "#151515", "#111"];
  const days = Array.from(
    snapshot,
    (score, i) =>
      `<rect x="${Math.floor(i / 7) * 12}" y="${(i % 7) * 12 + 22}" width="10" height="10" fill="${palette[Number(score)]}"/>`,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 636 106" role="img" aria-label="GitHub contributions through December 26, 2026">
    <text x="0" y="13" font-family="system-ui,sans-serif" font-size="13" fill="#333">Snapshot · Dec 2025 to Dec 2026</text>
    ${days.join("")}
  </svg>`;
}

export const Route = createFileRoute("/api/public/github-contributions")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const response = await fetch(graphUrl, {
            headers: { Accept: "image/svg+xml" },
            signal: AbortSignal.timeout(8_000),
          });

          if (!response.ok) {
            throw new Error(`GitHub graph request failed with ${response.status}`);
          }

          const svg = await response.text();
          if (!svg.includes("<svg")) {
            throw new Error("GitHub graph response was not an SVG");
          }

          return new Response(svg, {
            headers: {
              "Content-Type": "image/svg+xml; charset=utf-8",
              "Cache-Control": "public, max-age=21600, stale-while-revalidate=86400",
            },
          });
        } catch (error) {
          console.error("Unable to load GitHub contribution graph", error);
          return new Response(unavailableGraph(), {
            status: 200,
            headers: {
              "Content-Type": "image/svg+xml; charset=utf-8",
              "Cache-Control": "public, max-age=300",
            },
          });
        }
      },
    },
  },
});
