(() => {
    const validThemes = ['classic', 'midnight', 'lavender'];
    let theme = 'classic';
    try {
        const saved = window.localStorage.getItem('eventora-theme');
        if (validThemes.includes(saved)) {
            theme = saved;
        } else {
            if (saved !== null) window.localStorage.removeItem('eventora-theme');
            theme = window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'midnight' : 'classic';
        }
    } catch {
        try {
            theme = window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'midnight' : 'classic';
        } catch {
            theme = 'classic';
        }
    }

    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme === 'midnight' ? 'dark' : 'light';
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = theme === 'midnight' ? '#090E1A' : theme === 'lavender' ? '#F1EBFF' : '#F8FAFC';
})();
