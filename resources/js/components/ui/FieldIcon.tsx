import { ChevronDown, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export default function FieldIcon({
    icon: Icon,
    select = false,
    children,
}: {
    icon: LucideIcon;
    select?: boolean;
    children: ReactNode;
}) {
    return (
        <span className="relative block min-w-0">
            <Icon
                aria-hidden="true"
                size={16}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-secondary"
            />
            {children}
            {select && (
                <ChevronDown
                    aria-hidden="true"
                    size={15}
                    className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-secondary"
                />
            )}
        </span>
    );
}
