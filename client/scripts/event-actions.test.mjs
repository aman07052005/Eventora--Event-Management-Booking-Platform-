import test from 'node:test';
import assert from 'node:assert/strict';
import { withEventActionLock } from '../src/utils/eventActionLock.js';
import { hasBlockingBooking, updateEventMembership } from '../src/utils/eventActionState.js';

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

test('wishlist membership updates only the selected event ID and leaves the source set unchanged', () => {
    const initial = new Set(['event-a', 'event-c']);
    const savedB = updateEventMembership(initial, 'event-b', true);
    const removedA = updateEventMembership(savedB, 'event-a', false);

    assert.deepEqual([...initial], ['event-a', 'event-c']);
    assert.deepEqual([...savedB].sort(), ['event-a', 'event-b', 'event-c']);
    assert.deepEqual([...removedA].sort(), ['event-b', 'event-c']);
});

test('pending, confirmed and rejected bookings block repeat requests, while cancelled bookings can be retried', () => {
    for (const status of ['pending', 'confirmed', 'rejected']) assert.equal(hasBlockingBooking({ status }), true);
    assert.equal(hasBlockingBooking({ status: 'cancelled' }), false);
    assert.equal(hasBlockingBooking(null), false);
});

test('the same event request is locked once while other event IDs remain independent', async () => {
    const locks = new Set();
    const calls = [];
    let releaseA;
    const requestA = withEventActionLock(locks, 'user-1:event-a', async () => {
        calls.push('event-a');
        await new Promise((resolve) => { releaseA = resolve; });
        return 'A';
    });
    await wait(0);
    const duplicateA = await withEventActionLock(locks, 'user-1:event-a', async () => {
        calls.push('duplicate-a');
    });
    const requestB = await withEventActionLock(locks, 'user-1:event-b', async () => {
        calls.push('event-b');
        return 'B';
    });

    assert.equal(duplicateA, null);
    assert.equal(requestB, 'B');
    assert.deepEqual(calls, ['event-a', 'event-b']);
    releaseA();
    assert.equal(await requestA, 'A');
    assert.equal(locks.size, 0);
});

test('a failed request releases its lock for retry and account/session keys stay isolated', async () => {
    const locks = new Set();
    await assert.rejects(withEventActionLock(locks, 'demo-session-a:event-a', async () => {
        throw new Error('network failure');
    }), /network failure/);
    assert.equal(locks.has('demo-session-a:event-a'), false);

    let retried = false;
    await withEventActionLock(locks, 'demo-session-a:event-a', async () => { retried = true; });
    const otherSession = await withEventActionLock(locks, 'demo-session-b:event-a', async () => 'isolated');
    assert.equal(retried, true);
    assert.equal(otherSession, 'isolated');
});
