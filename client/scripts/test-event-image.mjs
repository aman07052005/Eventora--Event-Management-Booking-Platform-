import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FALLBACK_EVENT_IMAGE, resolveEventImage } from '../src/utils/eventImage.js';

const origin = 'https://eventora-34cg.onrender.com';
const localCover = '/images/events/eventora-demo-01-01.svg';
const localPhoto = '/images/events/eventora-demo-01-01.webp';

assert.equal(resolveEventImage(localCover, origin), localPhoto, 'stable demo SVG references resolve to the matching local photo');
assert.equal(resolveEventImage(`${origin}${localCover}`, origin), localPhoto, 'absolute production URLs normalize to the matching same-origin photo');
assert.equal(resolveEventImage(`http://localhost:5000${localCover}`, origin), localPhoto, 'old local-server URLs normalize to packaged photos');
assert.equal(resolveEventImage('/images/events/custom-event.svg', origin), '/images/events/custom-event.svg', 'non-demo local SVG references remain intact');
assert.equal(resolveEventImage(`${localCover}?v=2#cover`, origin), `${localPhoto}?v=2#cover`, 'query and fragment metadata are preserved');
for (let category = 1; category <= 20; category += 1) {
    for (let event = 1; event <= 5; event += 1) {
        const id = `eventora-demo-${String(category).padStart(2, '0')}-${String(event).padStart(2, '0')}`;
        assert.equal(resolveEventImage(`/images/events/${id}.svg`, origin), `/images/events/${id}.webp`, `${id} resolves to its local photograph`);
        const photoFile = path.join('public', 'images', 'events', `${id}.webp`);
        const svgFallback = path.join('public', 'images', 'events', `${id}.svg`);
        assert.ok(fs.existsSync(photoFile), `${id} WebP exists in the frontend public assets`);
        assert.ok(fs.existsSync(svgFallback), `${id} SVG fallback remains available`);
        const header = fs.readFileSync(photoFile).subarray(0, 12);
        assert.equal(header.subarray(0, 4).toString('ascii'), 'RIFF', `${id} has a WebP container`);
        assert.equal(header.subarray(8, 12).toString('ascii'), 'WEBP', `${id} is a WebP image`);
    }
}
for (const city of ['new-delhi', 'bengaluru', 'mumbai', 'kolkata', 'hyderabad', 'jaipur']) {
    const cityPhoto = path.join('public', 'images', 'cities', `${city}.webp`);
    assert.ok(fs.existsSync(cityPhoto), `${city} photo exists in the frontend public assets`);
    assert.equal(fs.readFileSync(cityPhoto).subarray(8, 12).toString('ascii'), 'WEBP', `${city} is a WebP image`);
}
assert.equal(resolveEventImage('https://images.example.net/poster.jpg', origin), FALLBACK_EVENT_IMAGE, 'external artwork is not introduced into the production CSP');
assert.equal(resolveEventImage('//images.example.net/poster.jpg', origin), FALLBACK_EVENT_IMAGE, 'protocol-relative external artwork is rejected');
assert.equal(resolveEventImage('data:image/svg+xml,invalid', origin), FALLBACK_EVENT_IMAGE, 'unsupported protocols use the packaged fallback');
assert.equal(resolveEventImage('', origin), FALLBACK_EVENT_IMAGE, 'missing references use the packaged fallback');

console.log('Event image URL regression passed (109 URL cases, all 100 event photos and SVG fallbacks, and six city photos).');
