import { useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import {
    UserRound,
    Mail,
    LockKeyhole,
    Pencil,
    Save,
    LoaderCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { useConfirm } from '../../../hooks/useConfirm';

interface Props {
    name: string;
    email: string;
}

export default function UpdateProfileForm({
    name,
    email,
}: Props) {
    const { confirm } = useConfirm();
    const [editing, setEditing] = useState(false);

    const {
        data,
        setData,
        put,
        processing,
        errors,
        clearErrors,
        reset,
        setDefaults,
    } = useForm({
        name,
        email,
        current_password: '',
    });

    function cancel() {
        reset();
        clearErrors();
        setEditing(false);
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (processing) return;

        if (!data.name.trim()) {
            toast.error('Ingresa un nombre válido.');
            return;
        }

        confirm({
            title: '¿Guardar cambios?',
            description:
                'Se actualizará la información personal de tu cuenta.',
            confirmText: 'Guardar cambios',
            variant: 'primary',

            content: (
                <div className="space-y-3 rounded-xl border border-line bg-canvas p-4">
                    <div>
                        <p className="text-xs text-subtle">
                            Nombre completo
                        </p>

                        <p className="mt-1 wrap-break-word text-sm font-medium text-heading">
                            {data.name.trim()}
                        </p>
                    </div>

                    <div>
                        <p className="text-xs text-subtle">
                            Correo electrónico
                        </p>

                        <p className="mt-1 wrap-break-word text-sm font-medium text-heading">
                            {data.email}
                        </p>
                    </div>
                </div>
            ),

            onConfirm: (finish) => {
                put('/profile', {
                    preserveScroll: true,

                    onSuccess: (page) => {
                        if (page.component !== 'Profile/Index') return;

                        const user = page.props.auth as Props;

                        setDefaults({
                            name: user.name,
                            email: user.email,
                            current_password: '',
                        });

                        setData({
                            name: user.name,
                            email: user.email,
                            current_password: '',
                        });

                        setEditing(false);

                        toast.success('Perfil actualizado correctamente');
                    },

                    onError: () => {
                        toast.error('Revisa los datos ingresados.');
                    },

                    onFinish: () => {
                        setData('current_password', '');
                        finish();
                    },
                });
            },
        });
    }

    const inputClass = `
        h-11 w-full rounded-lg border border-line
        bg-canvas pr-4 pl-11 text-sm text-heading
        outline-none transition-colors
        placeholder:text-subtle
        focus:border-primary focus:ring-3 focus:ring-primary/10
        disabled:cursor-default disabled:opacity-80
        aria-invalid:border-red-500
    `;

    return (
        <section className="rounded-2xl border border-line bg-panel p-6 shadow-xs sm:p-8">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <h2 className="text-base font-semibold text-heading">
                        Información personal
                    </h2>

                    <p className="mt-1 text-sm text-subtle">
                        Administra los datos de tu cuenta.
                    </p>
                </div>

                {!editing && (
                    <button
                        type="button"
                        onClick={() => setEditing(true)}
                        className="flex items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm font-medium text-heading transition-colors hover:bg-hover"
                    >
                        <Pencil size={15} strokeWidth={1.7} />
                        Editar
                    </button>
                )}
            </div>

            <form
                onSubmit={handleSubmit}
                className="mt-7 space-y-6"
            >
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                        <label
                            htmlFor="profile-name"
                            className="mb-2 block text-sm font-medium text-heading"
                        >
                            Nombre completo
                        </label>

                        <div className="relative">
                            <UserRound
                                size={18}
                                strokeWidth={1.7}
                                className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-heading"
                            />

                            <input
                                id="profile-name"
                                type="text"
                                autoComplete="name"
                                value={data.name}
                                onChange={(event) =>
                                    setData('name', event.target.value)
                                }
                                disabled={!editing || processing}
                                maxLength={100}
                                required
                                aria-invalid={Boolean(errors.name)}
                                className={inputClass}
                            />
                        </div>

                        {errors.name && (
                            <p
                                role="alert"
                                className="mt-2 text-xs text-red-500"
                            >
                                {errors.name}
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="profile-email"
                            className="mb-2 block text-sm font-medium text-heading"
                        >
                            Correo electrónico
                        </label>

                        <div className="relative">
                            <Mail
                                size={18}
                                strokeWidth={1.7}
                                className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-heading"
                            />

                            <input
                                id="profile-email"
                                type="email"
                                autoComplete="email"
                                value={data.email}
                                onChange={(event) =>
                                    setData('email', event.target.value)
                                }
                                disabled={!editing || processing}
                                maxLength={255}
                                required
                                aria-invalid={Boolean(errors.email)}
                                className={inputClass}
                            />
                        </div>

                        {errors.email && (
                            <p
                                role="alert"
                                className="mt-2 text-xs text-red-500"
                            >
                                {errors.email}
                            </p>
                        )}
                    </div>
                </div>

                {editing && (
                    <>
                        <div className="max-w-md">
                            <label
                                htmlFor="profile-password"
                                className="mb-2 block text-sm font-medium text-heading"
                            >
                                Contraseña actual
                            </label>

                            <div className="relative">
                                <LockKeyhole
                                    size={18}
                                    strokeWidth={1.7}
                                    className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-heading"
                                />

                                <input
                                    id="profile-password"
                                    type="password"
                                    autoComplete="current-password"
                                    placeholder="Confirma tu contraseña"
                                    value={data.current_password}
                                    onChange={(event) =>
                                        setData(
                                            'current_password',
                                            event.target.value,
                                        )
                                    }
                                    required
                                    disabled={processing}
                                    aria-invalid={Boolean(
                                        errors.current_password,
                                    )}
                                    className={inputClass}
                                />
                            </div>

                            {errors.current_password && (
                                <p
                                    role="alert"
                                    className="mt-2 text-xs text-red-500"
                                >
                                    {errors.current_password}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-5">
                            <button
                                type="button"
                                onClick={cancel}
                                disabled={processing}
                                className="rounded-lg border border-line px-5 py-2.5 text-sm font-medium text-secondary transition-colors hover:bg-hover"
                            >
                                Cancelar
                            </button>

                            <button
                                type="submit"
                                disabled={processing}
                                className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
                            >
                                {processing ? (
                                    <LoaderCircle
                                        size={17}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <Save size={17} strokeWidth={1.7} />
                                )}

                                {processing
                                    ? 'Guardando...'
                                    : 'Guardar cambios'}
                            </button>
                        </div>
                    </>
                )}
            </form>
        </section>
    );
}