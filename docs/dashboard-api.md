# Dashboard API

All routes are mounted under `/api/dashboard`. They require a valid bearer token. User routes require `role=user`; admin routes require `role=admin`. User queries are scoped by the authenticated user ID on the server. Pagination defaults to 12 rows and is capped at 50.

| Method and route | Access | Purpose |
| --- | --- | --- |
| `GET /user/overview` | User | Booking metrics, next event, and five recent bookings |
| `GET /user/bookings` | User | Private booking list with `page`, `limit`, `search`, `status`, `from`, and `to` filters |
| `GET /user/recommendations` | User | Available upcoming events ranked from booking category and city history |
| `GET /user/calendar?month=YYYY-MM` | User | Confirmed and pending bookings for a calendar month |
| `GET /admin/overview` | Admin | Event, booking, user, inventory, occupancy, and confirmed-value summary |
| `GET /admin/analytics?range=7d\|30d\|90d\|6m\|all` | Admin | Booking trend, status, category, city, event, and user registration aggregates |
| `GET /admin/events` | Admin | Paginated event management; supports `page`, `limit`, `search`, `category`, `city`, `status`, `from`, `to`, and `sort` |
| `GET /admin/bookings` | Admin | Paginated booking records with `search`, `status`, `eventId`, `from`, and `to` |
| `GET /admin/attendees` | Admin | Confirmed attendees, optionally filtered by `eventId` and `search` |
| `GET /admin/activity?limit=30` | Admin | Recent event, user, and booking lifecycle activity |
| `GET /user/tickets` | User | Tickets for confirmed bookings owned by the caller |
| `POST /user/tickets/:id/present` | User | Rotate a private QR verification token for an owned ticket |
| `GET /user/tickets/:id.pdf` | User | Download a branded PDF for an owned ticket |
| `GET /user/wishlist` | User | Saved upcoming events owned by the caller |
| `POST /user/wishlist/:eventId` | User | Save an upcoming event; duplicate saves are idempotent |
| `DELETE /user/wishlist/:eventId` | User | Remove an owned wishlist entry |
| `GET /user/waitlist` | User | Active event waitlists owned by the caller |
| `POST /user/waitlist/:eventId` | User | Join an upcoming sold-out event waitlist |
| `DELETE /user/waitlist/:eventId` | User | Leave an owned waitlist entry |
| `GET /admin/tickets/stats` | Admin | Issued and verified tickets by event, with recent check-ins |
| `POST /admin/tickets/verify` | Admin | Verify a ticket reference or QR token against the selected event |
| `POST /admin/tickets/check-in` | Admin | Atomically check in an eligible ticket |
| `GET /admin/waitlists` | Admin | Active waitlist demand by sold-out event |
| `GET /admin/attendees/export?eventId=...` | Admin | Download a bounded event-specific CSV |

Event and booking writes continue to use the existing protected routes: `POST/PUT/DELETE /api/events`, `PUT /api/bookings/:id/confirm`, `PUT /api/bookings/:id/reject`, and `DELETE /api/bookings/:id`. Event deletion returns `409` if any booking history exists; cancel the event instead. Booking writes conditionally transition lifecycle state and restore quantity-aware inventory once.

Ticket references are owner-bound; see [ticket-system.md](ticket-system.md). The interactive demo uses separate endpoints under `/api/demo`; demo JWTs are rejected by regular booking and administrator mutation routes. See [demo-security.md](demo-security.md).

## Response shapes

- Paginated collections return `{ items, page, limit, total, pages }`.
- User overview returns `{ metrics, nextEvent, recentBookings }`.
- Admin overview returns `{ metrics }`.
- Analytics returns `{ range, bucket, trends, statusCounts, categoryStats, topEvents, cityStats }`.
- User recommendation responses include `recommendationScore` and a human-readable `recommendationReason`.

Search input is length-limited and regex-escaped. Event and booking details returned by these APIs are projections needed by the dashboards. Admin attendee and booking routes intentionally expose attendee name and email to administrators; event list responses only expose creator name.
