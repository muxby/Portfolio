const directory = "/experiments/route/vehicles/";
export const rideSlots = ["camper", "suv", "roadster"] as const;
export type RideSlot = (typeof rideSlots)[number];
export type VehicleAsset = {
  id: RideSlot;
  revision: string;
  previewRevision?: string;
  generatedFromGlb?: true;
};
declare const __FIELD_DRIVE_VEHICLES__: VehicleAsset[];

export const vehicleModels: Readonly<Partial<Record<number, VehicleAsset>>> =
  Object.fromEntries(
    __FIELD_DRIVE_VEHICLES__.map((entry) => [
      rideSlots.indexOf(entry.id),
      entry,
    ]),
  );

export const camperCredit = {
  revision: "7edd3a82e7c6",
  previewRevision: "c1bdd9bb1073",
  title: "Toyota Hiace(Mk3)(H50) Passenger Van",
  source:
    "https://sketchfab.com/3d-models/toyota-hiacemk3h50-passenger-van-09f85ae20188428d821e125155aefeb4",
  author: "Nieve5677",
  authorUrl: "https://sketchfab.com/iori308408",
  license: "CC BY 4.0",
  licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
} as const;

export function vehicleModelUrl(asset: VehicleAsset) {
  const suffix = asset.generatedFromGlb ? ".generated.fdv" : ".fdv";
  return directory + asset.id + suffix + "?v=" + asset.revision;
}

export function vehiclePreviewUrl(asset?: VehicleAsset) {
  if (!asset?.previewRevision) return null;
  // When replacing the Hiace geometry, don't show its old preview for another car.
  if (
    asset.previewRevision === camperCredit.previewRevision &&
    asset.revision !== camperCredit.revision
  )
    return null;
  return directory + asset.id + "-preview.webp?v=" + asset.previewRevision;
}
