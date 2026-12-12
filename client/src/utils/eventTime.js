const EVENT_TIME_ZONE = 'Asia/Kolkata';

export function eventDateKey(value) {
    if (!value) return '';
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: EVENT_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(value));
    const fields = Object.fromEntries(parts.map(({ type, value: part }) => [type, part]));
    return `${fields.year}-${fields.month}-${fields.day}`;
}

export function formatEventDate(value, options = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) {
    if (!value) return 'Date unavailable';
    return new Intl.DateTimeFormat('en-IN', { ...options, timeZone: EVENT_TIME_ZONE }).format(new Date(value));
}

export function formatEventDateTime(value) {
    if (!value) return 'Date unavailable';
    return `${new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: EVENT_TIME_ZONE }).format(new Date(value))} · ${new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: EVENT_TIME_ZONE }).format(new Date(value))} IST`;
}

export function formatEventTime(value) {
    if (!value) return 'Time unavailable';
    return `${new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: EVENT_TIME_ZONE }).format(new Date(value))} IST`;
}
