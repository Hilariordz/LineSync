import {
    Clock3,
    ShieldCheck,
    Users,
    Workflow,
} from 'lucide-react';

import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/dashboard/StatCard';
import RoleDistribution from '../../components/dashboard/RoleDistribution';
import ProductionLinesTable from '../../components/dashboard/ProductionLinesTable';
import ProductionChart from '../../components/dashboard/ProductionChart';

interface DashboardProps {
    stats: {
        total_users: number;
        active_lines: number;
        active_shifts: number;
        total_supervisors: number;
    };

    roleDistribution: {
        name: string;
        slug: string;
        total: number;
    }[];

    lineOverview: {
        id: number;
        name: string;
        code: string;
        is_active: boolean;
        supervisors: number;
        leaders: number;
    }[];
}

export default function Dashboard({
    stats,
    roleDistribution,
    lineOverview,
}: DashboardProps) {
    return (
        <DashboardLayout
            title="Panel de administración"
            role="Administrador"
            description="Resumen general de los recursos y operaciones de tu planta."
        >
            <div className="space-y-6">
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                        title="Usuarios"
                        value={stats.total_users}
                        description="Usuarios registrados en la planta"
                        icon={Users}
                        color="blue"
                    />

                    <StatCard
                        title="Líneas activas"
                        value={stats.active_lines}
                        description="Líneas de producción habilitadas"
                        icon={Workflow}
                        color="green"
                    />

                    <StatCard
                        title="Turnos activos"
                        value={stats.active_shifts}
                        description="Horarios de trabajo configurados"
                        icon={Clock3}
                        color="orange"
                    />

                    <StatCard
                        title="Supervisores"
                        value={stats.total_supervisors}
                        description="Supervisores registrados en la planta"
                        icon={ShieldCheck}
                        color="purple"
                    />
                </section>

                <ProductionChart>
                    <RoleDistribution roles={roleDistribution} />
                </ProductionChart>

                <ProductionLinesTable lines={lineOverview} />
            </div>
        </DashboardLayout>
    );
}
