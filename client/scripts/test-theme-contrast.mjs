import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const cssPath = fileURLToPath(new URL('../src/index.css', import.meta.url));
const css = await readFile(cssPath, 'utf8');
const themes = ['classic', 'midnight', 'lavender'];

function colorFrom(token, block) {
    const match = block.match(new RegExp(`--${token}:\\s*([^;]+);`));
    if (!match) throw new Error(`Missing --${token} theme token.`);
    const value = match[1].trim();
    const rgb = value.match(/^(\d+)\s+(\d+)\s+(\d+)$/);
    if (rgb) return rgb.slice(1).map(Number);
    const hex = value.match(/^#([0-9a-f]{6})$/i);
    if (hex) return [0, 2, 4].map((offset) => Number.parseInt(hex[1].slice(offset, offset + 2), 16));
    throw new Error(`Unsupported color format for --${token}.`);
}

function luminance([r, g, b]) {
    const linear = [r, g, b].map((channel) => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

function contrast(foreground, background) {
    const [high, low] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
    return (high + 0.05) / (low + 0.05);
}

const failures = [];
for (const theme of themes) {
    const block = css.match(new RegExp(`html\\[data-theme="${theme}"\\]\\s*\\{([^}]+)\\}`))?.[1];
    if (!block) throw new Error(`Missing ${theme} theme token block.`);
    const token = (name) => colorFrom(name, block);
    const backgrounds = ['page-rgb', 'surface-rgb', 'surface-muted-rgb'].map(token);
    const textTokens = ['text-rgb', 'text-soft-rgb', 'secondary-text-rgb', 'muted-text-rgb', 'accent-rgb', 'accent-hover-rgb'];
    for (const foregroundName of textTokens) {
        for (const background of backgrounds) {
            const ratio = contrast(token(foregroundName), background);
            if (ratio < 4.5) failures.push(`${theme}: --${foregroundName} on themed surface ${ratio.toFixed(2)}:1`);
        }
    }

    const white = [255, 255, 255];
    for (const backgroundName of [
        'accent-button-rgb', 'accent-button-hover-rgb',
        'success-button-rgb', 'success-button-hover-rgb',
        'danger-button-rgb', 'danger-button-hover-rgb'
    ]) {
        const ratio = contrast(white, token(backgroundName));
        if (ratio < 4.5) failures.push(`${theme}: white on --${backgroundName} ${ratio.toFixed(2)}:1`);
    }
    for (const [foregroundName, backgroundName] of [
        ['success-text-rgb', 'success-bg-rgb'],
        ['warning-text-rgb', 'warning-bg-rgb'],
        ['danger-text-rgb', 'danger-bg-rgb'],
        ['info-text-rgb', 'info-bg-rgb']
    ]) {
        const ratio = contrast(token(foregroundName), token(backgroundName));
        if (ratio < 4.5) failures.push(`${theme}: --${foregroundName} on --${backgroundName} ${ratio.toFixed(2)}:1`);
    }

    for (const chartName of ['chart-violet', 'chart-emerald', 'chart-amber', 'chart-sky', 'chart-rose', 'chart-slate', 'chart-green', 'chart-purple', 'chart-label']) {
        const ratio = contrast(token(chartName), token('surface-rgb'));
        if (ratio < 3) failures.push(`${theme}: --${chartName} chart contrast ${ratio.toFixed(2)}:1`);
    }
}

const darkHeroSurface = [15, 23, 42];
for (const tokenName of ['inverse-secondary-text-rgb', 'inverse-muted-text-rgb']) {
    const ratio = contrast(colorFrom(tokenName, css), darkHeroSurface);
    if (ratio < 4.5) failures.push(`--${tokenName} on a dark hero ${ratio.toFixed(2)}:1`);
}

if (failures.length) {
    console.error(failures.join('\n'));
    process.exitCode = 1;
} else {
    console.log('Theme foreground, status, button, and chart contrast checks passed.');
}
