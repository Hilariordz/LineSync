import { useForm } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import FieldIcon from '../../../components/ui/FieldIcon';
import { UserRound, Mail, KeyRound, ShieldCheck, Check, X } from 'lucide-react';
import toast from 'react-hot-toast';

export interface EditableAccount {
    id: number;
    name: string;
    email: string;
    role_slug: string;
    line_ids: string;
}

export interface LineOption {
    id: number;
    name: string;
    is_active: boolean;
}

export default function AccountForm({
    user,
    lines,
    onClose,
}: {
    user: EditableAccount | null;
    lines: LineOption[];
    onClose: () => void;
}) {
    const drawer = useRef<HTMLDialogElement>(null);
    const nameInput = useRef<HTMLInputElement>(null);
    const form = useForm({
        name: user?.name ?? '',
        email: user?.email ?? '',
        role: user?.role_slug ?? '',
        password: '',
        line_ids: user?.line_ids ? user.line_ids.split(',').map(Number) : [],
    });

    useEffect(() => {
        const panel = drawer.current!;
        panel.showModal();
        nameInput.current?.focus({ preventScroll: true });
        return () => panel.close();
    }, []);
    const input =
        'h-11 w-full rounded-lg border border-line bg-canvas pl-10 pr-3 text-heading outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20';
    const options = {
        preserveScroll: true,
        onSuccess: () => {
            toast.success(user ? 'Usuario actualizado' : 'Usuario agregado');
            onClose();
        },
        onFinish: () => form.reset('password'),
    };

    return (
        <dialog
            ref={drawer}
            aria-labelledby="account-form-title"
            className="account-drawer fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-md border-l border-line bg-panel p-0 text-heading shadow-2xl backdrop:bg-black/45"
            onCancel={(event) => {
                event.preventDefault();
                if (!form.processing) onClose();
            }}
            onClick={(event) => {
                if (
                    event.target === event.currentTarget &&
                    event.clientX < event.currentTarget.getBoundingClientRect().left &&
                    !form.processing
                )
                    onClose();
            }}
        >
            <form
                aria-label={user ? 'Editar usuario' : 'Agregar usuario'}
                className="flex h-full min-h-0 flex-col"
                onSubmit={(event) => {
                    event.preventDefault();
                    if (form.processing) return;
                    if (user) {
                        form.transform(({ password: _password, ...account }) => account);
                        form.put(`/admin/users/${user.id}`, options);
                    } else {
                        form.post('/admin/users', options);
                    }
                }}
            >
                <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
                    <h2 id="account-form-title" className="text-xl font-semibold tracking-tight">
                        {user ? 'Editar usuario' : 'Agregar usuario'}
                    </h2>
                    <button
                        type="button"
                        aria-label="Cerrar formulario"
                        onClick={onClose}
                        disabled={form.processing}
                        className="grid size-10 place-items-center rounded-lg text-secondary hover:bg-hover"
                    >
                        <X size={19} />
                    </button>
                </header>
                <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain p-5 sm:p-6">
                    <div className="grid gap-4 text-sm">
                        <label>
                            Nombre completo
                            <FieldIcon icon={UserRound}>
                                <input
                                    ref={nameInput}
                                    className={input}
                                    required
                                    maxLength={100}
                                    value={form.data.name}
                                    onChange={(e) => form.setData('name', e.target.value)}
                                />
                            </FieldIcon>
                        </label>
                        <label>
                            Correo electrónico
                            <FieldIcon icon={Mail}>
                                <input
                                    className={input}
                                    type="email"
                                    required
                                    maxLength={255}
                                    value={form.data.email}
                                    onChange={(e) => form.setData('email', e.target.value)}
                                />
                            </FieldIcon>
                        </label>
                        <label>
                            Rol
                            <FieldIcon icon={ShieldCheck} select>
                                <select
                                    className={`${input} appearance-none pr-10`}
                                    required
                                    value={form.data.role}
                                    onChange={(e) => form.setData('role', e.target.value)}
                                >
                                    <option value="">Seleccionar rol</option>
                                    <option value="admin">Administrador</option>
                                    <option value="supervisor">Supervisor</option>
                                    <option value="leader">Líder de línea</option>
                                </select>
                            </FieldIcon>
                        </label>
                        {!user && (
                            <label>
                                Contraseña inicial (mínimo 12 caracteres)
                                <FieldIcon icon={KeyRound}>
                                    <input
                                        className={input}
                                        type="password"
                                        autoComplete="new-password"
                                        required
                                        minLength={12}
                                        value={form.data.password}
                                        onChange={(e) => form.setData('password', e.target.value)}
                                    />
                                </FieldIcon>
                            </label>
                        )}
                    </div>
                    <fieldset className="text-sm">
                        <legend className="mb-2 font-medium">Líneas asignadas</legend>
                        <div className="grid gap-2">
                            {lines.map((line) => (
                                <label
                                    key={line.id}
                                    className="flex cursor-pointer items-center gap-3 rounded-lg border border-line px-3 py-2.5 transition hover:bg-hover has-checked:border-accent has-checked:bg-accent/5"
                                >
                                    <input
                                        type="checkbox"
                                        className="peer sr-only"
                                        checked={form.data.line_ids.includes(line.id)}
                                        onChange={(e) =>
                                            form.setData(
                                                'line_ids',
                                                e.target.checked
                                                    ? [...form.data.line_ids, line.id]
                                                    : form.data.line_ids.filter((id) => id !== line.id),
                                            )
                                        }
                                    />
                                    <span
                                        aria-hidden="true"
                                        className="grid size-5 shrink-0 place-items-center rounded-md border border-line bg-canvas text-transparent peer-checked:border-primary peer-checked:bg-primary peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2"
                                    >
                                        <Check size={14} strokeWidth={3} />
                                    </span>
                                    {line.name}
                                    {!line.is_active && ' (inactiva)'}
                                </label>
                            ))}
                            {!lines.length && <span className="text-secondary">Sin líneas en esta planta</span>}
                        </div>
                    </fieldset>
                    {Object.values(form.errors).map((message, i) => (
                        <p key={i} role="alert" className="text-sm text-danger">
                            {message}
                        </p>
                    ))}
                </div>
                <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-line px-5 py-4 sm:px-6">
                    <button
                        type="submit"
                        disabled={form.processing}
                        className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                    >
                        {user ? 'Guardar cambios' : 'Crear usuario'}
                    </button>
                    <button
                        type="button"
                        disabled={form.processing}
                        className="rounded-lg border border-line px-4 py-2 text-sm"
                        onClick={onClose}
                    >
                        Cancelar
                    </button>
                </footer>
            </form>
        </dialog>
    );
}
