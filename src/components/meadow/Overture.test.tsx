import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Overture } from "./Overture";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function mount() {
  vi.useFakeTimers();
  const view = render(
    <>
      <Overture />
      <main>Portfolio</main>
    </>,
  );
  const intro = view.container.firstElementChild!;
  function progress(value: number, delay = 1800) {
    view.container.dataset["loadingProgress"] = String(value);
    act(() => vi.advanceTimersByTime(delay));
  }
  return { ...view, intro, progress };
}

it("keeps loading until the meadow is ready, then plays the studio and releases the page", () => {
  const { intro, progress, getByRole, queryByRole, container } = mount();
  progress(94, 21000);
  expect(intro).not.toHaveAttribute("data-done");
  expect(intro).toHaveAttribute("data-lenis-prevent");
  expect(intro.querySelector("output")).toHaveTextContent("94%");
  expect(intro.querySelector("video")).toHaveAttribute("src", "/intro/downloading.mp4");
  expect(queryByRole("button", { name: "Start" })).toBeNull();
  progress(100);
  fireEvent.click(getByRole("button", { name: "Start" }));
  const studio = intro.querySelector("video")!;
  expect(studio).toHaveAttribute("src", "/intro/studio.mp4");
  expect(studio.loop).toBe(false);
  fireEvent.ended(studio);
  expect(intro).toHaveAttribute("data-done");
  expect(intro).not.toHaveAttribute("data-lenis-prevent");
  expect(container.querySelector("main")!.inert).toBe(false);
});

it("opens the portfolio if the studio stalls or autoplay is blocked", () => {
  const { intro, progress } = mount();
  progress(100);
  act(() => vi.advanceTimersByTime(5000));
  expect(intro).toHaveAttribute("data-studio");
  act(() => vi.advanceTimersByTime(10500));
  expect(intro).toHaveAttribute("data-done");
});

it("skips the intro for reduced motion", () => {
  const media = window.matchMedia("all");
  vi.spyOn(window, "matchMedia").mockReturnValue({ ...media, matches: true });
  const { intro } = mount();
  expect(intro).toHaveAttribute("data-done");
  expect(intro.querySelector("video")).toBeNull();
});

it("uses the portrait montage on phones and allows direct entry", () => {
  const media = window.matchMedia("all");
  vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
    ...media,
    matches: query === "(orientation: portrait)",
  }));
  const { intro, progress, getByRole } = mount();
  progress(100);
  fireEvent.click(getByRole("button", { name: "Start" }));
  expect(intro.querySelector("video")).toHaveAttribute("src", "/intro/studio-portrait.mp4");
  fireEvent.click(getByRole("button", { name: "Enter portfolio" }));
  expect(intro).toHaveAttribute("data-done");
});

it("allows entry during a slow 3D warmup without inventing progress", () => {
  const { intro, progress, getByRole } = mount();
  progress(74, 25000);
  expect(intro.querySelector("output")).toHaveTextContent("74%");
  fireEvent.click(getByRole("button", { name: "Start" }));
  expect(intro).toHaveAttribute("data-studio");
  fireEvent.error(intro.querySelector("video")!);
  expect(intro).toHaveAttribute("data-done");
});
