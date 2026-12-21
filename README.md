# Turtlelime portfolio

Run `npm ci` after a fresh checkout, then `npm run build` and `npm start`. Open [the local preview](http://127.0.0.1:3217/). An HTTP server is required for extensionless URLs and video playback.

## Updating the site

- Edit the identity, services, Meet Tully copy, and contact links in `site/index.html`.
- Edit projects in `site/content/projects.js`. The featured flag controls the Home selection. Each gallery accepts a list of images or videos.
- Update the Journal in `site/content/lab.js`. The width and height describe each image in pixels.
- Run `npm run build` to refresh the direct page URLs from the homepage template and verify media. The server serves only `site/`.
- The original GSAP transitions, fonts and interface sounds live in `site/script.js`, `site/styles.css`, `site/assets/`, `site/vendor/` and `site/fonts/`. The silent background and poster are in `site/assets/turtle.mp4` and `site/assets/turtle.jpg`. Turtlelime artwork lives in `site/media/`.

The preview discards analytics events.

## Folder structure

- `site/` — Static web root served by `server.mjs` (`index.html`, `works.html`, `info.html`, `journal.html`, `work/*.html`, `styles.css`, `script.js`, `content/`, `assets/`, `fonts/`, `media/`, `vendor/gsap/`).
- `source-assets/` — Raw project (`projects/gemeora`, `limeora`, `tullypop`, `turvea-studio`) and journal (`journal/`) source media.
- `archive/nextjs-components/` — Preserved UI components (`HeroSection.tsx`, `Navbar.tsx`) from the earlier Next.js prototype.
- `server.mjs` — Local Node HTTP static server powered by `sirv`.
- `verify.mjs` — Generates route HTML pages from `site/index.html` and verifies media files.
