import DashboardLayout from '../../layouts/DashboardLayout';

export default function Dashboard() {
    return (
        <DashboardLayout
            title="Panel de administración"
            role="Administrador"
            description="Gestiona usuarios, plantas, líneas de producción y turnos."
        />
    );
}