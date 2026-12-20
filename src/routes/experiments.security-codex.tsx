import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/experiments/security-codex")({
  beforeLoad: () => {
    throw redirect({ href: "/experiments/security-codex/archive.html", reloadDocument: true });
  },
});
