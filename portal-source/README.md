# One Thread

Portfolio experience adapted with permission from [Yogi Suria’s One Thread](https://ysuriadesign.co/). The experience incorporates the original 3D scene code, sound, artwork and media. The designer, original developers and respective rights holders retain their rights.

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

## Portfolio integration

The parent portfolio stores the credited original reference media under public/portal. Accurate Mubeen Khalid content is supplied in site/src/content.js and site/index.html. The selected gallery uses public/portal/media/work/selected. Hepatica loops the pitch from 1:56 to 2:00. Aether OS loops five seconds of its homepage. Nuskha Saathi shows the English landing page and The Brain’s Film Editor shows its interactive timeline. The embedded scene uses stills if WebGL cannot start, with recordings available only via `?renderer=video`. Run npm run prepare:portal from the parent first if large media must be restored.

The parent production build imports site/src/embedded.js directly. Its shadow root scopes the study’s markup, styles and controls. Both cameras use the portfolio’s document scroll, frame clock and audio controls. Use /#tree to approach the tree or /#beyond to start at One Thread. The old public/portal/index.html entry only forwards existing bookmarks. Keep that file in place when refreshing the reference media.
