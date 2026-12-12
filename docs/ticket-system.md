# Digital tickets and Eventora Passport

## Model and lifecycle

`Ticket` stores a unique ticket reference, booking/event/user references, one-based seat index, issue/check-in/revocation state, timestamps, and a `tokenHash`. A unique `{ bookingId, seatIndex }` index prevents duplicate seat passes. Confirming a booking issues one ticket per reserved seat. The operation is idempotent, and pending bookings receive none. Existing confirmed demonstration bookings were migrated once, behind the dedicated `eventora_demo` database gate: 478 seat tickets for 350 confirmed bookings.

Owners retrieve only their own tickets through `GET /api/dashboard/user/tickets`. `POST /api/dashboard/user/tickets/:id/present` rotates a 256-bit random verification token, stores only its SHA-256 hash, and returns the PNG QR presentation. The QR contains only the opaque token. `GET /api/dashboard/user/tickets/:id.pdf` returns an A5 PDFKit pass with event details, holder, booking/ticket references, seat, status, QR, and a clear fictional-demo notice. Neither format contains payment claims or credentials.

Cancellation atomically transitions the booking and revokes its tickets. Verification checks ticket/event association and the confirmed booking. Admin check-in runs a conditional `issued` to `checked_in` update, so two simultaneous scans cannot both succeed. The allowed window is 12 hours before the event through three hours after its end; manual reference entry remains available if camera scanning is unavailable.

## Routes

- `GET /api/dashboard/user/tickets`
- `POST /api/dashboard/user/tickets/:id/present`
- `GET /api/dashboard/user/tickets/:id.pdf`
- `POST /api/dashboard/admin/tickets/verify`
- `POST /api/dashboard/admin/tickets/check-in`
- `GET /api/dashboard/admin/tickets/stats`
- `GET /api/dashboard/admin/attendees/export?eventId=...`

The attendee export is capped at 2,000 bookings, projects only attendee/booking/ticket/check-in fields, and prefixes spreadsheet formula-leading values. No password, OTP, token hash, or QR secret is exported.

The `qrcode` package creates PNG QR images; PDFKit creates the downloadable PDF. The QR is regenerated whenever a pass is opened or downloaded, invalidating the earlier QR token. A printed ticket reference remains available for authorized manual verification.
