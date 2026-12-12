export const THEME_STORAGE_KEY = 'eventora-theme';
export const THEME_IDS = Object.freeze(['classic', 'midnight', 'lavender']);

export function isTheme(value) {
    return THEME_IDS.includes(value);
}

export function getInitialTheme(environment = globalThis) {
    try {
        const stored = environment.localStorage?.getItem(THEME_STORAGE_KEY);
        if (isTheme(stored)) return stored;
        if (stored !== null && stored !== undefined) environment.localStorage?.removeItem(THEME_STORAGE_KEY);
    } catch {
        // Storage can be disabled by browser privacy settings; system preference remains usable.
    }

    try {
        return environment.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'midnight' : 'classic';
    } catch {
        return 'classic';
    }
}

export function persistTheme(theme, environment = globalThis) {
    if (!isTheme(theme)) return false;
    try {
        environment.localStorage?.setItem(THEME_STORAGE_KEY, theme);
    } catch {
        return false;
    }
    return true;
}

export function applyTheme(theme, root = globalThis.document?.documentElement) {
    if (!isTheme(theme) || !root) return false;
    root.setAttribute('data-theme', theme);
    root.style.colorScheme = theme === 'midnight' ? 'dark' : 'light';
    const themeColor = root.ownerDocument?.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = theme === 'midnight' ? '#090E1A' : theme === 'lavender' ? '#F1EBFF' : '#F8FAFC';
    return true;
}
