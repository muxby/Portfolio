import { describe, expect, it } from "vitest";
import { campuses, coast, filterSites, origin, universities } from "./sites";
import { parcel, distance } from "./land";

describe("Campus Atlas", () => {
  it("puts FAST Islamabad at the beacon and gives every stop a unique ID", () => {
    expect(origin).toMatchObject({ school: "FAST", city: "Islamabad", x: 0, z: 0 });
    expect(new Set(campuses.map((s) => s.id)).size).toBe(36);
    expect(new Set(campuses.map((s) => s.school))).toEqual(new Set(Object.keys(universities)));
    for (const [school, count] of Object.entries({ FAST: 7, GIKI: 1, NUST: 9, Air: 7, Bahria: 7 })) {
      expect(campuses.filter((s) => s.school === school)).toHaveLength(count);
    }
  });
  it("finds places by campus, university, neighbourhood and city", () => {
    expect(filterSites("  IslamABad FAST ")).toEqual([origin]);
    expect(filterSites("PECHS")[0]?.id).toBe("fast-city");
    expect(filterSites("Karachi Bahria")).toHaveLength(3);
    expect(filterSites("H-11")).toHaveLength(3);
    expect(filterSites("no such campus")).toEqual([]);
  });
  it("keeps every selectable plot on land and distinct from its neighbours", () => {
    for (const site of campuses) {
      expect(coast(site.z) - site.x).toBeGreaterThan(20);
      const polygon = parcel(site, campuses);
      expect(polygon.length).toBeGreaterThanOrEqual(3);
      expect(polygon.every(({ x, z }) => Number.isFinite(x + z))).toBe(true);
      for (const other of campuses) {
        if (site !== other) expect(distance(site, other)).toBeGreaterThan(28);
      }
    }
  });
});
