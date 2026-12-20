import ProductionChart from '../../components/dashboard/ProductionChart';
import DashboardLayout from '../../layouts/DashboardLayout';

export default function Dashboard() {
    return (
        <DashboardLayout
            title="Supervisión de producción"
            role="Supervisor"
            description="Monitorea las metas y el cumplimiento de producción por turno."
        >
            <ProductionChart />
        </DashboardLayout>
    );
}
