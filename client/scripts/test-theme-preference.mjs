import assert from 'node:assert/strict';
import {
    THEME_STORAGE_KEY,
    applyTheme,
    getInitialTheme,
    isTheme,
    persistTheme
} from '../src/context/themePreference.js';

function storageWith(value) {
    return {
        value,
        removed: false,
        getItem(key) { assert.equal(key, THEME_STORAGE_KEY); return this.value; },
        setItem(key, next) { assert.equal(key, THEME_STORAGE_KEY); this.value = next; },
        removeItem(key) { assert.equal(key, THEME_STORAGE_KEY); this.removed = true; this.value = null; }
    };
}

assert.deepEqual(['classic', 'midnight', 'lavender'].map(isTheme), [true, true, true]);
assert.equal(isTheme('unexpected'), false);
assert.equal(getInitialTheme({ localStorage: storageWith(null), matchMedia: () => ({ matches: true }) }), 'midnight');
assert.equal(getInitialTheme({ localStorage: storageWith(null), matchMedia: () => ({ matches: false }) }), 'classic');
assert.equal(getInitialTheme({ localStorage: storageWith('lavender'), matchMedia: () => ({ matches: true }) }), 'lavender');

const invalidStorage = storageWith('invalid-theme');
assert.equal(getInitialTheme({ localStorage: invalidStorage, matchMedia: () => ({ matches: true }) }), 'midnight');
assert.equal(invalidStorage.removed, true);
assert.equal(getInitialTheme({ get localStorage() { throw new Error('storage unavailable'); }, matchMedia: () => ({ matches: true }) }), 'midnight');
assert.equal(getInitialTheme({ get localStorage() { throw new Error('storage unavailable'); }, get matchMedia() { throw new Error('media unavailable'); } }), 'classic');

const unavailableStorage = { setItem() { throw new Error('storage unavailable'); } };
assert.equal(persistTheme('midnight', { localStorage: unavailableStorage }), false);
assert.equal(persistTheme('invalid-theme', storageWith(null)), false);
const workingStorage = storageWith(null);
assert.equal(persistTheme('lavender', { localStorage: workingStorage }), true);
assert.equal(workingStorage.value, 'lavender');

const colors = new Map();
const root = {
    dataset: {},
    style: {},
    ownerDocument: { querySelector: () => ({ set content(value) { colors.set('theme-color', value); } }) },
    setAttribute(name, value) { this.dataset[name.replace('data-', '')] = value; }
};
assert.equal(applyTheme('midnight', root), true);
assert.equal(root.dataset.theme, 'midnight');
assert.equal(root.style.colorScheme, 'dark');
assert.equal(colors.get('theme-color'), '#090E1A');
assert.equal(applyTheme('not-a-theme', root), false);

console.log('Theme preference tests passed.');
