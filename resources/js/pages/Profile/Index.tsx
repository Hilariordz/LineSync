import { usePage } from '@inertiajs/react';
import {
    Mail,
    ShieldCheck,
    UserRound,
    Palette,
    BadgeCheck,
} from 'lucide-react';

import DashboardLayout from '../../layouts/DashboardLayout';
import ThemeSwitcher from '../../components/ui/ThemeSwitcher';

interface AuthUser {
    id: number;
    name: string;
    email: string;
    role: string;
    slug: string;
}

export default function Profile() {
    const { auth } = usePage<{
        auth: AuthUser;
    }>().props;

    const initials = auth.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word.charAt(0))
        .join('')
        .toUpperCase();

    const fields = [
        {
            label: 'Nombre completo',
            value: auth.name,
            icon: UserRound,
        },
        {
            label: 'Correo electrónico',
            value: auth.email,
            icon: Mail,
        },
        {
            label: 'Rol del sistema',
            value: auth.role,
            icon: ShieldCheck,
        },
        {
            label: 'Identificador de usuario',
            value: `#${String(auth.id).padStart(5, '0')}`,
            icon: BadgeCheck,
        },
    ];

    return (
        <DashboardLayout
            title="Mi perfil"
            role={auth.role}
            description="Consulta tu información personal y administra tus preferencias."
        >
            <div className="max-w-4xl space-y-6">
                <section className="overflow-hidden rounded-2xl border border-line bg-panel shadow-sm">
                    <div className="flex flex-col gap-5 border-b border-line p-6 sm:flex-row sm:items-center sm:p-8">
                        <div className="flex size-20 shrink-0 items-center justify-center rounded-full bg-primary text-2xl font-semibold text-white">
                            {initials}
                        </div>

                        <div className="min-w-0">
                            <h2 className="text-2xl font-semibold tracking-tight text-heading">
                                {auth.name}
                            </h2>

                            <p className="mt-1 break-all text-sm text-subtle">
                                {auth.email}
                            </p>

                            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
                                <ShieldCheck
                                    size={14}
                                    strokeWidth={1.8}
                                />

                                {auth.role}
                            </div>
                        </div>
                    </div>

                    <div className="p-6 sm:p-8">
                        <h3 className="text-base font-semibold text-heading">
                            Información personal
                        </h3>

                        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
                            {fields.map((field) => {
                                const Icon = field.icon;

                                return (
                                    <div key={field.label}>
                                        <div className="flex items-center gap-2 text-sm text-subtle">
                                            <Icon
                                                size={16}
                                                strokeWidth={1.7}
                                            />

                                            {field.label}
                                        </div>

                                        <p className="mt-2 wrap-break-word text-sm font-medium text-heading">
                                            {field.value}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                <section className="rounded-2xl border border-line bg-panel p-6 shadow-sm sm:p-8">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                            <Palette size={20} strokeWidth={1.7} />
                        </div>

                        <div>
                            <h3 className="text-base font-semibold text-heading">
                                Apariencia
                            </h3>

                            <p className="mt-1 text-sm text-subtle">
                                Personaliza la apariencia de LineSync.
                            </p>
                        </div>
                    </div>

                    <div className="mt-6 max-w-md">
                        <ThemeSwitcher />
                    </div>
                </section>
            </div>
        </DashboardLayout>
    );
}