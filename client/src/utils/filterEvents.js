import { eventDateKey } from './eventTime.js';

export function filterEvents(events, filters) {
    const query = (filters.search || '').trim().toLowerCase();
    const today = new Date();
    const todayKey = eventDateKey(today);
    const [year, month, day] = todayKey.split('-').map(Number);
    const dayStart = new Date(Date.UTC(year, month - 1, day) - 330 * 60000);
    const dayEnd = new Date(dayStart.getTime() + 86400000);
    const indiaCalendarDate = new Date(Date.UTC(year, month - 1, day));
    const weekday = indiaCalendarDate.getUTCDay();
    const weekendOffset = weekday === 0 ? -1 : weekday === 6 ? 0 : 6 - weekday;
    const weekendStart = new Date(dayStart.getTime() + weekendOffset * 86400000);
    const weekendEnd = new Date(weekendStart.getTime() + 2 * 86400000);
    return events.filter((event) => {
        const city = event.location.split(',').pop().trim();
        const eventDate = new Date(event.date);
        return (!query || `${event.title} ${event.location} ${event.description}`.toLowerCase().includes(query))
            && (!filters.category || event.category === filters.category)
            && (!filters.city || city === filters.city)
            && (!filters.date || eventDateKey(event.date) === filters.date)
            && (filters.minPrice === '' || filters.minPrice === undefined || Number(event.ticketPrice) >= Number(filters.minPrice))
            && (filters.maxPrice === '' || filters.maxPrice === undefined || Number(event.ticketPrice) <= Number(filters.maxPrice))
            && (filters.free !== 'true' || Number(event.ticketPrice) === 0)
            && (filters.available !== 'true' || (Number(event.availableSeats) > 0 && eventDate > today && event.status !== 'cancelled'))
            && (!filters.when || (filters.when === 'upcoming' && eventDate > today) || (filters.when === 'today' && eventDate > today && eventDate < dayEnd) || (filters.when === 'weekend' && eventDate > today && eventDate >= weekendStart && eventDate < weekendEnd) || (filters.when === 'available' && eventDate > today && event.status !== 'cancelled' && Number(event.availableSeats) > 0));
    }).sort((a, b) => {
        if (filters.sort === 'price-asc') return a.ticketPrice - b.ticketPrice;
        if (filters.sort === 'price-desc') return b.ticketPrice - a.ticketPrice;
        const now = Date.now();
        const aPast = new Date(a.date).getTime() <= now;
        const bPast = new Date(b.date).getTime() <= now;
        if (aPast !== bPast) return aPast ? 1 : -1;
        return new Date(a.date) - new Date(b.date);
    });
}
