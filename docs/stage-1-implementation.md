# Eventora Stage 1 Implementation

## Frontend

- Added Eventora’s navy, violet, lavender, slate, and white visual system with clear focus states, reduced-motion support, responsive layouts, and reusable event cards/footer.
- Rebuilt the homepage around backend event data with an editorial search hero, all 10 category links, upcoming events, free listings, and city links derived from current records.
- Added `/events` discovery with URL query filters for title/location search, category, city, date, price bounds, free/availability toggles, and upcoming/price sorting. Includes result count, loading skeletons, retry, empty state, and load-more pagination.
- Rebuilt event details with organizer, venue/date, occupancy, booking summary, sold-out/completed handling, related events, sharing, and downloadable ICS calendar entries.
- Updated login/registration forms with accessible labels, password visibility, OTP guidance, and validation constraints. Existing OTP and role checks remain in use.
- Updated payment result copy to accurately describe the manual demo booking flow.
- Added environment-based API URL and Vite development proxy.

## Backend and seed

- Added registration, event, booking, search, and authorization input checks. Booking capacity is reserved atomically at request creation and released once on cancellation.
- Added `/api/health`, required a JWT secret, and made server listening wait for a successful MongoDB connection.
- Replaced the destructive legacy seed with a stable, demo-database-only 50-record upsert seed.
- Added ESLint and React plugin configuration. Updated lockfiles with compatible non-forced fixes, moved Mongoose to 9 and Nodemailer to 10 for security advisories, and overrode `qs` to a patched compatible release. The server audit now has two moderate development-only nodemon/minimatch advisories; the client has seven moderate and two high advisories requiring future Vite/React Router major upgrades.

## Local startup

From the repository root, first install dependencies:

```powershell
npm.cmd run install:all
```

Configure `server/.env` with `MONGO_URI`, `JWT_SECRET`, `EMAIL_USER`, `EMAIL_PASS`, `PORT`, and `CLIENT_ORIGIN` as needed. Start the development servers:

```powershell
npm.cmd run dev
```

The API defaults to port 5000 and Vite to port 5173. For separate terminals use `npm.cmd run dev:server` and `npm.cmd run dev:client`.

Run lint/build with `npm.cmd run lint` and `npm.cmd run build` from the root. Validate the demo records with `node server/seed.js --validate`; see `docs/demo-dataset.md` for the exact gated database seed command.
