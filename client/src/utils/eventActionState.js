export function updateEventMembership(currentIds, eventId, included) {
    const nextIds = new Set(currentIds);
    const id = String(eventId);
    if (included) nextIds.add(id);
    else nextIds.delete(id);
    return nextIds;
}

export function hasBlockingBooking(booking) {
    return Boolean(booking && booking.status !== 'cancelled');
}
