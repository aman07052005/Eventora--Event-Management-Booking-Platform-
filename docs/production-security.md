# Production security review

## Configuration and startup

- Production startup requires a valid `MONGO_URI`, a 32-character-minimum `JWT_SECRET`, numeric port, and one exact HTTPS `APP_ORIGIN`. Local HTTP is accepted only for loopback container testing. Missing/invalid configuration exits before binding.
- The connection string is parsed but never logged. Mongoose connects with a 10-second selection timeout, `maxPoolSize: 10`, `minPoolSize: 0`, `maxIdleTimeMS: 30000`, and `socketTimeoutMS: 45000`. The service waits for the connection before listening.
- The app listens on `0.0.0.0:$PORT`. Render proxy trust is one hop; local development trusts no proxies. SIGTERM/SIGINT stop accepting HTTP, close connections, and disconnect Mongoose.
- Health reports only `ok` or `unavailable`, based on MongoDB readiness. Error responses do not serialize exception stacks or database objects. Startup logs only the application environment/port and safe error category/code.

## Request and browser protections

- Helmet provides security headers with an allowlist CSP: bundled same-origin scripts, same-origin/inline styles for React chart styling, local/data/blob images, same-origin API connections, no objects, no framing, and same-origin form actions. `X-Powered-By` is disabled. Event SVG and PDF endpoints remain same-origin.
- JSON request bodies have a 64 KiB limit. A process-local API limiter caps general volume; separate process-local limits cover registration, login, OTP checks, booking OTP sends, and the existing demo-session start cap. The current one-process Render configuration is the design boundary. Multi-instance deployment would require shared rate-limit state and is not configured.
- Production CORS permits only `APP_ORIGIN`; same-origin clients need no CORS exception. Development keeps its Vite origin proxy. No Vite variable contains `MONGO_URI`, email keys, or JWT secrets; the production client API base is relative `/api`.
- Authentication uses bearer JWTs in local storage and sends them in `Authorization`. There are no auth cookies or cookie-based sessions, so ambient-cookie CSRF controls do not apply. If auth moves to cookies, require `HttpOnly`, `Secure`, suitable `SameSite`, short expiry, and CSRF tokens before shipping that change.
- Express API routes run before static delivery. Unknown API paths are JSON 404s; only non-API browser routes receive the React SPA entry point. Hashed Vite assets receive immutable caching; HTML and SVG use validators and short/default caching.

## Authentication, OTP, and mail

- Public registration always creates role `user`; no client field can create an administrator. Admin routes check the current database user's role. `server/scripts/provisionProductionAdmin.js` is a separate, interactive, owner-run command; it is not mounted as an API route and is not part of application startup.
- Passwords use bcrypt cost 12 at registration. Missing accounts and wrong passwords return the same 401 response. Demo seed users are flagged and cannot use normal login.
- JWT lifetime defaults to 12 hours (overridable by `JWT_EXPIRES_IN`). Bearer demo JWTs carry an explicit `demo` claim and route to isolated demo middleware; normal auth loads a `User` document, so a `DemoSession` ID is not a real user.
- Verification codes use cryptographic randomness, expire after five minutes (TTL plus an explicit age check), allow five guesses, are consumed once, and cannot be resent within the default 60 seconds. Auth and booking OTP endpoints have per-IP limits. OTP values and provider responses are not logged.
- Production registration and email-OTP booking require a verified Brevo sender; otherwise the API returns `503` before creating verification state. The Brevo API key, sender, and verification flag are environment-only. Calls use HTTPS with a ten-second timeout. File-backed `.eml` delivery is restricted to explicit development mode. Synthetic `@example.test` notifications and demo actions are suppressed.

## One-time production administrator provisioning

