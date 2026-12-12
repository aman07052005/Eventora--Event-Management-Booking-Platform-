import React, { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState } from 'react';
import { applyTheme, getInitialTheme, isTheme, persistTheme } from './themePreference';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
    const [theme, setThemeState] = useState(getInitialTheme);

    useLayoutEffect(() => {
        applyTheme(theme);
    }, [theme]);

    const setTheme = useCallback((nextTheme) => {
        if (!isTheme(nextTheme)) return false;
        applyTheme(nextTheme);
        persistTheme(nextTheme);
        setThemeState(nextTheme);
        return true;
    }, []);

    const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);
    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
    const value = useContext(ThemeContext);
    if (!value) throw new Error('useTheme must be used inside ThemeProvider.');
    return value;
}
