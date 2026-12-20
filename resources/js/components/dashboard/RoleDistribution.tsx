interface Role {
    name: string;
    slug: string;
    total: number;
}

interface Props {
    roles: Role[];
}

const colors: Record<string, string> = {
    admin: '#3045F5',
    supervisor: '#8B5CF6',
    leader: '#10B981',
};

export default function RoleDistribution({ roles }: Props) {
    const total = roles.reduce(
        (sum, role) => sum + role.total,
        0,
    );

    const segments = roles.map((role, index) => {
        const previous = roles
            .slice(0, index)
            .reduce((sum, item) => sum + item.total, 0);

        const start = total ? (previous / total) * 100 : 0;
        const end = total
            ? ((previous + role.total) / total) * 100
            : 0;

        return `${colors[role.slug] ?? '#94A3B8'} ${start}% ${end}%`;
    });

    return (
        <section className="rounded-2xl border border-line bg-panel p-6 shadow-xs">
            <h2 className="text-lg font-semibold tracking-tight text-heading">
                Distribución de usuarios
            </h2>

            <p className="mt-1 text-sm text-secondary">
                Personal por tipo de acceso.
            </p>

            <div className="flex justify-center py-8">
                <div
                    aria-hidden="true"
                    className="flex size-48 items-center justify-center rounded-full"
                    style={{
                        background: total
                            ? `conic-gradient(${segments.join(', ')})`
                            : 'rgba(148, 163, 184, 0.2)',
                    }}
                >
                    <div className="flex size-36 flex-col items-center justify-center rounded-full bg-panel">
                        <span className="text-4xl font-semibold tracking-tight text-heading">
                            {total}
                        </span>

                        <span className="mt-1 text-xs text-secondary">
                            Usuarios con rol
                        </span>
                    </div>
                </div>
            </div>

            <div className="space-y-4">
                {roles.map((role) => (
                    <div
                        key={role.slug}
                        className="flex items-center justify-between gap-3"
                    >
                        <div className="flex items-center gap-3">
                            <span
                                className="size-2.5 rounded-full"
                                style={{
                                    backgroundColor:
                                        colors[role.slug] ?? '#94A3B8',
                                }}
                            />

                            <span className="text-sm text-secondary">
                                {role.name}
                            </span>
                        </div>

                        <div className="flex items-center gap-4">
                            <span className="text-sm font-medium text-heading">
                                {role.total}
                            </span>

                            <span className="w-12 text-right font-mono text-xs text-secondary">
                                {total
                                    ? Math.round(
                                          (role.total / total) * 100,
                                      )
                                    : 0}
                                %
                            </span>
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}