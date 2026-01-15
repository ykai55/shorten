# AGENTS.md

## Project overview
- Node/Express URL shortener with a static frontend in `public/`.
- Frontend uses React bundled with webpack to `public/app.js`.

## Commands
- Install deps: `npm install`
- Build frontend bundle: `npm run build`
- Run server: `npm start`

## Code conventions
- Keep UI markup structure and copy consistent with existing design.
- Avoid introducing server-side QR generation; QR codes are generated in-browser.
- Prefer small, focused changes and follow existing styles.

## Files of interest
- `public/app.jsx`: React UI + QR generation
- `public/main.jsx`: React entry
- `public/index.html`: app root
- `public/styles.css`: styling
- `server.js`: API + static hosting
