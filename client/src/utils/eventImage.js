export const FALLBACK_EVENT_IMAGE = '/images/events/eventora-demo-01-01.svg';

/** Resolve stored event artwork to an application-local URL that production CSP allows. */
function resolveLocalAssetPath(path) {
    // Demo records retain their stable SVG references. Their matching WebP files
    // are packaged beside the originals, so resolve those references without a DB migration.
    return path.replace(
        /^(\/images\/events\/eventora-demo-\d{2}-\d{2})\.svg(?=[?#]|$)/i,
        '$1.webp'
    );
}

export function resolveEventImage(source, origin = globalThis.location?.origin || 'http://eventora.local') {
    if (typeof source !== 'string' || !source.trim()) return FALLBACK_EVENT_IMAGE;

    const value = source.trim();
    if (value.startsWith('/') && !value.startsWith('//')) return resolveLocalAssetPath(value);

    try {
        const url = new URL(value, origin);
        if (url.protocol !== 'http:' && url.protocol !== 'https:') return FALLBACK_EVENT_IMAGE;
        if (url.origin === origin || url.pathname.startsWith('/images/events/')) {
            return `${resolveLocalAssetPath(url.pathname)}${url.search}${url.hash}`;
        }
        // Allow HTTPS-hosted Unsplash event artwork. Keep the external image
        // host allowlist narrow so arbitrary third-party URLs remain blocked.
        if (url.protocol === 'https:' && url.hostname === 'images.unsplash.com') {
            return url.href;
        }
    } catch {
        return FALLBACK_EVENT_IMAGE;
    }

    return FALLBACK_EVENT_IMAGE;
}
