# Eventora Stage 3 implementation

## Product and visuals

- Reworked the homepage hero into a shorter editorial layout with a featured bookable listing, functional search, demo entry, quick filters, meaningful category icons/counts, and city cards/counts.
- The primary event grid filters sold-out events out when bookable events exist. The 20-category set remains available through discovery.
- Removed event-title lettering from all generated covers to avoid duplicate title text. The repository contains 100 locally hosted original SVG illustrations (not photography); all 100 returned `200 image/svg+xml`, and headless Chrome decoded all 100. The current database paths are root-relative local paths. The former `onError` handler hid failed `<img>` elements; the historical failure was not reproducible against current records. Express now serves the production `client/dist` build and image assets.
- Reworked login into a responsive split presentation, with one-click user/admin demo entry. Registration and OTP retain the existing verified authentication flow.
- Indian event timestamps are now seeded at category-appropriate local hours and formatted in `Asia/Kolkata`. A gated migration adjusted only the starts/ends of the 100 managed demo events while preserving their Indian calendar dates, IDs, bookings, and booking dates.

## Functionality

- Added Eventora Passport, confirmed ticket issuance per seat, secure rotating QR tokens, branded PDF tickets, owner-only retrieval, check-in status, and verified attendance statistics.
- Added persistent wishlist and sold-out event waitlist models and APIs.
- Added admin manual ticket verification/check-in, event attendance totals/recent check-ins, waitlist demand, and formula-safe event-specific CSV exports.
- Added guest, user, and admin recruiter demo entry. User demo state is visitor-scoped in expiring `DemoSession` documents; admin baseline is read-only, with one isolated simulated check-in sample.
- Express serves `client/dist` and supports SPA route fallback for a future single-origin deployment.

## Data, tests, and current limits

Local database: 100 managed events, 120 synthetic users, 500 baseline bookings, and 478 tickets for the 350 confirmed managed bookings (two tickets per multi-seat booking where applicable). Demo event times and tickets were migrated behind the `eventora_demo` database gate. Stage 3 database-backed tests exercise issuance, idempotency, owner checks, QR/PDF, cross-event verification, concurrent check-in, cancellation revocation, wishlist/waitlist deduplication, and CSV formula handling.

The UI uses manual ticket-reference entry; camera scanning is not included. User demo ticket PDFs and QR images are explicitly simulated. Payment, external mail, and production deployment remain out of scope. See [ticket-system.md](ticket-system.md), [demo-security.md](demo-security.md), [image-assets.md](image-assets.md), and [local-runtime-verification.md](local-runtime-verification.md).
