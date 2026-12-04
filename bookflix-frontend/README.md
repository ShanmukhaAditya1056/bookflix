# Bookflix frontend

React, Vite, TypeScript, Tailwind CSS, React Router, and TanStack Query.

```sh
npm ci
npm run dev
```

Open http://localhost:5173. The frontend uses the live Spring Boot API at http://localhost:8080 by default. Copy `.env.example` to `.env.local` and set `VITE_API_BASE_URL` if Spring Boot runs on another port. If the frontend origin changes, include it in the backend's CORS configuration. Start the backend using the [backend setup](../bookflix-backend/README.md) and refer to the [REST contract](../docs/api/contracts.md) for expected responses.

The frontend keeps the bearer token in session storage for the configured API URL and asks the user to sign in again on expiry or an authenticated `401`. If the recommendation service is unavailable, the API can return catalog-based picks and their reasons. If the API itself is unreachable, the frontend shows connection and retry states.

## Visual design

- **Intro:** plays once per browser session (`sessionStorage` key `bookflix.intro.seen`). Its progress bar tracks real work (fonts, trending books, genres, the 3D chunk) and it never waits longer than about 4.5 seconds. It can be skipped with the button or Escape. Reduced motion turns it into a short fade.
- **Hero:** Three.js through React Three Fiber draws a 3D hardcover of the featured book over a GLSL marbled-endpaper shader (`src/features/hero`). The chunk is lazy-loaded, pauses when off screen, holds still for reduced motion, and falls back to a CSS background if WebGL is unavailable. The 3D book is hidden below 768px.
- **Motion:** GSAP runs the intro and the hero entrance. Lenis smooths wheel scrolling and turns off for reduced motion.
- **Covers:** books without cover art are drawn as cloth-bound covers. `src/lib/cloth.ts` supplies the colours for both the CSS covers and the 3D book.

## Optional development demo

Run `npm run dev:demo` to try the public-domain seed catalog without a backend. This mode stores activity in the current browser. Use a fictional email and throwaway password to register, or sign in as the demo administrator with `admin@example.test` and `bookflix-demo`. Production builds always use the live API.

## Checks

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

For static hosting, serve `dist/` and rewrite app routes to `index.html`. Configure the public API URL at build time.
