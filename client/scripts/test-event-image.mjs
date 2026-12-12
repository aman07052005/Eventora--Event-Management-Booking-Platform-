import assert from 'node:assert/strict';
import { FALLBACK_EVENT_IMAGE, resolveEventImage } from '../src/utils/eventImage.js';

const origin = 'https://eventora-34cg.onrender.com';
const localCover = '/images/events/eventora-demo-01-01.svg';

assert.equal(resolveEventImage(localCover, origin), localCover, 'root-relative covers stay same-origin');
assert.equal(resolveEventImage(`${origin}${localCover}`, origin), localCover, 'absolute production URLs normalize to the same-origin path');
assert.equal(resolveEventImage(`http://localhost:5000${localCover}`, origin), localCover, 'old local-server URLs normalize to packaged covers');
assert.equal(resolveEventImage('https://images.example.net/poster.jpg', origin), FALLBACK_EVENT_IMAGE, 'external artwork is not introduced into the production CSP');
assert.equal(resolveEventImage('//images.example.net/poster.jpg', origin), FALLBACK_EVENT_IMAGE, 'protocol-relative external artwork is rejected');
assert.equal(resolveEventImage('data:image/svg+xml,invalid', origin), FALLBACK_EVENT_IMAGE, 'unsupported protocols use the packaged fallback');
assert.equal(resolveEventImage('', origin), FALLBACK_EVENT_IMAGE, 'missing references use the packaged fallback');

console.log('Event image URL normalization passed (7 cases).');
