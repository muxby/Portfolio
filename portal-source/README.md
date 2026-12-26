# One Thread

Private reconstruction of [Yogi Suria’s portfolio](https://ysuriadesign.co/). This project adapts the reference site's 3D scene code, sound, artwork and media. The designer, original developers and respective rightsholders retain their rights. The included files do not establish permission for republication. Check rights, contact destinations, identities and award attribution before sharing publicly.

## Run locally

Use Node 22.12+ and npm. Run these commands in the source folder.

```sh
npm ci
npm run dev
```

For production run `npm run build` then `npm run start`. Serve the contents of dist at the site root over HTTP with video byte-range support. The static archive contains those files already built. Opening index.html directly from disk will not work.

For end-to-end tests, run `npx playwright install chromium` if Chromium is unavailable, then `npm run build && npm test`.

## Controls

Scroll or use the chapter index. Left and right arrow keys step through scenes and projects. Open a project by selecting a panel or its title. Swipe, use arrow keys or choose a thumbnail to change media. Escape closes the gallery.

The default opens muted. Use `/?entry=classic` for the headphones screen, `/#work` for the portfolio, or `/#footer` for contact. The original external links are active. No analytics or backend is required.

## Editing

- Update headings, metadata and links in site/index.html and chapters and galleries in site/src/content.js.
- site/src/scene contains the Three.js scene modules. The live version uses WebGL 2 with floating point render targets. Use `?renderer=webgl&q=low` to test software rendering.
- site/src/timeline.js drives chapter positions. site/src/fallback.js uses pre-rendered views of the scene with matching panel coordinates for machines without GPU acceleration. Test with `?renderer=video` or `?renderer=still`. Reduced motion uses stills. Recordings lack live pointer parallax. Changes to camera paths or models require separately updating the recordings, keyframes and projection maps under site/public/scene.
- The static media includes Geist type, the original soundtrack and project materials. Three.js is used under its MIT license.

## Integration in the private portfolio branch

This copy is a private design study, not a claim of original visual authorship. The parent portfolio stores the original reference media under public/portal. Accurate Mubeen Khalid content is supplied in site/src/content.js and site/index.html. The original visual references in the galleries are labeled as such, and the original award and portrait are not attributed to Mubeen. Run npm run prepare:portal from the parent first if large media must be restored. To rebuild the destination, run npm ci and npm run build inside portal-source, then copy the generated dist/index.html and dist/assets into the parent public/portal. Do not publish this reference reconstruction without clearance.
