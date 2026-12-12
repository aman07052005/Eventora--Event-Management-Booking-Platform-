export async function withEventActionLock(locks, key, action) {
    if (locks.has(key)) return null;
    locks.add(key);
    try {
        return await action();
    } finally {
        locks.delete(key);
    }
}
