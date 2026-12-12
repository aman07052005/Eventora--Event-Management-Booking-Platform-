import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { filterEvents } from '../src/utils/filterEvents.js';

const require = createRequire(import.meta.url);
const { allDemoEvents, validateDemoData } = require('../../server/demoData.js');
validateDemoData();
const events = allDemoEvents.map((event) => ({ ...event, _id: event.demoId }));
const run = (filters = {}) => filterEvents(events, { search: '', category: '', city: '', date: '', minPrice: '', maxPrice: '', free: '', available: '', sort: 'date', ...filters });

assert.equal(run({ search: 'build together' }).length, 1, 'search matches event title');
assert.equal(run({ search: 'Bengaluru' }).length > 0, true, 'search matches location');
assert.equal(run({ category: 'Music' }).length, 5, 'category filter returns 5 music events');
assert.equal(run({ city: 'Bengaluru' }).every((event) => event.location.endsWith('Bengaluru')), true, 'city filter matches venue city');
const date = events[0].date.toISOString().slice(0, 10);
assert.equal(run({ date }).every((event) => event.date.toISOString().slice(0, 10) === date), true, 'date filter matches selected date');
assert.equal(run({ minPrice: '600' }).every((event) => event.ticketPrice >= 600), true, 'minimum price filter');
assert.equal(run({ maxPrice: '600' }).every((event) => event.ticketPrice <= 600), true, 'maximum price filter');
assert.equal(run({ free: 'true' }).length, 20, 'free filter returns 20 events');
for (const price of [250, 600, 1200, 1800]) assert.equal(run({ minPrice: String(price), maxPrice: String(price) }).length, 10, `${price} price band distribution`);
assert.equal(run({ available: 'true' }).length, 75, 'availability filter excludes sold-out and completed events');
assert.equal(new Date(run()[0].date) > new Date(), true, 'default date sorting prioritizes bookable upcoming dates over completed events');
const withSoldOut = events.map((event, index) => index === 0 ? { ...event, availableSeats: 0 } : event);
assert.equal(runFrom(withSoldOut, { available: 'true' }).length, 74, 'availability filter excludes an extra sold-out record');
assert.equal(run({ sort: 'price-asc' })[0].ticketPrice, 0, 'ascending price sort');
assert.equal(run({ sort: 'price-desc' })[0].ticketPrice, Math.max(...events.map((event) => event.ticketPrice)), 'descending price sort');
assert.deepEqual(run({ category: 'Technology', free: 'true', minPrice: '100' }), [], 'combined filters');
console.log('Event filters validated against all 100 demonstration records.');

function runFrom(records, filters = {}) {
    return filterEvents(records, { search: '', category: '', city: '', date: '', minPrice: '', maxPrice: '', free: '', available: '', sort: 'date', ...filters });
}
