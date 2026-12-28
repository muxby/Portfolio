import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Overture } from "./Overture";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("waits for readiness even when loading takes over twenty seconds", () => {
  vi.useFakeTimers();
  const { container } = render(<Overture />);
  const intro = container.firstElementChild!;
  container.dataset["loadingProgress"] = "94";
  act(() => vi.advanceTimersByTime(21_000));
  expect(intro).not.toHaveAttribute("data-done");
  expect(intro).toHaveAttribute("data-lenis-prevent");
  expect(intro.querySelector("output")).toHaveTextContent("94%");
  container.dataset["loadingProgress"] = "100";
  act(() => vi.advanceTimersByTime(1500));
  expect(intro).toHaveAttribute("data-done");
  expect(intro).not.toHaveAttribute("data-lenis-prevent");
});

it("lets visitors skip without marking pending assets as loaded", () => {
  const { container, getByRole } = render(<Overture />);
  container.dataset["loadingProgress"] = "8";
  expect(container.firstElementChild).toHaveAttribute("data-lenis-prevent");
  fireEvent.click(getByRole("button", { name: "Skip intro" }));
  expect(container.firstElementChild).toHaveAttribute("data-done");
  expect(container.firstElementChild).not.toHaveAttribute("data-lenis-prevent");
  expect(container.dataset["loadingProgress"]).toBe("8");
});
