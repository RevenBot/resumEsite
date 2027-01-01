# ResumeSite Agent Notes

A Vite 8 + React 19 portfolio SPA using Three.js, React Three Fiber, PrimeReact, Wouter, and Zustand. Keep guidance concrete and repo-specific.

## Required First Check: Reuse Existing Libraries

- Before planning or implementing a change, check `package.json` for existing dependencies and npm scripts, then inspect how the repository already solves similar problems. Check the full dependency list, not just the examples below.
- Prefer PrimeReact components and theming, PrimeFlex layout and styling utilities, and PrimeIcons before building custom UI, layout, or icons.
- For 3D work, use Three.js through React Three Fiber (`@react-three/fiber`) and check existing helpers such as `@react-three/drei`, `@react-three/rapier`, and `@react-three/uikit` before writing replacements.
- Use Zustand for shared state, Wouter for routing, and the existing `i18next` and `react-i18next` setup and locale files for translations.
- If no existing library, utility, or script meets the need, explain what you checked and why it falls short. Get explicit user approval before adding or installing a dependency or creating a custom script.

## Commands

- `npm install` then `npm run dev` to start the Vite dev server.
- `npm run build` produces the `dist` bundle.
- `npm run preview` serves the `dist` bundle locally.
- `npm run lint` runs ESLint on `js` and `jsx` files with max 10 warnings.
- `npm run deploy` runs `predeploy` (build) then `gh-pages -d dist`.

## Build

- Vite builds into `dist` via `vite build`.
- There is no `npm test` script. CI builds, lints, and runs `npm run check-console` against the production preview using Playwright Chromium.
- With the dev server running on port 5173, use `node scripts/qa-2d-library-bg.js` and `node scripts/qa-2d-astronaut.js` for focused 2D browser checks. Set `PREVIEW_URL` to use a different server, such as `http://localhost:4173` for Vite preview.
- Vite is configured in `vite.config.js` with only `@vitejs/plugin-react` and `assetsInclude: ["**/*.hdr"]`.

## Lint

- Flat config: `eslint.config.js`. It uses the recommended JavaScript, React, JSX runtime, and React Hooks configs. Browser globals apply to app code; `scripts/**/*.js` also gets Node globals.
- `react/prop-types` and `react/no-unknown-property` are disabled. `react-refresh/only-export-components` warns, with `allowConstantExport: true`.

## Entrypoints

- `index.html` loads `src/main.jsx` and sets the initial theme at `/themes/lara-dark-purple/theme.css`.
- `src/main.jsx` mounts the app into `#root`, wraps `<App />` with `PrimeReactProvider`, and imports `i18n.js`, `index.css`, primeicons, and primeflex.

## Routing

- `src/App.jsx` uses Wouter. `/` renders the 3D library on `medium` and `high` device tiers; `src/hooks/useDevicePerformance.js` drives the redirect to `/2d` on `low` and `minimal`. `/?force=3d` bypasses this redirect, but still requires WebGL to render. A valid `variant` query is preserved on redirect.
- `/2d` renders the 2D homepage. For a repeatable background, use `/2d?variant=actual` (scroll-path astronaut) or `/2d?variant=library` (library backdrop); `/2d` picks one at random on mount.
- `src/components/pages/index.jsx` registers the six 3D destinations at `/page/${item.relativeUrl}`. Keep the route slugs aligned with the book metadata in `src/data/pages.js`; the projector's **3D Version** button navigates to `/page/${page.relativeUrl}/`.
- Auxiliary routes: `/test/` and `/test/:id` render `src/components/pages/Test/Test.jsx`; `/old/` renders `src/components/pages/OldBackground/Background.jsx`. Unmatched routes show `404: No such page!`.

## Homepage implementations

- **2D**: `src/components/pages/HomePage2D/HomePage2D.jsx` composes Hero, About, Skills, Projects, and Contact sections. Only the background changes between variants; see `ScrollPathAstronaut.jsx` and `LibraryBackground.jsx` in that directory. The Hero links to `#about` and `/?force=3d`.
- **3D library**: `src/components/pages/HomePage/index.jsx` mounts the R3F canvas with Drei `PresentationControls`. In the same directory, `Library.jsx` loads the room, `Scene.jsx` places the About Me, Skills, and Contacts books on the left and project books on the right, and `Board.jsx` implements the projector screen. Clicking a book updates `src/context/homepage/store.js`, moves the camera to the board, and shows the localized preview, with an image or external link when provided. **Back** returns to the shelves; **3D Version** opens the book's scene.

## 3D destinations

