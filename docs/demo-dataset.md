# Eventora demonstration dataset

All generated records are fictional and intended for local development and product demonstration. Event listings state that they are fictional; synthetic users cannot authenticate. No generated record claims to describe a real event or attendee.

## Dataset distribution

- 100 events across 20 categories, five per category, distributed across 20 Indian cities.
- The original 50 event IDs, category names, and pricing distribution are preserved: 10 each at ₹0, ₹250, ₹600, ₹1,200, and ₹1,800.
- The 50 added events comprise 10 free, 20 priced ₹99–₹499, 15 priced ₹500–₹1,499, and 5 priced ₹1,500–₹4,999.
- On a fresh demo database, generated event dates produce 75 upcoming bookable events, 10 upcoming sold-out events, and 15 completed events. Lifecycle status is calculated from dates, cancellation state, and inventory.
- 120 synthetic users use `attendee.NNN@example.test`, are marked `isDemo`, and remain unverified. Authentication explicitly refuses demo accounts.
- 500 bookings are generated across approximately six months: 350 confirmed, 100 pending, and 50 cancelled. The validator verifies their event/user references, date ordering, amount and quantity consistency, and active seat inventory.
- Stable event, user, and booking identifiers make retries idempotent.

## Image assets

There is one unique local SVG cover for every event in `client/public/images/events/`. These original abstract vector compositions are not photographs. They contain no third-party photography, remote image source, or claimed external license. All 100 were HTTP-served and decoded during Stage 3 verification. See [image-assets.md](image-assets.md).

## Safe seed setup and recovery

The seed requires all of the following before any database write:

- `DEMO_DATABASE=true`
- `DEMO_DATABASE_NAME=eventora_demo`
- `MONGO_URI` whose database path is exactly `/eventora_demo`

It verifies the connected database name as well. The process only uses keyed upserts for its managed records. Existing event dates, booking dates/statuses, and genuine records are preserved. It fills missing event metadata and re-derives available inventory from all confirmed and pending bookings on managed events. Before it inserts missing bookings, it checks the actual reservations plus planned reservations against capacity. It never drops or clears a collection.

PowerShell, from the repository root:

```powershell
$env:DEMO_DATABASE = 'true'
$env:DEMO_DATABASE_NAME = 'eventora_demo'
$env:MONGO_URI = 'mongodb://localhost:27017/eventora_demo'
npm.cmd run seed:demo --prefix server
```

For a remote database, use a dedicated Atlas database URI ending in `/eventora_demo`. Keep credentials in an untracked `server/.env`. Never direct this seed at production or a shared live database.

Offline validation does not connect to MongoDB:

```powershell
node server/seed.js --validate
```

## Existing demo records

When run against an earlier 50-event demo database, matching original event IDs and dates are retained. Their lifecycle counts may therefore differ from the fresh-database distribution; the seed does not rewrite dates or booking history to force the target counts. The remaining new events and missing synthetic records can be inserted safely if capacity preflight passes.

Demo booking `paymentStatus` is `not_paid`. The application does not process payments. See [analytics definitions](analytics-definitions.md) for the distinction between booking value and collected revenue.
