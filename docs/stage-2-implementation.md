# Eventora Stage 2 implementation

## Scope delivered

- Expanded the managed demo catalog to 100 stable events across 20 categories, with 20 Indian cities and insert-only stable identifiers.
- Added 120 fictional, disabled demo accounts and 500 deterministic bookings. Demo accounts use `@example.test`, are unverified, cannot log in, and do not receive email.
- Added an explicit demo-only seed gate. It requires `DEMO_DATABASE=true`, `DEMO_DATABASE_NAME=eventora_demo`, and a MongoDB URI whose database path is exactly `eventora_demo`. The seed verifies the connected database name before writing.
- Replaced the legacy user and admin panels with responsive dashboards backed by protected dashboard APIs.
- Added quantity-aware booking inventory, rejection, cancellation seat restoration, event cancellation, and deletion protection for events with booking history.
- Added 100 locally stored original SVG event cover illustrations. These are vector illustrations, not photographs; no external image license is claimed or required.
- Kept the existing dependency set; charts use small accessible SVG/CSS components.

## Demo seeding and recovery

Preview the generated records without connecting to MongoDB:

```sh
cd server
node seed.js --validate
```

For an explicitly configured demo database, copy `.env.example`, set the three demo database variables, and run `npm run seed:demo`. Never point this seed at a production or shared database. Managed event, user, and booking IDs use insert-only upserts. A repeat run preserves existing event core fields and dates, user fields, and booking records/states/dates. It fills missing event metadata and points managed covers at the local Stage 2 artwork. It reconciles available seats against all confirmed and pending bookings on managed events. Genuine bookings are included in the inventory calculation and are never overwritten. A preflight rejects any dataset whose existing reservations leave insufficient capacity for the remaining managed bookings.

The managed data is designed for a fresh demo database. If an earlier 50-event demo is present, its original IDs and dates are retained; as a result, runtime lifecycle counts can differ from the fresh-database distribution below. The seed does not rewrite those records to force a presentation-specific date distribution.

## Verification status

Stage 2 initially completed with database-free checks. A subsequent local runtime verification completed the Vite production build, seed idempotency check, MongoDB persisted-data checks, API lifecycle/concurrency integration, all-image HTTP checks, and desktop/mobile headless browser captures. See [local runtime verification](local-runtime-verification.md) for exact counts, results, URLs, and the Docker limitation.

## Dependency advisory review (2026-12-11)

- Updated `react-router-dom` from the locked 6.x line to 7.18.5. React Router 6 versions were affected by a high-severity route-matching denial-of-service advisory; 7.18.3 is the patched release. Eventora uses the declarative `BrowserRouter`, `Routes`, `Route`, and `Link` APIs and retains the same imports. See the [React Router advisory](https://github.com/advisories/GHSA-x8j4-g9rr-8j87).
- Updated Vite to 6.4.6. The previous Vite 5.4.21 was within a critical dev-server code-execution range; 6.4.6 is patched. The upstream advisory says exposure requires explicitly exposing the dev server over the network. See the [Vite advisory](https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7).
- After those updates, client `npm audit` reports zero high/critical and five moderate advisories in the ESLint 8 development dependency chain (`file-entry-cache`, `flat-cache`, `rimraf`, `glob`). npm's suggested remediation requires ESLint 10, a major config migration; it was left for a separately verified tooling change.
- Server `npm audit` reports zero high/critical and two moderate findings through development-only Nodemon → Minimatch 10.2.6. npm's suggested compatible fix did not change the tree; Minimatch 11.0.8 is outside Nodemon's declared `^10.2.1` range. No forced override was applied.
- The npm audit endpoint was unreachable in the default sandbox context; audit reports were retrieved with registry access and confirmed after dependency updates. No `npm audit fix --force` was used.

## Remaining operational limits

- Booking confirmation records a payment status supplied by the administrator; there is no payment processor or settlement integration. Analytics label sums as confirmed booking value, not revenue.
- The user calendar API and admin calendar query are month-bounded. The admin calendar caps each monthly result at 50 events; the event table provides full search and pagination for larger months.
- Demo users intentionally cannot authenticate. Use registered, verified accounts for end-to-end booking demonstrations.
