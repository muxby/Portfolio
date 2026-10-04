import { createFileRoute } from "@tanstack/react-router";

const graphUrl = "https://ghchart.rshah.org/151515/muxby";

function unavailableGraph() {
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="820" height="128" viewBox="0 0 820 128" role="img" aria-label="GitHub activity temporarily unavailable">
      <rect width="820" height="128" fill="#fafafa"/>
      <text x="410" y="64" dominant-baseline="middle" text-anchor="middle" fill="#555" font-family="system-ui, sans-serif" font-size="14">
        GitHub activity is temporarily unavailable
      </text>
    </svg>
  `;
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