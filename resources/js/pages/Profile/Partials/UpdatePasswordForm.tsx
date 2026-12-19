import { useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import {
    LockKeyhole,
    Eye,
    EyeOff,
    LoaderCircle,
    ShieldCheck,
    KeyRound,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { useConfirm } from '../../../hooks/useConfirm';

type PasswordField =
    | 'current_password'
    | 'password'
    | 'password_confirmation';

interface Field {
    key: PasswordField;
    label: string;
    placeholder: string;
    autoComplete: string;
}

const fields: Field[] = [
    {
        key: 'current_password',
        label: 'Contraseña actual',
        placeholder: 'Ingresa tu contraseña actual',
        autoComplete: 'current-password',
    },
    {
        key: 'password',
        label: 'Nueva contraseña',
        placeholder: 'Ingresa tu nueva contraseña',
        autoComplete: 'new-password',
    },
    {
        key: 'password_confirmation',
        label: 'Confirmar contraseña',
        placeholder: 'Repite tu nueva contraseña',
        autoComplete: 'new-password',
    },
];

export default function UpdatePasswordForm() {
    const { confirm } = useConfirm();
    const [editing, setEditing] = useState(false);

    const [visible, setVisible] = useState<
        Record<PasswordField, boolean>
    >({
        current_password: false,
        password: false,
        password_confirmation: false,
    });

    const {
        data,
        setData,
        put,
        processing,
        errors,
        reset,
        clearErrors,
    } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    function toggleVisibility(field: PasswordField) {
        setVisible((previous) => ({
            ...previous,
            [field]: !previous[field],
        }));
    }

    function hidePasswords() {
        setVisible({
            current_password: false,
            password: false,
            password_confirmation: false,
        });
    }

    function cancel() {
        reset();
        clearErrors();
        hidePasswords();
        setEditing(false);
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (processing) return;

        if (data.password !== data.password_confirmation) {
            toast.error('Las contraseñas no coinciden.');
            return;
        }

        if (data.current_password === data.password) {
            toast.error('La nueva contraseña debe ser diferente.');
            return;
        }

        confirm({
            title: '¿Actualizar contraseña?',
            description:
                'Tu contraseña actual dejará de funcionar. Utiliza la nueva contraseña en tu próximo inicio de sesión.',
            confirmText: 'Actualizar contraseña',
            cancelText: 'Cancelar',
            variant: 'warning',

            onConfirm: (finish) => {
                put('/profile/password', {
                    preserveScroll: true,

                    onSuccess: (page) => {
                        if (page.component !== 'Profile/Index') return;

                        setEditing(false);

                        toast.success('Contraseña actualizada correctamente');
                    },

                    onError: () => {
                        toast.error('No se pudo actualizar la contraseña.');
                    },

                    onFinish: () => {
                        reset();
                        hidePasswords();
                        finish();
                    },
                });
            },
        });
    }

    return (
        <section className="rounded-2xl border border-line bg-panel p-6 shadow-xs sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
                        <ShieldCheck size={21} strokeWidth={1.7} />
                    </div>

                    <div>
                        <h2 className="text-base font-semibold text-heading">
                            Seguridad
                        </h2>

                        <p className="mt-1 text-sm text-subtle">
                            Administra la contraseña de tu cuenta.
                        </p>
                    </div>
                </div>

                {!editing && (
                    <button
                        type="button"
                        onClick={() => setEditing(true)}
                        className="flex items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm font-medium text-heading transition-colors hover:bg-hover"
                    >
                        <KeyRound size={16} strokeWidth={1.7} />
                        Cambiar contraseña
                    </button>
                )}
            </div>

            {editing && (
                <form
                    onSubmit={handleSubmit}
                    className="mt-7 space-y-5"
                >
                    {fields.map((field) => (
                        <div key={field.key} className="max-w-lg">
                            <label
                                htmlFor={`security-${field.key}`}
                                className="mb-2 block text-sm font-medium text-heading"
                            >
                                {field.label}
                            </label>

                            <div className="relative">
                                <LockKeyhole
                                    size={18}
                                    strokeWidth={1.7}
                                    className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-heading"
                                />

                                <input
                                    id={`security-${field.key}`}
                                    type={
                                        visible[field.key]
                                            ? 'text'
                                            : 'password'
                                    }
                                    autoComplete={field.autoComplete}
                                    placeholder={field.placeholder}
                                    value={data[field.key]}
                                    onChange={(event) =>
                                        setData(
                                            field.key,
                                            event.target.value,
                                        )
                                    }
                                    minLength={
                                        field.key === 'current_password'
                                            ? undefined
                                            : 12
                                    }
                                    required
                                    disabled={processing}
                                    aria-invalid={Boolean(
                                        errors[field.key],
                                    )}
                                    className="h-11 w-full rounded-lg border border-line bg-canvas px-11 text-sm text-heading outline-none transition-colors placeholder:text-subtle focus:border-primary focus:ring-3 focus:ring-primary/10 aria-invalid:border-red-500"
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        toggleVisibility(field.key)
                                    }
                                    aria-label={
                                        visible[field.key]
                                            ? 'Ocultar contraseña'
                                            : 'Mostrar contraseña'
                                    }
                                    className="absolute top-1/2 right-4 -translate-y-1/2 text-secondary transition-colors hover:text-heading"
                                >
                                    {visible[field.key] ? (
                                        <EyeOff size={18} strokeWidth={1.7} />
                                    ) : (
                                        <Eye size={18} strokeWidth={1.7} />
                                    )}
                                </button>
                            </div>

                            {field.key === 'password' && (
                                <p className="mt-2 text-xs text-subtle">
                                    Utiliza al menos 12 caracteres.
                                </p>
                            )}

                            {errors[field.key] && (
                                <p
                                    role="alert"
                                    className="mt-2 text-xs text-red-500"
                                >
                                    {errors[field.key]}
                                </p>
                            )}
                        </div>
                    ))}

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
                                <LockKeyhole
                                    size={17}
                                    strokeWidth={1.7}
                                />
                            )}

                            {processing
                                ? 'Actualizando...'
                                : 'Actualizar contraseña'}
                        </button>
                    </div>
                </form>
            )}
        </section>
    );
}