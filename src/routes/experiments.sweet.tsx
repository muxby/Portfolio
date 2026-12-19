import { createFileRoute } from "@tanstack/react-router";
import Experience from "@/components/experiments/sweet/SweetExperience";

export const Route = createFileRoute("/experiments/sweet")({
  head: () => ({ meta: [{ title: "Field Supply | Mubeen Khalid" }, { name: "description", content: "Pull a project label and browse three original print editions from Mubeen Khalid’s portfolio." }] }),
  component: Experience,
});
