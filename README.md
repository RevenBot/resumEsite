# Resumé site

A portfolio with a scrollable 2D résumé and an interactive 3D library that leads to six explorable scenes.

- [Setup](#setup)
- [Explore the portfolio](#explore-the-portfolio)
- [3D scene map](#3d-scene-map)
- [Technologies](#technologies)
- [Project status](#project-status)

## Technologies
Project is created with:
* React version: ^19.2.8
* Vite version: ^8.2.1
* React-Three-Fiber version: ^9.7.0
* @react-three/drei version: ^10.7.8
* @react-three/rapier version: ^2.2.0
* @react-three/uikit version: ^1.0.75
* ecctrl version: ^2.0.0
* three version: ^0.185.1
* Zustand version: 5.0.4
* i18next version: ^26.3.6
* react-i18next version: ^17.0.0
* i18next-browser-languagedetector version: ^8.0.5
* i18next-http-backend version: ^4.0.1
* PrimeReact version: ^10.5.1
* primeflex version: ^3.3.1
* primeicons version: ^6.0.1
* Wouter version: ^3.1.0

## Setup

From the cloned repository, using Node.js 22:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. WebGL is required for the 3D views.

## Explore the portfolio

| Entry point | What you’ll see | Source |
| --- | --- | --- |
| `/` or `/?force=3d` | The 3D library. `/` falls back to 2D on devices classified as low or minimal; `/?force=3d` skips that fallback. | [`src/components/pages/HomePage/`](src/components/pages/HomePage/) |
| `/2d` | Scroll through About, Skills, Projects, and Contact. Add `?variant=actual` for the scroll-path astronaut or `?variant=library` for the library backdrop. Without a variant, the page chooses one when it opens. | [`src/components/pages/HomePage2D/`](src/components/pages/HomePage2D/) |

**In the library:** Drag to look around. The shelves hold portfolio topics on the left and projects on the right. Click a book to move the camera to the projector screen and read its preview. Choose **Back** to return to the shelves or **3D Version** to enter that book’s scene. Some previews also offer an external link.

**Inside a scene:** You control the spaceship-shaped avatar. Use **WASD** or the **arrow keys** to move, **Shift** to run, and **Space** to jump. Click the scene to look around with the mouse; press **Esc** to release it. On a phone, use the lower-left joystick to move, the **Jump** button on the lower right, and drag the scene to look around in either orientation. Move into a labeled portal to navigate to its destination. The toolbar also lets you switch between 2D and 3D, change language, and toggle the theme.

## 3D scene map

| Route | What to look for | Source |
| --- | --- | --- |
| `/page/about-me` | A raised bio between pairs of Vim monitors; farther back, bump the oversized `JUNIOR` text near the goal-themed displays. | [`AboutMe.jsx`](src/components/pages/AboutMe/AboutMe.jsx) |
| `/page/skills` | A graph of floating skill spheres, with frontend on the left, backend and databases on the right, and APIs linking them. | [`Skills.jsx`](src/components/pages/Skills/Skills.jsx) |
| `/page/contacts` | Large 3D contact labels and two themed monitors. Click LinkedIn or GitHub to open the corresponding profile. | [`Contact.jsx`](src/components/pages/Contacts/Contact.jsx) |
| `/page/project-memories` | A nebula gallery with Index and Home near the front, then Sign-in and Profile displays farther back. | [`Memories.jsx`](src/components/pages/Projects/Memories.jsx) |
| `/page/project-wordlesolver` | Solver and Main displays flank the room, with Results farther back. | [`WordleSolver.jsx`](src/components/pages/Projects/WordleSolver.jsx) |
| `/page/project-resume` | A red-planet gallery with Carousel on the left, Chaos on the right, and Frame farther back. | [`Resume.jsx`](src/components/pages/Projects/Resume.jsx) |

The three project scenes are screenshot galleries: the frames react when hovered, but the projects don’t run inside the scenes. See [`AGENTS.md`](AGENTS.md) for the routing, navigation, and implementation details.

## Project status

In progress. Feedback is welcome.

