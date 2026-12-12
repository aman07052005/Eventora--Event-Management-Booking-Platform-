export const FALLBACK_EVENT_IMAGE = '/images/events/eventora-demo-01-01.svg';

/** Resolve stored event artwork to an application-local URL that production CSP allows. */
export function resolveEventImage(source, origin = globalThis.location?.origin || 'http://eventora.local') {
    if (typeof source !== 'string' || !source.trim()) return FALLBACK_EVENT_IMAGE;

    const value = source.trim();
    if (value.startsWith('/') && !value.startsWith('//')) return value;

    try {
        const url = new URL(value, origin);
        if (url.protocol !== 'http:' && url.protocol !== 'https:') return FALLBACK_EVENT_IMAGE;
        if (url.origin === origin || url.pathname.startsWith('/images/events/')) {
            return `${url.pathname}${url.search}${url.hash}`;
        }
    } catch {
        return FALLBACK_EVENT_IMAGE;
    }

    return FALLBACK_EVENT_IMAGE;
}
