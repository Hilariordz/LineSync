import { Menu, CalendarDays } from 'lucide-react';

import UserMenu from './UserMenu';

interface HeaderProps {
    title?: string;
    photo: string | null;
    name: string;
    role: string;
    onOpenSidebar: () => void;
}

export default function Header({
    title,
    photo,
    name,
    role,
    onOpenSidebar,
}: HeaderProps) {
    const date = new Intl.DateTimeFormat('es-MX', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date());

    return (
        <header className="sticky top-0 z-20 flex min-h-16 items-center gap-3 border-b border-line bg-panel px-5 sm:px-7 lg:px-8">
            <button
                type="button"
                onClick={onOpenSidebar}
                aria-label="Abrir menú"
                className="rounded-lg border border-line bg-panel p-2 text-secondary lg:hidden"
            >
                <Menu size={20} strokeWidth={1.7} />
            </button>

            {title && <h1 className="truncate text-2xl font-semibold tracking-tight text-heading lg:text-3xl">{title}</h1>}

            <div className="ml-auto flex items-center gap-3">
                <div className="hidden h-10 items-center gap-2 rounded-lg border border-line px-3 text-sm font-medium text-secondary sm:flex">
                    <CalendarDays size={16} strokeWidth={1.7} />
                    <span>{date}</span>
                </div>

                <UserMenu photo={photo} name={name} role={role} />
            </div>
        </header>
    );
}
