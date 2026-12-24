import UserAvatar from '../../../components/ui/UserAvatar';
import { useForm } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import {
    Check,
    Hash,
    Workflow,
    X,
    ShieldCheck,
    Users,
} from 'lucide-react';
import toast from 'react-hot-toast';

import FieldIcon from '../../../components/ui/FieldIcon';

export interface Staff {
    photo: string | null;
    id: number;
    name: string;
    email: string;
    slug: 'supervisor' | 'leader';
    is_active: boolean;
}

export interface ProductionLine {
    archived: boolean;
    has_shift_runs: boolean;
    id: number;
    name: string;
    code: string;
    description: string;
    is_active: boolean;
    staff_ids: string;
}

interface Props {
    line: ProductionLine | null;
    staff: Staff[];
    onClose: () => void;
}

export function getAssignedStaff(
    line: ProductionLine | null,
    staff: Staff[],
) {
    const ids = new Set(
        line?.staff_ids.split(',').filter(Boolean).map(Number),
    );

    return staff.filter((person) => ids.has(person.id));
}

export default function ProductionLineForm({
    line,
    staff,
    onClose,
}: Props) {
    const drawer = useRef<HTMLDialogElement>(null);
    const confirmation = useRef<HTMLDialogElement>(null);
    const nameInput = useRef<HTMLInputElement>(null);

    const assigned = getAssignedStaff(line, staff);

    const form = useForm({
        id: line?.id ?? null,
        name: line?.name ?? '',
        code: line?.code ?? '',
        description: line?.description ?? '',
        staff_ids: assigned
            .filter((person) => person.is_active)
            .map((person) => person.id),
    });

    const input =
        'h-11 w-full rounded-lg border border-line bg-canvas pr-3 pl-10 text-heading outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20';

    const primaryButton =
        'rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50';

    const secondaryButton =
        'rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-heading transition hover:bg-hover disabled:opacity-50';

    useEffect(() => {
        const panel = drawer.current!;

        panel.showModal();

        nameInput.current?.focus({
            preventScroll: true,
        });

        return () => panel.close();
    }, []);

    function toggleStaff(id: number) {
        const selected = form.data.staff_ids;

        form.setData(
            'staff_ids',
            selected.includes(id)
                ? selected.filter((item) => item !== id)
                : [...selected, id],
        );
    }

    function save() {
        if (form.processing) return;

        const options = {
            preserveScroll: true,

            onSuccess: () => {
                toast.success(
                    line
                        ? 'Línea actualizada correctamente'
                        : 'Línea registrada correctamente',
                );

                onClose();
            },

            onError: () => {
                toast.error('Revisa los datos del formulario.');
            },

            onFinish: () => {
                confirmation.current?.close();
            },
        };

        if (line) {
            form.put('/admin/production-lines', options);
        } else {
            form.post('/admin/production-lines', options);
        }
    }

    return (
        <dialog
            ref={drawer}
            aria-labelledby="production-line-title"
            className="account-drawer fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-md border-l border-line bg-panel p-0 text-heading shadow-2xl backdrop:bg-black/45"
            onCancel={(event) => {
                event.preventDefault();

                if (!form.processing) onClose();
            }}
        >
            <form
                className="flex h-full min-h-0 flex-col"
                onSubmit={(event) => {
                    event.preventDefault();

                    if (!form.processing) {
                        confirmation.current?.showModal();
                    }
                }}
            >
                <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-6 py-4">
                    <h2
                        id="production-line-title"
                        className="text-xl font-semibold tracking-tight"
                    >
                        {line ? 'Editar línea' : 'Agregar línea'}
                    </h2>

                    <button
                        type="button"
                        aria-label="Cerrar formulario"
                        onClick={onClose}
                        disabled={form.processing}
                        className="grid size-10 place-items-center rounded-lg text-secondary transition hover:bg-hover"
                    >
                        <X size={19} />
                    </button>
                </header>

                <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain p-6">
                    <div className="space-y-5 text-sm">
                        <label className="block">
                            Nombre de la línea

                            <FieldIcon icon={Workflow}>
                                <input
                                    ref={nameInput}
                                    type="text"
                                    required
                                    maxLength={255}
                                    placeholder="Air Vent Passenger"
                                    className={input}
                                    value={form.data.name}
                                    onChange={(event) =>
                                        form.setData(
                                            'name',
                                            event.target.value,
                                        )
                                    }
                                />
                            </FieldIcon>

                            {form.errors.name && (
                                <span className="mt-1 block text-xs text-danger">
                                    {form.errors.name}
                                </span>
                            )}
                        </label>

                        <label className="block">
                            Código

                            <FieldIcon icon={Hash}>
                                <input
                                    type="text"
                                    required
                                    maxLength={255}
                                    placeholder="AVP-01"
                                    className={input}
                                    value={form.data.code}
                                    onChange={(event) =>
                                        form.setData(
                                            'code',
                                            event.target.value.toUpperCase(),
                                        )
                                    }
                                />
                            </FieldIcon>

                            {form.errors.code && (
                                <span className="mt-1 block text-xs text-danger">
                                    {form.errors.code}
                                </span>
                            )}
                        </label>

                        <label className="block">
                            Descripción

                            <span className="ml-1 text-xs text-secondary">
                                (Opcional)
                            </span>

                            <textarea
                                rows={3}
                                placeholder="Descripción de la línea de producción..."
                                className="mt-2 w-full resize-none rounded-lg border border-line bg-canvas px-3 py-3 text-sm text-heading outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
                                value={form.data.description}
                                onChange={(event) =>
                                    form.setData(
                                        'description',
                                        event.target.value,
                                    )
                                }
                            />
                        </label>
                    </div>

                    <div className="border-t border-line" />

                    <div>
                        <h3 className="font-semibold text-heading">
                            Asignación de personal
                        </h3>

                        <p className="mt-1 text-sm text-secondary">
                            Selecciona al personal responsable de esta línea.
                        </p>
                    </div>

                    {(['supervisor', 'leader'] as const).map((role) => {
                        const people = staff.filter(
                            (person) =>
                                person.slug === role && person.is_active,
                        );

                        const Icon =
                            role === 'supervisor' ? ShieldCheck : Users;

                        const selectedCount = people.filter((person) =>
                            form.data.staff_ids.includes(person.id),
                        ).length;

                        return (
                            <fieldset
                                key={role}
                                className="min-w-0 space-y-3"
                            >
                                <legend className="mb-3 w-full">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Icon
                                                size={17}
                                                strokeWidth={1.7}
                                                className="text-accent"
                                            />

                                            <span className="text-sm font-medium">
                                                {role === 'supervisor'
                                                    ? 'Supervisores'
                                                    : 'Líderes de línea'}
                                            </span>
                                        </div>

                                        <span className="rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-accent">
                                            {selectedCount}
                                        </span>
                                    </div>
                                </legend>

                                {people.map((person) => (
                                    <label
                                        key={person.id}
                                        className="flex cursor-pointer items-center gap-3 rounded-xl border border-line p-3 transition hover:bg-hover has-checked:border-accent has-checked:bg-accent/5"
                                    >
                                        <input
                                            type="checkbox"
                                            className="peer sr-only"
                                            checked={form.data.staff_ids.includes(
                                                person.id,
                                            )}
                                            onChange={() =>
                                                toggleStaff(person.id)
                                            }
                                        />

                                        <span className="grid size-5 shrink-0 place-items-center rounded-md border border-line bg-canvas text-transparent transition peer-checked:border-primary peer-checked:bg-primary peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                                            <Check
                                                size={14}
                                                strokeWidth={3}
                                            />
                                        </span>

                                        <UserAvatar name={person.name} photo={person.photo} />
                                        <span className="min-w-0">
                                            <span className="block text-sm font-medium wrap-anywhere text-heading">
                                                {person.name}
                                            </span>

                                            <span className="mt-0.5 block text-xs wrap-anywhere text-secondary">
                                                {person.email}
                                            </span>
                                        </span>
                                    </label>
                                ))}

                                {people.length === 0 && (
                                    <div className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-secondary">
                                        Sin personal disponible.
                                    </div>
                                )}
                            </fieldset>
                        );
                    })}

                    {form.errors.staff_ids && (
                        <p className="text-sm text-danger">
                            {form.errors.staff_ids}
                        </p>
                    )}

                    {assigned.some((person) => !person.is_active) && (
                        <p className="text-xs text-secondary">
                            Se conservarán las asignaciones de usuarios
                            suspendidos.
                        </p>
                    )}
                </div>

                <footer className="flex shrink-0 flex-wrap justify-end gap-3 border-t border-line px-6 py-5">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={form.processing}
                        className={secondaryButton}
                    >
                        Cancelar
                    </button>

                    <button
                        type="submit"
                        disabled={form.processing}
                        className={primaryButton}
                    >
                        {line ? 'Guardar cambios' : 'Crear línea'}
                    </button>
                </footer>
            </form>

            <dialog
                ref={confirmation}
                aria-labelledby="confirm-line-title"
                className="fixed inset-0 m-auto w-11/12 max-w-sm rounded-2xl border border-line bg-panel p-6 text-heading shadow-xl backdrop:bg-black/50"
                onCancel={(event) => {
                    event.stopPropagation();

                    if (form.processing) {
                        event.preventDefault();
                    }
                }}
            >
                <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-primary/10 text-accent">
                    <Workflow size={24} strokeWidth={1.7} />
                </div>

                <h3
                    id="confirm-line-title"
                    className="text-lg font-semibold tracking-tight"
                >
                    {line
                        ? '¿Guardar los cambios?'
                        : '¿Registrar esta línea?'}
                </h3>

                <p className="mt-2 text-sm text-secondary">
                    {line
                        ? 'Se actualizará la información y el personal asignado.'
                        : 'Se registrará una nueva línea de producción en tu planta.'}
                </p>

                <div className="mt-5 space-y-2 rounded-xl border border-line bg-canvas p-4">
                    <p className="text-sm font-medium wrap-anywhere">
                        {form.data.name}
                    </p>

                    <p className="font-mono text-xs wrap-anywhere text-secondary">
                        {form.data.code}
                    </p>

                    <p className="text-xs text-secondary">
                        {form.data.staff_ids.length} personas activas asignadas
                    </p>
                </div>

                <div className="mt-6 flex flex-wrap justify-end gap-2">
                    <button
                        type="button"
                        disabled={form.processing}
                        onClick={() => confirmation.current?.close()}
                        className={secondaryButton}
                    >
                        Volver
                    </button>

                    <button
                        type="button"
                        disabled={form.processing}
                        onClick={save}
                        className={primaryButton}
                    >
                        {form.processing
                            ? 'Guardando...'
                            : 'Confirmar'}
                    </button>
                </div>
            </dialog>
        </dialog>
    );
}