- Run `node .\server\scripts\provisionProductionAdmin.js` from the repository root on the owner's local machine. The script reads only the ignored `server/.env.cloud-seed` for `MONGO_URI`; it accepts no URI or credentials on the command line.
- It requires a credentialed `mongodb+srv` Atlas URI for `eventora_demo`, exact interactive confirmation of the Atlas hostname and database name, an owner email outside reserved synthetic/demo domains, and a second confirmation before sending an OTP.
- The verified Brevo sender is confirmed interactively. On Windows, administrator passwords and OTPs use PowerShell's masked `Read-Host -AsSecureString`; the API key is read directly from the clipboard only after the owner types `READ COPIED BREVO KEY`, avoiding raw terminal paste parsing. The API key, administrator password, password confirmation, and OTP are not echoed or written to disk. Before requesting administrator details, the script makes a read-only `GET /v3/smtp/templates?limit=1` authentication preflight using the captured API key; OTP delivery uses that same key. The script sends the existing five-minute `account_verification` OTP and requires it to be consumed before creation.
- A final `CREATE EVENTORA ADMIN` confirmation is required. The command creates a new `role: admin`, `isVerified: true`, `isDemo: false`, `isLocalTest: false` user with a bcrypt cost-12 password hash. It refuses an existing email, any existing production owner admin, or an unverified OTP. It never promotes or edits another account and does not seed or modify events, bookings, tickets, or demo users.
- Use the normal `/login` page after the command reports success. Re-running the command is refused while a production owner admin exists.

## Data operations

- Booking inventory remains reserved atomically in one event document; no multi-document transaction or replica-set-only feature was introduced. The seed is explicit, idempotent, database-scoped, and not called by server startup.
- Production disables automatic Mongoose index creation. The explicit seed initializes all event, user, booking, ticket, OTP, wishlist, waitlist, and session indexes before it mutates the managed dataset. Use the provided cloud seed on a fresh dedicated Atlas `eventora_demo` before first traffic.
- Real ticket QR token values are cryptographically random; only SHA-256 token hashes are stored. PDF download and token rotation query by the authenticated owner. Admin CSV is role-gated, event-scoped, capped at 2,000 bookings, selects only needed attendee/ticket fields, prefixes formula-leading cells, and quotes CSV values. Demo PDF/CSV content is visitor-scoped, visibly fictional, and not a real ticket/check-in.
- Atlas application credentials should have only `readWrite` for `eventora_demo`; seed credentials should be a separate short-use account with the same DB scope. The cloud verifier checks that no non-demo user/event/booking documents were copied to the new cloud database.

## Session/demo boundaries

- Guest browsing is public, read-only. User/admin demo sessions have random Mongo IDs, a signed 90-minute JWT by default, a TTL-indexed Mongo document, and 20-item workspace caps. Rate limiting is per process and per IP.
- The demo middleware reloads the matching role/session and expiry each request. User demo bookings/tickets/wishlists/waitlists stay within that session document and never touch baseline inventory, confirmed bookings, genuine ticket records, payment state, or email. Admin demo baseline is read-only; its one sample check-in mutates only that visitor session.
- No shared public admin password exists. Demo tokens are bearer-only and cannot pass the normal database-user authentication middleware. Check-in sample ID is not accepted by real check-in APIs. Demo tickets are separately labelled and use `/api/demo/*` only.

## Dependency and verification notes

`npm ci` uses the committed client/server lockfiles. The Docker runtime installs backend production dependencies only. Run `npm audit --omit=dev --prefix client` and `npm audit --omit=dev --prefix server` after dependency updates. Earlier Stage 3 full-tree audits reported only moderate development-toolchain advisories; record fresh Stage 4 audit output in [local-runtime-verification.md](local-runtime-verification.md). Do not use forced major upgrades without a separate compatibility pass.

This review is scoped to the implemented application paths and local verification. It is not a third-party penetration test. Do not publish actual local `.env` files, `.local/`, test email captures, screenshots containing private values, or Docker test environment files.

The Stage 4 browser pass also checked the authenticated dashboard shell at a 390 px CSS viewport. A mobile grid min-content overflow was corrected by constraining the small-screen grid track; the built Docker frontend now reports matching viewport and document widths on user and admin pages.
