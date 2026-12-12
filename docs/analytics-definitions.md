# Analytics definitions

- **Booking count:** booking records, not individual seats. A booking for three seats counts as one booking and three reserved seats.
- **Reserved seats / occupancy:** sum of quantities on bookings whose state is `pending` or `confirmed`, divided by the event's total capacity. Rejected and cancelled bookings do not reserve inventory.
- **Available capacity:** current event capacity minus the reserved-seat total, bounded at zero.
- **Confirmed booking value:** sum of `amount` on confirmed booking records. It is a catalog-value measure; it does not prove that money was collected or settled. `paymentStatus` is an administrative record, not payment evidence.
- **Upcoming / bookable event:** scheduled, date in the future, and at least one available seat.
- **Sold out event:** scheduled, date in the future, and no available seats.
- **Completed event:** event start date is in the past and event is not cancelled. A cancelled past event is counted as cancelled.
- **Activity trend:** booking creation is grouped by `bookedAt`; user registrations are grouped by `createdAt`. Bucket size changes with the selected range.
- **Category, city, and top event rankings:** booking records in the selected `bookedAt` range. Seat totals are reported separately where available.
- **Recommendation ranking:** prior confirmed bookings weigh 3, pending weigh 2, and cancelled/rejected weigh 1. Matching category contributes 3 times its weight; matching city contributes 2 times its weight. Prior events, sold-out events, cancelled events, and past events are excluded.
- **Demo values:** generated booking amounts equal event ticket price multiplied by quantity. Demo payment states are `not_paid`; they are synthetic and do not represent transactions.
