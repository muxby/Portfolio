import { afterEach, expect, it, vi } from "vitest";
import { Soundscape } from "./soundscape";

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.removeItem("journey-sound");
});

it("defaults to on, retries suspended audio on interaction and remembers mute", () => {
  const resume = vi.fn(() => new Promise<void>(() => {}));
  vi.stubGlobal(
    "AudioContext",
    class {
      state = "suspended";
      resume = resume;
      close = vi.fn();
    },
  );
  const page = document.createElement("div");
  page.innerHTML = '<button class="sound"><span data-sound-label></span></button>';
  const button = page.querySelector("button")!;
  const first = new Soundscape(page);
  expect(button.textContent).toBe("Sound on");
  expect(button.getAttribute("aria-pressed")).toBe("true");
  document.dispatchEvent(new Event("pointerdown"));
  expect(resume).toHaveBeenCalledTimes(2);
  button.click();
  expect(button.textContent).toBe("Sound off");
  first.dispose();

  const next = new Soundscape(page);
  expect(next.on).toBe(false);
  document.dispatchEvent(new Event("pointerdown"));
  expect(resume).toHaveBeenCalledTimes(2);
  button.click();
  expect(next.on).toBe(true);
  next.dispose();
});
