import { Head, usePage } from '@inertiajs/react';
import {
    createContext,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';

import Sidebar from '../components/dashboard/Sidebar';
import Header from '../components/dashboard/Header';
import { useTheme } from '../hooks/useTheme';
import type { ProductionLine } from '../components/dashboard/LineSelector';

const SelectedLineContext = createContext<ProductionLine | null>(null);

export function useSelectedLine() {
    return useContext(SelectedLineContext);
}

interface DashboardLayoutProps {
    title: string;
    role: string;
    description?: string;
    hideTitle?: boolean;
    titleInHeader?: boolean;
    children?: ReactNode;
}

interface AuthUser {
    id: number;
    name: string;
    email: string;
    photo: string | null;
    role: string;
    slug: string;
}

interface DashboardScope {
    lines: ProductionLine[];
    allowAll: boolean;
}

export default function DashboardLayout({
    title,
    role,
    description,
    hideTitle = false,
    titleInHeader = false,
    children,
}: DashboardLayoutProps) {
    const { auth, dashboardScope } = usePage<{
        auth: AuthUser;
        dashboardScope?: DashboardScope | null;
    }>().props;

    const { theme } = useTheme();

    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    const userRole = auth.role ?? role;

    const dashboardHref =
        `/${encodeURIComponent(auth.slug)}/dashboard`;

    const storageKey = `linesync-line-live-${auth.id}`;

    const lines = useMemo<ProductionLine[]>(() => {
        const availableLines = dashboardScope?.lines ?? [];

        if (!availableLines.length) return [];

        if (
            !dashboardScope?.allowAll ||
            auth.slug === 'leader' ||
            availableLines.length === 1
        ) {
            return availableLines;
        }

        return [
            {
                id: 'all',
                name: 'Todas las líneas',
                code: '',
            },
            ...availableLines,
        ];
    }, [dashboardScope, auth.slug]);

    const selectedLine =
        lines.find((line) => String(line.id) === selectedId) ??
        lines[0] ??
        null;

    useEffect(() => {
        try {
            setCollapsed(
                localStorage.getItem('linesync-sidebar') === 'collapsed',
            );

            setSelectedId(localStorage.getItem(storageKey));
        } catch {
            setSelectedId(null);
        }
    }, [storageKey]);

    useEffect(() => {
        if (!mobileOpen) return;

        function handleEscape(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setMobileOpen(false);
            }
        }

        document.addEventListener('keydown', handleEscape);

        return () => {
            document.removeEventListener('keydown', handleEscape);
        };
    }, [mobileOpen]);

    function toggleSidebar() {
        const nextState = !collapsed;

        setCollapsed(nextState);

        try {
            localStorage.setItem(
                'linesync-sidebar',
                nextState ? 'collapsed' : 'expanded',
            );
        } catch {
            return;
        }
    }

    function handleSelectLine(line: ProductionLine) {
        setSelectedId(String(line.id));
        setMobileOpen(false);

        try {
            localStorage.setItem(storageKey, String(line.id));
        } catch {
            return;
        }
    }

    return (
        <>
            <Head title={`${title} | LineSync`} />

            <div
                data-theme={theme}
                className="dashboard flex min-h-dvh bg-canvas font-sans text-heading transition-colors duration-200"
            >
                <div className="sticky top-0 z-30 hidden h-dvh lg:block">
                    <Sidebar
                        role={userRole}
                        dashboardHref={dashboardHref}
                        collapsed={collapsed}
                        lines={lines}
                        selectedLine={selectedLine}
                        onSelectLine={handleSelectLine}
                        onToggle={toggleSidebar}
                    />
                </div>

                {mobileOpen && (
                    <div className="fixed inset-0 z-50 lg:hidden">
                        <button
                            type="button"
                            aria-label="Cerrar menú"
                            onClick={() => setMobileOpen(false)}
                            className="absolute inset-0 bg-black/30 backdrop-blur-sm"
                        />

                        <div className="relative h-full w-fit">
                            <Sidebar
                                role={userRole}
                                dashboardHref={dashboardHref}
                                collapsed={false}
                                mobile
                                lines={lines}
                                selectedLine={selectedLine}
                                onSelectLine={handleSelectLine}
                                onToggle={() => setMobileOpen(false)}
                            />
                        </div>
                    </div>
                )}

                <main className="min-w-0 flex-1">
                    <Header
                        title={titleInHeader ? title : undefined}
                        photo={auth.photo}
                        name={auth.name}
                        role={userRole}
                        onOpenSidebar={() => setMobileOpen(true)}
                    />

                    <div className="mx-auto max-w-[1800px] px-5 py-6 sm:px-7 lg:px-8 lg:py-8">
                        {!hideTitle && !titleInHeader && (
                            <h1 className="text-2xl font-semibold tracking-tight text-heading lg:text-3xl">
                                {title}
                            </h1>
                        )}

                        {description && <p className="mt-1.5 text-sm text-subtle">{description}</p>}

                        <div className={description || (!hideTitle && !titleInHeader) ? 'mt-7' : undefined}>
                            <SelectedLineContext.Provider value={selectedLine}>
                                {children ?? (
                                    <section className="rounded-xl border border-line bg-panel p-6 shadow-sm">
                                        <span className="text-sm font-medium text-subtle">
                                            Línea de producción
                                        </span>

                                        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-heading">
                                            {selectedLine?.name ??
                                                'Sin líneas asignadas'}
                                        </h2>

                                        {selectedLine?.code && (
                                            <p className="mt-2 font-mono text-sm text-subtle">
                                                {selectedLine.code}
                                            </p>
                                        )}

                                        {!selectedLine && (
                                            <p className="mt-2 text-sm text-subtle">
                                                No hay líneas disponibles para tu cuenta.
                                            </p>
                                        )}
                                    </section>
                                )}
                            </SelectedLineContext.Provider>
                        </div>
                    </div>
                </main>
            </div>
        </>
    );
}