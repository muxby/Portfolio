import { describe, expect, it } from "vitest";
import { portalHref, portalReturnPhase, shouldEnterPortal } from "./portal";
import { threshold } from "./journey";
describe("tree portal hand-off", () => {
  it("only enters once the closing door is covered by black", () => {
    for (const phase of [0, 91, 95, 97, 98.5, 99.42, 99.9]) {
      expect(shouldEnterPortal(phase, threshold(phase).black, true, true)).toBe(false);
    }
    expect(shouldEnterPortal(100, threshold(100).black, true, true)).toBe(true);
  });
  it("does not redirect before the renderer is ready or when not armed", () => {
    expect(shouldEnterPortal(100, 1, false, true)).toBe(false);
    expect(shouldEnterPortal(100, 1, true, false)).toBe(false);
    expect(shouldEnterPortal(100, .9, true, true)).toBe(false);
  });
  it("returns to the tree, never the redirect boundary", () => {
    expect(portalHref).toBe("/portal/index.html?entry=tree");
    expect(portalReturnPhase).toBe(91);
    expect(threshold(portalReturnPhase).black).toBe(0);
  });
});
