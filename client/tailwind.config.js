/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                white: 'rgb(var(--surface-rgb) / <alpha-value>)',
                slate: {
                    50: 'rgb(var(--page-rgb) / <alpha-value>)',
                    100: 'rgb(var(--surface-muted-rgb) / <alpha-value>)',
                    200: 'rgb(var(--border-rgb) / <alpha-value>)',
                    300: 'rgb(var(--border-strong-rgb) / <alpha-value>)',
                    400: 'rgb(var(--muted-text-rgb) / <alpha-value>)',
                    500: 'rgb(var(--secondary-text-rgb) / <alpha-value>)',
                    600: 'rgb(var(--secondary-text-rgb) / <alpha-value>)',
                    700: 'rgb(var(--text-soft-rgb) / <alpha-value>)',
                    800: 'rgb(var(--text-rgb) / <alpha-value>)',
                    900: 'rgb(var(--text-rgb) / <alpha-value>)',
                    950: 'rgb(var(--overlay-rgb) / <alpha-value>)'
                },
                gray: {
                    100: 'rgb(var(--surface-muted-rgb) / <alpha-value>)',
                    200: 'rgb(var(--border-rgb) / <alpha-value>)',
                    300: 'rgb(var(--border-strong-rgb) / <alpha-value>)',
                    500: 'rgb(var(--secondary-text-rgb) / <alpha-value>)',
                    700: 'rgb(var(--text-soft-rgb) / <alpha-value>)',
                    900: 'rgb(var(--text-rgb) / <alpha-value>)'
                },
                violet: {
                    50: 'rgb(var(--accent-soft-rgb) / <alpha-value>)',
                    100: 'rgb(var(--accent-soft-rgb) / <alpha-value>)',
                    200: 'rgb(var(--accent-border-rgb) / <alpha-value>)',
                    300: 'rgb(var(--accent-border-rgb) / <alpha-value>)',
                    400: 'rgb(var(--accent-rgb) / <alpha-value>)',
                    500: 'rgb(var(--accent-rgb) / <alpha-value>)',
                    600: 'rgb(var(--accent-rgb) / <alpha-value>)',
                    700: 'rgb(var(--accent-rgb) / <alpha-value>)',
                    800: 'rgb(var(--accent-deep-rgb) / <alpha-value>)',
                    900: 'rgb(var(--accent-deep-rgb) / <alpha-value>)',
                    950: 'rgb(var(--accent-deep-rgb) / <alpha-value>)'
                },
                emerald: {
                    50: 'rgb(var(--success-bg-rgb) / <alpha-value>)',
                    100: 'rgb(var(--success-bg-rgb) / <alpha-value>)',
                    400: 'rgb(var(--success-strong-rgb) / <alpha-value>)',
                    500: 'rgb(var(--success-strong-rgb) / <alpha-value>)',
                    700: 'rgb(var(--success-strong-rgb) / <alpha-value>)',
                    800: 'rgb(var(--success-text-rgb) / <alpha-value>)'
                },
                green: {
                    500: 'rgb(var(--success-strong-rgb) / <alpha-value>)',
                    600: 'rgb(var(--success-strong-rgb) / <alpha-value>)'
                },
                amber: {
                    50: 'rgb(var(--warning-bg-rgb) / <alpha-value>)',
                    100: 'rgb(var(--warning-bg-rgb) / <alpha-value>)',
                    500: 'rgb(var(--warning-strong-rgb) / <alpha-value>)',
                    800: 'rgb(var(--warning-text-rgb) / <alpha-value>)'
                },
                orange: {
                    100: 'rgb(var(--warning-bg-rgb) / <alpha-value>)',
                    800: 'rgb(var(--warning-text-rgb) / <alpha-value>)'
                },
                rose: {
                    50: 'rgb(var(--danger-bg-rgb) / <alpha-value>)',
                    100: 'rgb(var(--danger-bg-rgb) / <alpha-value>)',
                    200: 'rgb(var(--danger-border-rgb) / <alpha-value>)',
                    500: 'rgb(var(--danger-strong-rgb) / <alpha-value>)',
                    600: 'rgb(var(--danger-strong-rgb) / <alpha-value>)',
                    700: 'rgb(var(--danger-text-rgb) / <alpha-value>)',
                    800: 'rgb(var(--danger-text-rgb) / <alpha-value>)'
                },
                red: {
                    50: 'rgb(var(--danger-bg-rgb) / <alpha-value>)',
                    100: 'rgb(var(--danger-border-rgb) / <alpha-value>)',
                    500: 'rgb(var(--danger-strong-rgb) / <alpha-value>)',
                    600: 'rgb(var(--danger-strong-rgb) / <alpha-value>)'
                },
                sky: {
                    100: 'rgb(var(--info-bg-rgb) / <alpha-value>)',
                    800: 'rgb(var(--info-text-rgb) / <alpha-value>)'
                },
                fuchsia: {
                    100: 'rgb(var(--accent-soft-rgb) / <alpha-value>)',
                    800: 'rgb(var(--accent-rgb) / <alpha-value>)'
                }
            }
        },
    },
    plugins: [],
}
