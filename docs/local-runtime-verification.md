# Local runtime verification

Date: 2026-12-12 (Asia/Kolkata)

## Environment and database

- Branch: `eventora-enhancement`. Existing uncommitted Stage 1/2 work was preserved.
- Runtime: Node.js 24.14.1; MongoDB 8.2.6.
- Docker CLI is installed, but Docker Desktop and its daemon are unavailable in this environment. The existing Windows MongoDB service on port 27017 was left untouched.
- For this verification run, a separate authenticated MongoDB process was started on `127.0.0.1:27018`, with its persistent data under the ignored workspace directory `.local/eventora-mongo-data`. The listener is loopback-only. The app uses a database-scoped `readWrite` user; a separate local root user initializes and shuts it down. No replica set is required by Eventora's single-document booking and inventory operations.
- This is a local native MongoDB fallback, not a Docker container or Docker named volume. The database, build, API, and integration checks completed; using Docker remains an environment-specific difference.
- `server/.env` was created only after verifying it did not exist. Strong random MongoDB, JWT, and test-account secrets are stored there and ignored by Git. No secret values are included in this report. `git check-ignore server/.env` confirms it is ignored.
- OTP and booking mail use a development-only `.eml` file spool under ignored `server/.local-mail/`. OTP verification remains enabled. No mail is sent externally; synthetic `@example.test` accounts are explicitly skipped.

## Database verification

Actual managed collection counts: **100 events, 120 synthetic users, 500 bookings, and 478 issued tickets**. The isolated database has 123 users total: the 120 disabled synthetic users, two local test accounts, and one pre-existing attendee account. That attendee account was preserved.

Verified from MongoDB: 20 categories with five events each; event states of 75 upcoming/bookable, 10 sold out, and 15 completed; booking states of 350 confirmed, 100 pending, and 50 cancelled; unique managed identifiers; valid event/user references; quantities from 1 through 10; amount = ticket price × quantity; booking date before event date; and consistent, non-overbooked seat inventory.

The seed was run a second time. It matched all 500 managed bookings, inserted zero, and a SHA-256 signature over managed event dates/states/inventory, user IDs, and booking IDs/dates/states/amounts was unchanged.

After HTTP integration tests, temporary events, their tickets and bookings, OTP records, and a temporary attendee were removed. Final read-only count check: 100 events (all managed), 123 users, 500 bookings, 478 tickets, and zero tickets without an event or booking reference. No integration event fixtures remained.

## Build and test results

- Client ESLint: passed.
- Event filter regression test: passed against all 100 records.
- Backend lifecycle tests: 8 passed.
- Stage 3 database-backed tests: passed ticket issuance/idempotency, owner scope, QR generation, authorized PDF, wrong-event rejection, concurrent check-in, cancellation revocation, wishlist/waitlist deduplication, and CSV formula escaping.
- Dataset validator and MongoDB-backed dataset verifier: passed.
- Server JavaScript syntax checks: passed (19 files).
- Frontend production build: passed with Vite 6.4.6; output was written to ignored `client/dist/`.
- HTTP integration: passed for local authentication, user/admin authorization, all 100 public events, all 100 SVG cover responses, event discovery route, admin/user dashboard APIs, confirmed booking metrics, quantity reservation, approval, rejection, ownership enforcement, cancellation and duplicate cancellation, seat restoration, concurrent final-seat booking, delete protection for event history, admin date-filtered analytics, and cleanup of tickets for temporary integration events.
- Client dependency audit: zero high/critical, five moderate in the ESLint development toolchain.
- Server dependency audit: zero high/critical, two moderate through Nodemon/Minimatch development dependencies.
- `git diff --check`: passed.

## Visual review

- Captured local screenshots using headless Chrome: home, event discovery, login, registration, event detail, user overview and bookings, and admin overview/events/bookings/attendees/calendar. The ignored workspace directory `.local/screenshots/` holds the review captures. A 375 px headless screenshot was also reviewed; its host image is cropped relative to CSS viewport sizing, so the mobile layout was separately checked at a 360 px CSS viewport in an iframe.
- Reviewed the home, event listing, event detail, admin overview/events, and user overview at desktop or mobile sizes. The actual mobile viewport review confirmed the home hero and filter controls wrap within the viewport. A prior cropped desktop capture looked clipped; it was replaced with true mobile emulation.
- Removed the duplicated visual event title from fictional demo SVG covers while keeping a semantic page heading. The refreshed production build and filter regression passed after the layout changes.
- Latest client build and lint passed after additional small-screen wrapping fixes to the hero and category cards.
- These are local review artifacts and are intentionally excluded from Git.

## Local access

