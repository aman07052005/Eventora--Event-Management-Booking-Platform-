import React from 'react';
import { FaMoon, FaPalette, FaSun } from 'react-icons/fa';
import { useTheme } from '../context/ThemeContext';

const options = [
    { id: 'classic', label: 'Classic Light', shortLabel: 'Light', Icon: FaSun, colors: ['#F8FAFC', '#FFFFFF', '#6D28D9'] },
    { id: 'midnight', label: 'Midnight Dark', shortLabel: 'Midnight', Icon: FaMoon, colors: ['#090E1A', '#161E30', '#8B5CF6'] },
    { id: 'lavender', label: 'Lavender Mist', shortLabel: 'Lavender', Icon: FaPalette, colors: ['#F1EBFF', '#FCFAFF', '#7C3AED'] }
];

export default function ThemeSelector({ compact = false }) {
    const { theme, setTheme } = useTheme();
    return <div className={`theme-selector ${compact ? 'theme-selector--compact' : ''}`} role="group" aria-label="Appearance theme">
        <span className="theme-selector__label">Appearance</span>
        <div className="theme-selector__options">
            {options.map(({ id, label, shortLabel, Icon, colors }) => <button
                key={id}
                type="button"
                className="theme-selector__button"
                aria-label={`Use ${label} theme`}
                aria-pressed={theme === id}
                title={label}
                onClick={() => setTheme(id)}
            >
                <Icon className="theme-selector__icon" aria-hidden="true" />
                <span className="theme-selector__swatches" aria-hidden="true">{colors.map((color) => <i key={color} style={{ backgroundColor: color }} />)}</span>
                <span className="theme-selector__name">{compact ? label : shortLabel}</span>
            </button>)}
        </div>
    </div>;
}
