# Rajesh G R

A static, interactive portfolio for Rajesh G R, founder of Payanik and Student Acquisition Executive at QSkill.

The repository includes a **ready-to-serve build** at the root. It also includes the TypeScript source, all procedural geometry, shaders, fonts, original project screenshots and reduced-motion artwork. The site runs without a backend, credentials or a runtime CDN.

## Replace the existing GitHub Pages site

1. Extract the ZIP outside the local repository. In GitHub Desktop, open the existing Portfolio repository and pull the latest changes. Keep an untouched backup of the current files and any uncommitted work.
2. In the local repository, preserve the hidden `.git` directory and any custom domain configuration you maintain separately. Replace the old portfolio files with the **contents** of the ZIP, including `.nojekyll`, `.gitignore` and `.github`. The new `index.html` must be directly at the repository root.
3. Preview locally, review the diff, then commit and push when you are ready to publish. Suggested summary — “Rebuild portfolio around Payanik, QSkill and interactive Three.js scenes”.
4. In GitHub, open **Settings → Pages**. For branch-based hosting, select **Deploy from a branch**, then **main** and **/(root)**. Save if needed. An existing main/root configuration needs no change.
5. After Pages finishes, open <https://rajesh-techs20.github.io/Portfolio/>. Check the site and the social image at <https://rajesh-techs20.github.io/Portfolio/preview.jpg>.

The checked-in build is sufficient for main/root hosting. The included Actions workflow checks pull requests and manual runs only. It does not publish. If using an existing custom deployment workflow, serve the root build or upload just `dist/` after building. Relative asset paths work under a repository subdirectory. For a new username, repository name or domain, update the absolute canonical, og:url and og:image entries in `src/index.html`, then rebuild.

## Local development

Use Node.js 22.12 or later in the 22.x line, or Node.js 24, with npm. In the extracted project folder run

```sh
npm ci
npm run dev
```

Use the local HTTP URL printed by Vite. Opening the HTML with a file URL can block browser modules. For an immediate preview of the bundled build without installing Node packages, run `python -m http.server 8000` in the repository and open <http://localhost:8000/>.

## Build and verify

```sh
npm run build
npm run preview
```

The build checks TypeScript, compiles with Vite and creates `dist/`. It then regenerates the root `index.html`, `static/`, `preview.jpg` and `.nojekyll`. **Keep original work out of those generated locations.** Commit those generated files along with your source edits for branch-based Pages. The ignored `dist/` and `node_modules/` directories can be recreated.

For browser regression tests, install the matching Chromium once. On a fresh Linux CI image you can use `npx playwright-core install --with-deps chromium`.

```sh
npx playwright-core install chromium
npm test
```

Set the environment variable `CHROME_PATH` to use an existing Chromium executable. The test starts a temporary local HTTP server under `/Portfolio/` and checks 22 viewport widths from 320 to 1920 pixels, internal links, the mobile menu, both selectors, project dialogs, WebGL rendering and interaction, the no-WebGL path and reduced motion. It checks the page for runtime and shader errors. Remote social and venture services are independent of these offline tests.

## Editing guide

| File | Purpose |
| --- | --- |
| `src/index.html` | Semantic content, social links, project URLs and metadata |
| `src/style.css` | Typography, layout, focus styles and mobile breakpoints |
| `src/main.ts` | Navigation, gallery controllers, GSAP, ScrollTrigger and motion preferences |
| `src/stage.ts` | Lazy WebGL mounting, camera, drag and keyboard input, adaptive resolution and cleanup |
| `src/metal.ts` | Parametric loop geometry and custom reflective GLSL material |
| `src/objects.ts` | Route globe, stacked metal form, iris and house |
| `src/light.ts` | Seeded ambient texture and ground highlights |
| `src/art/` | Portrait, original project interfaces and transparent still renders in `models/` |
| `public/` | Share image, certificate files and third-party notices |
| `tests/smoke.mjs` | Production browser tests |

Each gallery is operable with buttons. Drag a model horizontally or focus it and use the arrow keys to rotate it. Vertical touch scrolling stays native. The hero pause button controls the 3D scenes. The renderer suspends work outside the viewport and in background tabs. With reduced motion or unavailable WebGL 2, the portfolio shows local still renders and keeps the selectors and project previews functional. Update the matching stills when making major geometry changes.

The globe illustrates the idea of connecting travellers with providers. The D2C section describes an ambition. The two project previews are original interface captures. Contact uses email and the existing social profiles. No personal phone number, form database or tracking script is included.

## Credits

The original portfolio identifies the source license as MIT. See LICENSE for the portfolio code. Personal photographs, credentials and project imagery remain with their respective owners. Three.js, Cormorant Garamond, Manrope and GSAP are distributed under their own licenses. Notices accompany both builds in `static/licenses/`.
