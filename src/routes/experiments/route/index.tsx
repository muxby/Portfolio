import { createFileRoute } from "@tanstack/react-router";
import Experience from "@/components/experiments/route/RouteExperience";

export const Route = createFileRoute("/experiments/route/")({
  head: () => ({ meta: [{ title: "Field Drive | Mubeen Khalid" }, { name: "description", content: "Take a road trip through an illustrated relief map, visit project stops, and collect field stamps." }] }),
  component: Experience,
});
