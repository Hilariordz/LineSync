import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
    title: string;
    value: number;
    description: string;
    icon: LucideIcon;
    color: 'blue' | 'green' | 'orange' | 'purple';
}

const colors = {
    blue: 'bg-primary/10 text-primary',
    green: 'bg-emerald-500/10 text-emerald-500',
    orange: 'bg-orange-500/10 text-orange-500',
    purple: 'bg-violet-500/10 text-violet-500',
};

export default function StatCard({
    title,
    value,
    description,
    icon: Icon,
    color,
}: StatCardProps) {
    return (
        <article className="rounded-2xl border border-line bg-panel p-6 shadow-xs transition-shadow duration-200 hover:shadow-md">
            <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-medium text-secondary">
                    {title}
                </h2>

                <div
                    className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${colors[color]}`}
                >
                    <Icon size={20} strokeWidth={1.7} />
                </div>
            </div>

            <div className="mt-5">
                <p className="text-4xl font-semibold tracking-tight text-heading tabular-nums">
                    {value.toLocaleString('es-MX')}
                </p>

                <p className="mt-2 text-xs text-secondary">
                    {description}
                </p>
            </div>
        </article>
    );
}