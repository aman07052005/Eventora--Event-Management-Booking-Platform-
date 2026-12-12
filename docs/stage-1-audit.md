# Eventora Stage 1 Repository Audit

## Scope

Reviewed the React/Vite client, Express routes/controllers/middleware, Mongoose models, seed script, authentication and OTP flow, booking approval/cancellation, payment result pages, dashboards, README/setup instructions, and Postman collection. No real environment files or credentials were opened or printed.

## Findings

### Resolved

- The old `server/seed.js` deleted every user, event, and booking collection, created shared demo accounts with a known password, and generated random bookings. It has been replaced by a demo-only, stable upsert seed that preserves existing records and seat availability.
- Booking capacity was only decremented during organizer approval. Simultaneous pending requests could exceed capacity. A seat is now atomically reserved when a valid OTP booking request is created; organizer approval no longer decrements it again. Cancellation restores the reserved seat once, bounded by event capacity.
- Booking approval accepted arbitrary `paymentStatus` values and could approve cancelled requests. It now accepts only pending bookings and the `paid`/`not_paid` values already used by the app. Those values remain manual organizer bookkeeping, not payment-provider results.
- Event creation lacked backend input validation. Event updates accepted arbitrary request properties, including inventory fields. Creation now validates required fields, dates, capacity and prices; updates use an allowlist and preserve the number of already reserved places.
- Event search used raw user input as a regular expression. Search now escapes regex metacharacters and caps query length; it searches titles and locations.
- Registration did not validate name, email, or password server-side. Basic bounds and format checks now run on the API; public registration continues to assign the `user` role explicitly.
- The backend could start without a JWT secret and silently fail later on token operations. Startup now requires `JWT_SECRET`, and the HTTP listener starts only after MongoDB connects.
- The payment result pages claimed successful/failed real financial transactions despite there being no payment provider integration. Their copy now states that no payment is processed.
- Client API calls were hardcoded to localhost and Vite had no API proxy. Calls now use `VITE_API_URL` when supplied and the development server proxies `/api` to localhost:5000.
- Frontend lint was configured but ESLint was missing. ESLint and the React plugin plus a config are now included.

### Remaining limitations

- The app uses bearer tokens in `localStorage`. A script injection could access them; migrating auth to secure HttpOnly cookies would require a broader API and CSRF design change.
- Booking-confirmation email failures are logged without undoing an organizer’s approval. OTP delivery errors now return an error response. OTP records expire after five minutes by MongoDB TTL; an email provider and delivery monitoring still need production setup.
- Existing pending bookings created before this change did not reserve inventory. No automatic inventory migration was run. Review those records before reusing an existing database.
- Event deletion can leave historical bookings with a missing populated event reference. The user dashboard handles missing event details, and booking confirmation now rejects deleted events.
- The existing admin dashboard totals are derived from organizer-entered `paymentStatus`; they do not represent verified transactions. A comprehensive dashboard redesign and analytics are out of Stage 1 scope.
- Payment routes remain for compatibility, but they no longer imply money moved.
- No browser automation or browser preview tool is available in this environment. Responsive layouts were implemented from CSS breakpoints but not visually inspected at the requested device sizes.
- Image URLs use a compact set of Unsplash image IDs with responsive transformation parameters. Remote image availability and license terms were not independently verified in a browser; verify them before public launch.

## Dependency audit

The frontend initially reported 21 advisories after adding the lint toolchain. A normal, non-forced `npm audit fix` updated compatible locked dependencies and reduced this to 9: 7 moderate and 2 high, with no critical findings. Remaining frontend paths are Vite 5/esbuild, React Router 6, and ESLint 8 transitive cache/glob packages. Npm only offered fixes for Vite and React Router through major upgrades (Vite 8 and React Router 7); no forced framework migration was applied.

The server initially reported 3 critical, 5 high, and 3 moderate advisories. Mongoose was updated from 8 to 9 to use its patched MongoDB driver, and Nodemailer from 6 to 10 to address its high-severity advisories. This is compatible with the requested Node 24 runtime; the application does not use Mongoose middleware or Nodemailer APIs removed in those upgrades. An explicit `qs` override at 6.17.2 removes the remaining production dependency finding. The final server audit reports 2 moderate advisories under the development-only `nodemon` → `minimatch` dependency; npm’s fixed minimatch major is outside nodemon’s declared range. No critical/high server advisories remain.

No `--force` audit fix was used. Regenerate reports with `npm audit` in `client/` and `server/`.

## Payment assessment

There is no payment SDK, provider API, webhook, payment intent, or server-side transaction verification in the repository. The booking flow stores a manually selected `paid` or `not_paid` label when an admin approves a request. It is not an online financial transaction.

## Verification record

- Runtime observed: Node.js 24.14.1, npm 11.12.1.
- Baseline build before edits: Vite/esbuild could not read the config because the sandbox denied access to the parent path. After approved toolchain access, the production build passed.
- Frontend lint: passed after ignoring generated `dist/` and removing lint errors.
- Backend JavaScript syntax checks: passed for server, seed, and modified controllers.
- Demo dataset offline validation: passed (50 unique records, 10 categories, 5 each).
- Database startup/seed: not run. The seed is deliberately gated and no dedicated `eventora_demo` database was configured for this turn.
- Browser/responsive inspection: unavailable; no browser automation tool was present.
- Postman collection: existing examples remain compatible for basic event and booking endpoints. It does not document the safe demo seed, URL filter set, or payment-provider absence.
