import { Form, usePage } from '@inertiajs/react';
import {
    ShieldCheck,
    Palette,
    BadgeCheck,
    Camera,
} from 'lucide-react';

import DashboardLayout from '../../layouts/DashboardLayout';
import ThemeSwitcher from '../../components/ui/ThemeSwitcher';
import UpdateProfileForm from './Partials/UpdateProfileForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';

interface AuthUser {
    id: number;
    name: string;
    email: string;
    role: string;
    slug: string;
    photo: string | null;
    verified: boolean;
}

export default function Profile() {
    const { auth, plant, dashboardScope } = usePage<{
        auth: AuthUser;
        plant: string | null;
        dashboardScope: { lines: { id: number; name: string; code: string; plant: string }[] };
    }>().props;

    const { lines } = dashboardScope;
    const initials = auth.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word.charAt(0))
        .join('')
        .toUpperCase();

    return (
        <DashboardLayout
            title="Mi perfil"
            titleInHeader
            role={auth.role}
            description="Administra tu información personal, seguridad y preferencias."
        >
            <div className="mx-auto max-w-5xl space-y-6">
                <section className="overflow-hidden rounded-2xl border border-line bg-panel shadow-xs">
                    <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
                        <Form action="/profile/photo" method="post" options={{ preserveScroll: true }} resetOnSuccess>
                            {({ processing, errors }) => (
                                <div>
                                    <label className="relative flex size-20 cursor-pointer items-center justify-center rounded-full bg-primary text-2xl font-semibold text-white focus-within:ring-2 focus-within:ring-accent" title="Cambiar foto de perfil">
                                        {auth.photo ? <img src={auth.photo} alt="" className="size-full rounded-full object-cover" /> : initials}
                                        <span className="absolute right-0 bottom-0 rounded-full border border-line bg-panel p-1.5 text-heading">
                                            <Camera size={14} aria-hidden="true" />
                                        </span>
                                        <input type="file" name="photo" aria-label="Cambiar foto de perfil"
                                            accept="image/jpeg,image/png,image/webp" disabled={processing} className="sr-only"
                                            onChange={(event) => {
                                                if (event.currentTarget.files?.length) event.currentTarget.form?.requestSubmit();
                                            }}
                                        />
                                    </label>
                                    {processing && <p role="status" className="mt-2 text-xs text-secondary">Subiendo foto…</p>}
                                    {errors.photo && <p role="alert" className="mt-2 max-w-44 text-xs text-danger">Elige una imagen JPG, PNG o WebP de hasta 2 MB.</p>}
                                </div>
                            )}
                        </Form>

                        <div className="min-w-0 flex-1">
                            <h2 className="text-2xl font-semibold tracking-tight text-heading">
                                {auth.name}
                            </h2>

                            <p className="mt-1 wrap-break-word text-sm text-subtle">
                                {auth.email}
                            </p>

                            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
                                <ShieldCheck
                                    size={14}
                                    strokeWidth={1.8}
                                />

                                {auth.role}
                            </div>
                            <dl className="mt-4 grid gap-2 text-sm text-heading">
                                <div><dt className="inline text-subtle">Estado de cuenta · </dt><dd className="inline">{auth.verified ? 'Correo verificado' : 'Correo pendiente de verificar'}</dd></div>
                                <div><dt className="inline text-subtle">Planta · </dt><dd className="inline">{plant ?? 'Sin planta asignada'}</dd></div>
                                <div>
                                    <dt className="text-subtle">Líneas asignadas</dt>
                                    <dd>{lines.length ? (
                                        <ul>{lines.map(line => <li key={line.id}>{line.name} ({line.code}){line.plant !== plant && ` · ${line.plant}`}</li>)}</ul>
                                    ) : 'Sin líneas asignadas'}</dd>
                                </div>
                            </dl>
                        </div>

                        <div className="flex items-center gap-2 rounded-lg border border-line bg-canvas px-4 py-3 text-sm text-secondary">
                            <BadgeCheck
                                size={17}
                                strokeWidth={1.7}
                            />

                            <span className="font-mono">
                                ID #{String(auth.id).padStart(5, '0')}
                            </span>
                        </div>
                    </div>
                </section>

                <UpdateProfileForm
                    name={auth.name}
                    email={auth.email}
                />

                <UpdatePasswordForm />

                <section className="rounded-2xl border border-line bg-panel p-6 shadow-xs sm:p-8">
                    <div className="flex items-center gap-3">
                        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
                            <Palette size={21} strokeWidth={1.7} />
                        </div>

                        <div>
                            <h2 className="text-base font-semibold text-heading">
                                Apariencia
                            </h2>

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