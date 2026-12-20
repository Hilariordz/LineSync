import { Link, usePage } from '@inertiajs/react';
import {
    LayoutDashboard,
    Users,
    Factory,
    Workflow,
    Clock3,
    Monitor,
    Target,
    ChartNoAxesCombined,
    ClipboardList,
    History,
    Sun,
    Moon,
    PanelLeftClose,
    PanelLeftOpen,
    X,
    type LucideIcon,
} from 'lucide-react';

import Logo from '../Logo';
import { useTheme } from '../../hooks/useTheme';
import SidebarItem from './SidebarItem';
import LineSelector, { type ProductionLine } from './LineSelector';

interface MenuItem {
    label: string;
    icon: LucideIcon;
    href?: string;
}

interface SidebarProps {
    role: string;
    dashboardHref: string;
    collapsed: boolean;
    mobile?: boolean;
    lines: ProductionLine[];
    selectedLine: ProductionLine | null;
    onSelectLine: (line: ProductionLine) => void;
    onToggle: () => void;
}

const menus: Record<string, MenuItem[]> = {
    Administrador: [
        {
            label: 'Dashboard',
            icon: LayoutDashboard,
            href: '/admin/dashboard',
        },
        {
            label: 'Usuarios',
            icon: Users,
            href: '/admin/users',
        },
        {
            label: 'Plantas',
            icon: Factory,
        },
        {
            label: 'Líneas de producción',
            icon: Workflow,
        },
        {
            label: 'Turnos',
            icon: Clock3,
        },
    ],

    Supervisor: [
        {
            label: 'Dashboard',
            icon: LayoutDashboard,
            href: '/supervisor/dashboard',
        },
        {
            label: 'Monitoreo en vivo',
            icon: Monitor,
        },
        {
            label: 'Metas de producción',
            icon: Target,
        },
        {
            label: 'Registro horario',
            icon: ClipboardList,
        },
        {
            label: 'Reportes',
            icon: ChartNoAxesCombined,
        },
        {
            label: 'Historial',
            icon: History,
        },
    ],

    'Líder de línea': [
        {
            label: 'Dashboard',
            icon: LayoutDashboard,
            href: '/leader/dashboard',
        },
        {
            label: 'Captura por hora',
            icon: ClipboardList,
        },
        {
            label: 'Pizarrón digital',
            icon: Monitor,
        },
        {
            label: 'Historial',
            icon: History,
        },
    ],
};

export default function Sidebar({
    role,
    dashboardHref,
    collapsed,
    mobile = false,
    lines,
    selectedLine,
    onSelectLine,
    onToggle,
}: SidebarProps) {
    const { url } = usePage();
    const { theme, setTheme } = useTheme();

    const menuItems = menus[role] ?? [];

    return (
        <aside
            className={`
                relative flex h-dvh shrink-0 flex-col
                border-r border-line bg-sidebar
                transition-[width] duration-300
                ${collapsed ? 'w-20' : 'w-64'}
            `}
        >
            <div
                className={`
                    flex min-h-20 items-center px-5
                    ${collapsed ? 'flex-col justify-center gap-3 py-5' : 'justify-between'}
                `}
            >
                <Link href={dashboardHref} aria-label="Ir a mi panel" className="flex items-center gap-2.5">
                    <Logo className="h-auto w-8 text-primary" />

                    {!collapsed && (
                        <span className="text-xl font-semibold tracking-tight text-heading">
                            LineSync
                        </span>
                    )}
                </Link>

                <button
                    type="button"
                    onClick={onToggle}
                    aria-label={
                        mobile
                            ? 'Cerrar menú'
                            : collapsed
                              ? 'Expandir menú'
                              : 'Contraer menú'
                    }
                    className="rounded-lg p-1.5 text-subtle transition-colors hover:bg-hover hover:text-heading"
                >
                    {mobile ? (
                        <X size={19} strokeWidth={1.7} />
                    ) : collapsed ? (
                        <PanelLeftOpen size={18} strokeWidth={1.7} />
                    ) : (
                        <PanelLeftClose size={18} strokeWidth={1.7} />
                    )}
                </button>
            </div>

            <div className="px-4">
                <LineSelector
                    lines={lines}
                    selectedLine={selectedLine}
                    onSelect={onSelectLine}
                    collapsed={collapsed}
                />
            </div>

            <div className="mx-4 my-5 border-t border-line" />

            <nav className="flex-1 space-y-1 overflow-y-auto px-4">
                {!collapsed && (
                    <p className="mb-3 px-3 text-[11px] font-medium tracking-widest text-subtle uppercase">
                        Principal
                    </p>
                )}

                {menuItems.map((item) => {
                    const Icon = item.icon;

                    if (!item.href) {
                        return (
                            <button
                                key={item.label}
                                type="button"
                                disabled
                                title={`${item.label} · Próximamente`}
                                aria-label={item.label}
                                className={`
                                    flex h-10 w-full items-center rounded-lg
                                    text-sm font-medium text-subtle
                                    ${
                                        collapsed
                                            ? 'justify-center px-2'
                                            : 'gap-3 px-3'
                                    }
                                `}
                            >
                                <Icon size={18} strokeWidth={1.7} />

                                {!collapsed && <span>{item.label}</span>}
                            </button>
                        );
                    }

                    return (
                        <SidebarItem
                            key={item.label}
                            icon={item.icon}
                            label={item.label}
                            href={item.href}
                            active={url.split('?')[0] === item.href}
                            collapsed={collapsed}
                        />
                    );
                })}
            </nav>

            <div className="p-4">
                <button
                    type="button"
                    aria-label="Alternar tema claro u oscuro"
                    title="Alternar tema claro u oscuro"
                    className="flex size-11 items-center justify-center rounded-lg text-secondary hover:bg-hover hover:text-heading"
                    onClick={() => {
                        const dark = theme === 'dark' || (
                            theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches
                        );
                        setTheme(dark ? 'light' : 'dark');
                    }}
                >
                    <Moon size={19} aria-hidden="true" className={theme === 'system' ? 'dark:hidden' : theme === 'dark' ? 'hidden' : ''} />
                    <Sun size={19} aria-hidden="true" className={theme === 'system' ? 'hidden dark:block' : theme === 'light' ? 'hidden' : ''} />
                </button>
            </div>
        </aside>
    );
}