- Frontend: http://127.0.0.1:5173/
- API health: http://127.0.0.1:5000/api/health
- MongoDB: `127.0.0.1:27018/eventora_demo` (authenticated; database-scoped application user)
- Local admin email: `local-admin@eventora.local`
- Local attendee email: `local-user@eventora.local`
- Passwords are in the ignored `server/.env` fields `LOCAL_TEST_ADMIN_PASSWORD` and `LOCAL_TEST_USER_PASSWORD`. They are randomly generated and were not printed.
- One-time booking/registration codes sent during local development are written as `.eml` files in `server/.local-mail/`; open the newest message locally. Do not copy its code into logs or shared reports.

## Start and stop

Run commands from the stated directories in separate terminals.

```powershell
# Repository root: isolated local MongoDB process
npm.cmd run db:start --prefix server

# server/: initialize auth users (first setup only), then seed / provision as needed
npm.cmd run db:init-users
npm.cmd run seed:demo
npm.cmd run accounts:local
npm.cmd run dev

# client/: Vite development server
npm.cmd run dev -- --host 127.0.0.1
```

To stop the client and API, press Ctrl+C in their respective terminals. To stop only this isolated MongoDB instance, run `npm.cmd run db:stop` from `server/`. The existing MongoDB service on port 27017 is not affected.

## Readiness

Stage 3 implementation and local verification are complete for the listed scope: responsive discovery, ticketing, wishlist/waitlist, admin check-in/export, and isolated demos. Camera-based QR scanning is not implemented; check-in uses a ticket reference. Demo-issued tickets and demo admin check-in are simulated. The MongoDB runtime used an isolated native process because Docker Desktop's daemon is unavailable; verify container-specific deployment behavior in an environment with Docker before relying on it.

## Stage 4 production and Docker verification

The Docker-unavailable status above records the earlier Stage 3 verification. Docker Desktop was available for Stage 4. Its `desktop-linux` context was used; older stopped containers from other projects were inspected and left untouched. Stage 4 created only the `eventora-stage4` Compose project, its `eventora-stage4-net` network, and the persistent `eventora-stage4-demo-data` volume. The test DB is exposed only as `127.0.0.1:27019`; host MongoDB services on 27017 and 27018 were not used by the container stack.

- Production image `eventora:stage4-local` built successfully from the root multi-stage Dockerfile. The final image is **288,539,493 bytes (about 275.2 MiB)** and runs as `node`.
- The web container and MongoDB test container both reported `healthy`. The local production URL is **http://127.0.0.1:8088/** and readiness is **http://127.0.0.1:8088/api/health**. Compose maps only loopback ports.
- The persistent container DB contains the managed demo baseline: 100 fictional events across 20 categories, 120 synthetic users, 500 fictional bookings, and 478 eligible issued tickets. Booking quantities and event inventory are consistent; event, booking, and ticket references validate. A read-only check of the existing local database returned the same managed counts; it was not copied to Docker or cloud.
- Production runtime checks passed: readiness, API 404 precedence, direct SPA navigation, SVG MIME/serving, registration disabled without verified email, CORS/security headers, isolated visitor sessions, demo PDF owner scope, simulated admin check-in/duplicate prevention, fictional CSV, rejection of demo tokens by real endpoints, expired sessions, and unchanged baseline booking/ticket counts.
- Authenticated production API lifecycle checks passed in the isolated Docker DB for eligible ticket issuance, idempotency, ownership, wrong-event rejection, concurrent atomic check-in, PDF authorization/signature, wishlist/waitlist deduplication, OTP attempt limits, CSV formula protection, and cancellation invalidation. Temporary QA records were removed.
- Headless Chrome reviewed the homepage, event discovery, category/city filters, event detail, sign-in, registration, demo selection, user/admin demo workspaces, payment explanation pages, user dashboard/passport/QR pass, and admin dashboard/check-in. Desktop was 1440 px; mobile was 390 px. All 100 event cover SVGs decoded successfully. A real 390 px dashboard overflow was fixed in the shared responsive shell; the rebuilt production UI now has no horizontal document overflow on the user or admin dashboard. Screenshots remain in ignored `.local/screenshots/stage4/`.
- Client and server production-only dependency audits report zero vulnerabilities. Full-tree audits report five moderate client ESLint toolchain findings and two moderate server Nodemon/Minimatch findings; all are development-only. No forced breaking dependency upgrade was applied.
- Client lint/build, filter regression (100 records), server tests (12), dataset validation, Stage 3 DB integration (12 checks), HTTP integration, Stage 4 config/app tests (4), and Docker production runtime (15 checks) passed. `git diff --check` passed. The Docker production stage's `npm ci --omit=dev` also reported zero vulnerabilities.

Atlas configuration and cloud seeding were not run: no Atlas credentials were configured and no cloud resource was created. No real email was sent. Create the dedicated Atlas database and add Render's outbound IP ranges before using the documented explicit seed command. No commit, push, or public deployment was made.

To repeat local Docker startup and shutdown, use the exact commands in [deployment guide](deployment-guide.md). The Docker daemon is expected to be running for these commands.
