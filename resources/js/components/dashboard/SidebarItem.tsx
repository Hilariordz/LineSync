import { Link } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';

interface SidebarItemProps {
    icon: LucideIcon;
    label: string;
    href: string;
    active?: boolean;
    collapsed?: boolean;
}

export default function SidebarItem({
    icon: Icon,
    label,
    href,
    active = false,
    collapsed = false,
}: SidebarItemProps) {
    return (
        <Link
            href={href}
            title={collapsed ? label : undefined}
            aria-label={label}
            aria-current={active ? 'page' : undefined}
            className={`
                flex h-10 items-center rounded-lg text-sm font-medium
                transition-colors duration-200
                ${collapsed ? 'justify-center px-2' : 'gap-3 px-3'}
                ${
                    active
                        ? 'bg-accent/10 text-accent'
                        : 'text-secondary hover:bg-hover hover:text-heading'
                }
            `}
        >
            <Icon size={18} strokeWidth={1.7} />

            {!collapsed && <span>{label}</span>}
        </Link>
    );
}