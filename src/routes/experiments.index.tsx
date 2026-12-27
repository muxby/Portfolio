import { createFileRoute } from "@tanstack/react-router";
import { Portfolio } from "@/components/SiteChrome";
import { PaperJourney } from "@/components/experiments/papers/PaperJourney";

export const Route = createFileRoute("/experiments/")({
  head: () => ({
    meta: [
      { title: "Experiments | Mubeen Khalid" },
      {
        name: "description",
        content: "Interactive design and engineering studies from Mubeen Khalid’s portfolio.",
      },
    ],
  }),
  component: Experiments,
});

function Experiments() {
  return (
    <Portfolio background="papers">
      <PaperJourney />
    </Portfolio>
  );
}
