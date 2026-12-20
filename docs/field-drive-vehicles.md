# Add or replace a vehicle in Field Drive

Put your own model in **muxby/Portfolio → `assets/field-drive/vehicles/`**. You only upload the GLB; the site build prepares the in-game version for you.

| Garage slot | Upload this filename |
| ----------- | -------------------- |
| Camper van  | `camper.glb`         |
| Trail SUV   | `suv.glb`            |
| Convertible | `roadster.glb`       |

1. In Blender or your 3D tool, export your model as a single **glTF Binary (.glb)** file. Only upload models you made or may redistribute.
2. On GitHub, open **muxby/Portfolio → assets → field-drive → vehicles → Add file → Upload files**. Upload the exact filename above. To replace one, upload a new file under the same name.
3. Commit to the branch Vercel deploys (`main` for the live portfolio). Once the deployment is ready, open **Experiments → Field Drive → Enter without audio → Swap vehicle → Drive this vehicle** and check it on the map.

No conversion command, source edit or build setting change needed. The build automatically gives the optimized vehicle a new download URL when its contents change. If it can't use the GLB, the Vercel build log says why and the slot keeps its last bundled model or the original procedural vehicle. The source is in the GitHub repository, not served with the site. If GitHub itself must not expose the source to others, do not commit that source to a public repository.

## Recommended export settings

- Static mesh, triangles, **+Y up and +Z forward** in the exported GLB. Leave all four tires level. The build centers and uniformly resizes the model.
- Use opaque material base colors or vertex colors. The atlas does not currently import images, transparency, animations, external files, Draco or Meshopt data. Uncheck compression in your exporter.
- Target 10,000–25,000 triangles. Limits: 40,000 triangles, 50,000 vertices, and a 32 MiB source file; your model must also fit the atlas's size range when uniformly scaled.
- Optional: add `camper-preview.webp`, `suv-preview.webp`, or `roadster-preview.webp` under `public/experiments/route/vehicles/` (cropped transparent WebP, at most 300 KB). The preview does not change the in-game vehicle. Upload a matching image or remove an outdated preview.
- If attribution is required, add the model, artist, source link, license link and your changes to `public/experiments/route/vehicles/credits.txt`. The Atlas notes link to it.
