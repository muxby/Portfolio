import { createFileRoute } from "@tanstack/react-router";
import Experience from "@/components/experiments/zero/ZeroExperience";

export const Route = createFileRoute("/experiments/zero")({
  head: () => ({ meta: [{ title: "Field Zero | Mubeen Khalid" }, { name: "description", content: "Trace a mark through frost, descend into a systems field study, and explore an original city atlas." }] }),
  component: Experience,
});
