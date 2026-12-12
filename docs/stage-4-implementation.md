# Eventora Stage 4 implementation

Date: 2026-12-12 (Asia/Kolkata)

## Production application

- Express validates the production `PORT`, `MONGO_URI`, strong `JWT_SECRET`, HTTPS `APP_ORIGIN`, demo TTL/rate controls, and OTP cooldown before listening. It binds to `0.0.0.0`, starts only after MongoDB connects, uses a small Atlas-friendly connection pool, and drains HTTP/MongoDB on `SIGTERM`/`SIGINT`.
- `/api/health` is a readiness check: `200 {"status":"ok"}` only while Mongoose is connected, otherwise `503 {"status":"unavailable"}`. API routes take precedence, unknown `/api/*` paths return JSON 404, Express serves the Vite build and static SVG covers, and all other frontend paths use the React Router fallback.
- Production responses use Helmet security headers and a same-origin CSP for bundled scripts/styles, local/data images and charts. Express JSON bodies are limited to 64 KiB; API, sign-in, registration, OTP, and demo-session routes have request limits. Render proxy trust is set to one proxy hop.
- Bearer tokens remain in the browser's existing local-storage flow. The app does not authenticate with cookies, so CSRF cookies, `SameSite`, and cookie-based CSRF middleware do not apply. The CSP reduces script injection exposure; an eventual move to cookies would require a CSRF design.
- Authentication tokens expire after 12 hours by default. OTPs expire after five minutes, allow five guesses, and have a default 60-second resend cooldown. Registration and email OTP booking return a clear `503` until a verified production sender is configured.

## Container and local integration

The root Dockerfile uses Node 24 Alpine build stages, `npm ci` against each committed lockfile, compiles the React client, installs backend production dependencies only, copies the local SVG covers in the compiled client, and runs Express as the unprivileged `node` user. PDFKit's packaged core fonts are included with its production dependency. The container starts Node directly so Render's termination signal reaches the server.

`compose.yaml` is a local production-mode verification stack. It creates a uniquely named Eventora network and persistent volume, initializes a database-scoped MongoDB `readWrite` user, binds the web service only to loopback port 8088, and exposes its isolated MongoDB only on loopback port 27019 for the owner's seed command. Existing Windows MongoDB services on 27017/27018 and other Docker projects are not referenced. Its generated environment is under ignored `.local/` and the database is never seeded on app startup.

The completed Docker build, image size, health, production-route checks, image delivery, demos, responsive browser inspection, and document endpoints are recorded in [local runtime verification](local-runtime-verification.md).

## MongoDB Atlas and safe data

Mongoose accepts normal Atlas `mongodb+srv://` URIs with TLS; no TLS bypass is set. Application connections use `maxPoolSize: 10`, `minPoolSize: 0`, and a 30-second idle timeout. The cloud seed is an explicit local-owner command. It loads the separate ignored `server/.env.cloud-seed`, requires a credentialed Atlas SRV host and `/eventora_demo`, checks the connected database name, and asks for two typed confirmations before inserting the fictional baseline. It upserts the 100 events, 120 disabled synthetic users, 500 deterministic bookings, and one ticket per eligible confirmed seat. It never imports local accounts or local database rows. There is no seed/reset work on server startup.

## Email and limitations

The development file spool remains development-only. Production email uses Brevo's HTTPS API through Node's built-in `fetch`; it requires `EMAIL_PROVIDER=brevo`, `BREVO_API_KEY`, `EMAIL_FROM`, and the owner's explicit `EMAIL_FROM_VERIFIED=true` after sender verification. No emails were sent during this implementation. Demo sessions do not call the email module, and `@example.test` records are skipped.

Render Blueprint configuration is in `render.yaml`; public deployment and cloud database creation/seeding remain owner actions. Render free web services sleep after idle time, have ephemeral local storage, can restart, and do not provide shell/one-off jobs. Eventora relies on Atlas for persistence and does not use keep-alive requests. Free tier is appropriate for a portfolio demo, not a production availability commitment. See [deployment guide](deployment-guide.md) and [production security](production-security.md).

## Not included

No public deployment, external cloud resource, Atlas configuration, live mail test, real payment processing, camera scanner, Kubernetes setup, or Git commit/push was performed. Demo ticket/check-in actions remain clearly simulated. See Stage 3 and [demo security](demo-security.md) for those scope details.

## Final verification outcome

The production Docker image was built and run locally against the dedicated persistent Stage 4 test database. The final image is 288,539,493 bytes and the two Compose services were healthy. The same-origin site is available at `http://127.0.0.1:8088/` while the stack is running. The isolated baseline is 100 events, 20 categories, 120 synthetic users, 500 fictional bookings, and 478 eligible tickets. The existing local database was checked independently and was not copied.

Headless Chrome inspected the public routes, demo entry/workspaces, event detail, user dashboard/passport/QR pass, and admin dashboard/check-in at 1440 px and 390 px. It decoded all 100 covers. That review found and fixed a mobile dashboard grid overflow; both authenticated dashboards now remain within the mobile viewport. Client/server production dependency audits reported zero vulnerabilities. Full audits retain moderate development-tooling findings (client ESLint and server Nodemon/Minimatch); no breaking force upgrade was applied. Lint, builds, lifecycle, dataset, HTTP, Stage 3 database, Stage 4 config/app, and production Docker security/runtime checks passed. See the verification record for the exact test list and cloud/deployment work that remains owner-authorized.
