import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'linesync-theme';
const THEME_EVENT = 'linesync-theme-change';

function getTheme(): Theme {
    try {
        const value = localStorage.getItem(STORAGE_KEY);

        return value === 'dark' || value === 'system' ? value : 'light';
    } catch {
        return 'light';
    }
}

function subscribe(callback: () => void) {
    window.addEventListener('storage', callback);
    window.addEventListener(THEME_EVENT, callback);

    return () => {
        window.removeEventListener('storage', callback);
        window.removeEventListener(THEME_EVENT, callback);
    };
}

function setTheme(value: Theme) {
    try {
        localStorage.setItem(STORAGE_KEY, value);
        window.dispatchEvent(new Event(THEME_EVENT));
    } catch {
        return;
    }
}

export function useTheme() {
    const theme = useSyncExternalStore(subscribe, getTheme, (): Theme => 'light');
    return { theme, setTheme };
}
