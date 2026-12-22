import { useForm } from '@inertiajs/react';
import {
    X,
    Clock3,
    Moon,
    Save,
    CalendarClock,
} from 'lucide-react';
import { useEffect, useRef, type FormEvent } from 'react';
import toast from 'react-hot-toast';

import {
    formatDuration,
    toMinutes,
    type Shift,
} from './types';

interface Props {
    shift: Shift | null;
    onClose: () => void;
}

export default function ShiftForm({
    shift,
    onClose,
}: Props) {
    const drawer = useRef<HTMLDialogElement>(null);
    const confirmation = useRef<HTMLDialogElement>(null);

    const editing = Boolean(shift);

    const form = useForm({
        id: shift?.id ?? null,
        name: shift?.name ?? '',
        code: shift?.code ?? '',
        start_time: shift?.start_time ?? '',
        end_time: shift?.end_time ?? '',
    });

    useEffect(() => {
        const panel = drawer.current;

        panel?.showModal();

        return () => {
            panel?.close();
        };
    }, []);

    const hasSchedule =
        Boolean(form.data.start_time) &&
        Boolean(form.data.end_time);

    const start = hasSchedule
        ? toMinutes(form.data.start_time)
        : 0;

    const end = hasSchedule
        ? toMinutes(form.data.end_time)
        : 0;

    const overnight = hasSchedule && end < start;

    const duration = hasSchedule
        ? (end - start + 1440) % 1440
        : 0;

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (form.processing) return;

        form.clearErrors();

        if (!form.data.name.trim()) {
            form.setError('name', 'Ingresa el nombre del turno.');
            return;
        }

        if (!form.data.code.trim()) {
            form.setError('code', 'Ingresa el código del turno.');
            return;
        }

        if (!duration) {
            form.setError(
                'end_time',
                'La hora de salida debe ser distinta a la entrada.',
            );
            return;
        }

        confirmation.current?.showModal();
    }

    function save() {
        if (form.processing) return;

        const options = {
            preserveScroll: true,

            onSuccess: () => {
                toast.success(
                    editing
                        ? 'Turno actualizado correctamente'
                        : 'Turno registrado correctamente',
                );

                onClose();
            },

            onError: () => {
                toast.error('Revisa los datos del turno.');
            },

            onFinish: () => {
                confirmation.current?.close();
            },
        };

        if (editing) {
            form.put('/admin/shifts', options);
        } else {
            form.post('/admin/shifts', options);
        }
    }

    const inputClass = `
        mt-2 h-11 w-full rounded-lg border border-line
        bg-canvas px-3 text-sm text-heading
        outline-none transition-colors
        placeholder:text-subtle
        focus:border-primary focus:ring-2
        focus:ring-primary/15
    `;

    return (
        <dialog
            ref={drawer}
            aria-labelledby="shift-form-title"
            onCancel={(event) => {
                event.preventDefault();

                if (!form.processing) onClose();
            }}
            className="account-drawer fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-md border-l border-line bg-panel p-0 text-heading shadow-2xl backdrop:bg-black/45"
        >
            <form
                onSubmit={handleSubmit}
                className="flex h-full flex-col"
            >
                <header className="flex items-center justify-between border-b border-line p-6">
                    <div>
                        <h2
                            id="shift-form-title"
                            className="text-xl font-semibold tracking-tight"
                        >
                            {editing ? 'Editar turno' : 'Agregar turno'}
                        </h2>

                        <p className="mt-1 text-sm text-subtle">
                            Configura el horario de trabajo.
                        </p>
                    </div>

                    <button
                        type="button"
                        aria-label="Cerrar formulario"
                        disabled={form.processing}
                        onClick={onClose}
                        className="rounded-lg p-2 text-subtle hover:bg-hover"
                    >
                        <X size={20} />
                    </button>
                </header>

                <fieldset
                    disabled={form.processing}
                    className="min-h-0 min-w-0 flex-1 space-y-6 overflow-y-auto p-6"
                >
                    <div>
                        <label
                            htmlFor="shift-name"
                            className="text-sm font-medium"
                        >
                            Nombre del turno
                        </label>

                        <input
                            id="shift-name"
                            type="text"
                            required
                            maxLength={255}
                            placeholder="Ej. Matutino"
                            value={form.data.name}
                            onChange={(event) =>
                                form.setData('name', event.target.value)
                            }
                            className={inputClass}
                        />

                        {form.errors.name && (
                            <p className="mt-2 text-xs text-danger">
                                {form.errors.name}
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="shift-code"
                            className="text-sm font-medium"
                        >
                            Código
                        </label>

                        <input
                            id="shift-code"
                            type="text"
                            required
                            maxLength={64}
                            placeholder="Ej. T1"
                            value={form.data.code}
                            onChange={(event) =>
                                form.setData(
                                    'code',
                                    event.target.value.toUpperCase(),
                                )
                            }
                            className={`${inputClass} font-mono`}
                        />

                        {form.errors.code && (
                            <p className="mt-2 text-xs text-danger">
                                {form.errors.code}
                            </p>
                        )}
                    </div>

                    <div className="border-t border-line pt-6">
                        <div className="mb-4 flex items-center gap-2">
                            <Clock3 size={18} className="text-accent" />

                            <h3 className="font-medium">
                                Horario del turno
                            </h3>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="min-w-0">
                                <label
                                    htmlFor="shift-start"
                                    className="text-sm font-medium"
                                >
                                    Entrada
                                </label>

                                <input
                                    id="shift-start"
                                    type="time"
                                    required
                                    step={60}
                                    value={form.data.start_time}
                                    onChange={(event) =>
                                        form.setData(
                                            'start_time',
                                            event.target.value,
                                        )
                                    }
                                    className={inputClass}
                                />
                            </div>

                            <div className="min-w-0">
                                <label
                                    htmlFor="shift-end"
                                    className="text-sm font-medium"
                                >
                                    Salida
                                </label>

                                <input
                                    id="shift-end"
                                    type="time"
                                    required
                                    step={60}
                                    value={form.data.end_time}
                                    onChange={(event) =>
                                        form.setData(
                                            'end_time',
                                            event.target.value,
                                        )
                                    }
                                    className={inputClass}
                                />
                            </div>
                        </div>

                        {form.errors.start_time && (
                            <p className="mt-2 text-xs text-danger">
                                {form.errors.start_time}
                            </p>
                        )}

                        {form.errors.end_time && (
                            <p className="mt-2 text-xs text-danger">
                                {form.errors.end_time}
                            </p>
                        )}
                    </div>

                    {hasSchedule && duration > 0 && (
                        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2 text-sm text-subtle">
                                    <CalendarClock size={18} />
                                    Duración total
                                </div>

                                <span className="text-lg font-semibold text-accent">
                                    {formatDuration(duration)}
                                </span>
                            </div>

                            {overnight && (
                                <div className="mt-3 flex items-center gap-2 border-t border-primary/15 pt-3 text-xs text-subtle">
                                    <Moon size={15} />
                                    El turno termina al día siguiente.
                                </div>
                            )}
                        </div>
                    )}

                    {!editing && (
                        <p className="text-xs leading-5 text-subtle">
                            El turno se registrará como activo. Su horario
                            debe estar disponible dentro de la planta.
                        </p>
                    )}
                </fieldset>

                <footer className="flex justify-end gap-3 border-t border-line p-5">
                    <button
                        type="button"
                        disabled={form.processing}
                        onClick={onClose}
                        className="rounded-lg border border-line px-4 py-2.5 text-sm font-medium hover:bg-hover"
                    >
                        Cancelar
                    </button>

                    <button
                        type="submit"
                        disabled={form.processing}
                        className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50"
                    >
                        <Save size={16} />

                        {form.processing
                            ? 'Guardando...'
                            : editing
                              ? 'Guardar cambios'
                              : 'Crear turno'}
                    </button>
                </footer>
            </form>

            <dialog
                ref={confirmation}
                aria-labelledby="shift-confirm-title"
                onCancel={(event) => {
                    event.stopPropagation();

                    if (form.processing) {
                        event.preventDefault();
                    }
                }}
                className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-line bg-panel p-6 text-heading shadow-2xl backdrop:bg-black/50"
            >
                <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-primary/10 text-accent">
                    <CalendarClock size={24} />
                </div>

                <h3
                    id="shift-confirm-title"
                    className="text-lg font-semibold"
                >
                    {editing
                        ? '¿Guardar los cambios?'
                        : '¿Registrar este turno?'}
                </h3>

                <p className="mt-2 text-sm leading-6 text-subtle">
                    Confirma los datos del turno antes de continuar.
                </p>

                <div className="mt-4 rounded-xl border border-line bg-canvas p-4">
                    <p className="wrap-anywhere font-medium">
                        {form.data.name}
                    </p>

                    <p className="mt-1 font-mono text-sm text-subtle">
                        {form.data.start_time} — {form.data.end_time}
                    </p>

                    <p className="mt-1 text-sm text-subtle">
                        Duración de {formatDuration(duration)}
                    </p>
                </div>

                <div className="mt-6 flex justify-end gap-3">
                    <button
                        type="button"
                        disabled={form.processing}
                        onClick={() => confirmation.current?.close()}
                        className="rounded-lg border border-line px-4 py-2.5 text-sm hover:bg-hover"
                    >
                        Cancelar
                    </button>

                    <button
                        type="button"
                        disabled={form.processing}
                        onClick={save}
                        className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50"
                    >
                        {form.processing ? 'Guardando...' : 'Confirmar'}
                    </button>
                </div>
            </dialog>
        </dialog>
    );
}