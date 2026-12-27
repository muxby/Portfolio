import { afterEach, expect, it, vi } from "vitest";
// @ts-expect-error The study renderer has no internal type declarations.
import { createFallback } from "../../../portal-source/site/src/fallback.js";
import { lastShot } from "../../../portal-source/site/src/timeline.js";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it.each([
  { phone: false, mode: "video", layout: "wide" },
  { phone: true, mode: "still", layout: "phone" },
])("ends the $layout fallback on the new portrait", ({ phone, mode, layout }) => {
  vi.stubGlobal("matchMedia", () => ({ matches: phone }));
  vi.stubGlobal("fetch", async () => Response.json({ keys: [0, lastShot * 32], data: {} }));
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  const stage = document.createElement("div");
  stage.innerHTML = '<video id="idle"></video><video id="sequence"></video>';
  const fallback = createFallback({
    stage,
    mode,
    input: { reduced: { matches: mode === "still" } },
    tags: { place: vi.fn() },
    labels: { reset: vi.fn() },
  });
  fallback.draw({ shot: lastShot });
  expect(stage.dataset["view"]).toBe("still");
  expect(stage.querySelector("img")?.getAttribute("src")).toBe(
    `/portal/scene/${layout}-finale.webp`,
  );
  expect(stage.querySelector("#sequence")?.hasAttribute("src")).toBe(false);
  fallback.draw({ shot: lastShot - 1 });
  expect(stage.querySelector("img")?.getAttribute("src")).toBe(
    `/portal/scene/${layout}/${(lastShot - 1) * 32}.webp`,
  );
});