All six destinations use `src/components/three/ShowRoom/Player.jsx`: the shared Ecctrl player is rendered as `/models/shared/spaceship.glb`. This is a ground-based controller that can run and jump, not a free-flight vehicle. Use WASD or the arrow keys to move, Shift to run, and Space to jump. Click the canvas to capture the mouse for camera control and press Esc to release it. On devices with a coarse pointer, `src/components/pages/shared/Mobile.jsx` mounts Ecctrl's joystick and Jump button. The shared player reads their input stores alongside the keyboard. Touch-drag rotates the camera without pointer lock; the terminal starts collapsed on phone scenes to leave the canvas clear.

Keep Rapier's default fixed timestep in these scenes: variable steps let the player tunnel through the floor when rendering was slow.

`src/components/layout/Navigation/CosmicObjectPhysics/CosmicObjectPhysics.jsx` handles collision-triggered navigation through the labeled portals. Each destination has a Home portal (to `/`, subject to device routing); the table lists the other in-scene portals.

| Route | Scene source | Layout and interactions | Other portals |
| --- | --- | --- | --- |
| `/page/about-me` | [`AboutMe.jsx`](src/components/pages/AboutMe/AboutMe.jsx) | Silver-and-gold nebula with a raised bio, flanking Vim monitors, and oversized `JUNIOR` text in front of goal-themed monitors. The text and monitors can be bumped. | Contacts, Skills |
| `/page/skills` | [`Skills.jsx`](src/components/pages/Skills/Skills.jsx) | Nebula-backed graph of physics-driven skill spheres: frontend left, backend and databases right, GraphQL and REST API in the middle. Nodes react to hover and collisions; dashes animate along the links. | Contacts, About Me |
| `/page/contacts` | [`Contact.jsx`](src/components/pages/Contacts/Contact.jsx) | `venere.hdr` backdrop with large 3D labels for LinkedIn, GitHub, and email, plus two monitors. LinkedIn and GitHub open in new tabs; email has no `mailto:` action. | Skills, About Me |
| `/page/project-memories` | [`Memories.jsx`](src/components/pages/Projects/Memories.jsx) | Multi-nebula gallery: Index and Home displays flank the near area, with Sign-in and Profile farther back. | Skills, About Me |
| `/page/project-wordlesolver` | [`WordleSolver.jsx`](src/components/pages/Projects/WordleSolver.jsx) | `trantor.hdr` gallery: Solver left, Main right, and Results farther back. These are screenshots, not a playable solver. | Skills, About Me |
| `/page/project-resume` | [`Resume.jsx`](src/components/pages/Projects/Resume.jsx) | Red-planet gallery: Carousel left, Chaos right, and Frame farther back. | Skills, About Me |

The three project galleries use `src/components/three/ShowRoom/Figure.jsx` for hover-reactive screenshot displays without a click action.

## State

- State lives in Zustand stores under `src/context/<name>/store.js`.
- `src/context/mode/store.js` exports `useStore` using `persist` with key `"mode"`, default `caosMode: true`, and actions `switchMode` and `updateMode`.
- `src/components/layout/Overlay/Overlay.jsx` renders `SiteControls`, `Terminal`, and `Footer`. `SiteControls` contains the 2D/3D selector, language picker, and theme toggle.

## i18n

- `src/i18n.js` uses `i18next`, `react-i18next`, `i18next-http-backend`, and `i18next-browser-languagedetector`.
- `fallbackLng` is `["en", "it", "es", "dev"]`.
- Translation files are loaded from `public/locales/{en,es,it}/`.
- Book previews use the `stringLocalize` keys from `src/data/pages.js` in the `pages` namespace.

## Assets

- Vite copies `public/` to the build output as-is. Reference these files with site-root URLs (for example, `public/fonts/Orbitron_Bold.woff` is `/fonts/Orbitron_Bold.woff`), not imports from `public/`.
- Use `public/fonts/` for standalone fonts, `public/models/homepage/` for library models, and `public/models/shared/` for models reused across scenes. Images in `public/img/` are grouped by use: `homepage/`, `projects/`, `controls/`, and `environments/`.
- Keep `public/_redirects` at the deployment root and theme fonts next to their CSS under `public/themes/`. The default theme is `lara-dark-purple/theme.css`; locale files remain under `public/locales/`.
- Vite treats imported `**/*.hdr` files (under `src/assets/textures/`) as assets via `assetsInclude`.
- `primeicons` and `primeflex` CSS are imported from `node_modules` in `src/main.jsx`.

## Deploy

- `package.json` declares `homepage: "https://RevenBot.github.io"`.
- Deploy to GitHub Pages with `npm run deploy`, which builds `dist` and pushes it with `gh-pages -d dist`.
- CI in `.github/workflows/main.yml` uses Node 22 and `npm ci`; see the build and browser checks above.
- Docker uses Node 22 to build, then `nginx:alpine` to serve `dist` with `nginx.conf` providing a single-page fallback via `try_files $uri /index.html`.
