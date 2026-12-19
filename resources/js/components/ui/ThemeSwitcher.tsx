import { Sun, Moon, Monitor } from 'lucide-react';

import { useTheme, type Theme } from '../../hooks/useTheme';

const themes = [
    {
        value: 'light' as Theme,
        label: 'Claro',
        icon: Sun,
    },
    {
        value: 'dark' as Theme,
        label: 'Oscuro',
        icon: Moon,
    },
    {
        value: 'system' as Theme,
        label: 'Sistema',
        icon: Monitor,
    },
];

export default function ThemeSwitcher() {
    const { theme, setTheme } = useTheme();

    return (
        <div
            role="group"
            aria-label="Apariencia"
            className="grid w-full grid-cols-3 gap-1 rounded-xl border border-line bg-canvas p-1"
        >
            {themes.map((item) => {
                const Icon = item.icon;

                const active = theme === item.value;

                return (
                    <button
                        key={item.value}
                        type="button"
                        title={item.label}
                        aria-label={item.label}
                        aria-pressed={active}
                        onClick={() => setTheme(item.value)}
                        className={`
                            flex h-9 items-center justify-center
                            gap-2 rounded-lg text-sm font-medium
                            transition-colors duration-200
                            ${
                                active
                                    ? 'bg-panel text-accent shadow-sm'
                                    : 'text-subtle hover:text-heading'
                            }
                        `}
                    >
                        <Icon size={17} strokeWidth={1.7} />

                        <span>{item.label}</span>
                    </button>
                );
            })}
        </div>
    );
}
