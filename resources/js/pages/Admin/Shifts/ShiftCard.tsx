import { router } from '@inertiajs/react';
import {
    Sun,
    Sunset,
    Moon,
    Clock3,
    Pencil,
    Power,
    ArrowRight,
    Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { useConfirm } from '../../../hooks/useConfirm';

import {
    formatDuration,
    toMinutes,
    type Shift,
} from './types';

interface Props {
    shift: Shift;
    current: boolean;
    onEdit: () => void;
    onToggle: () => void;
}

export default function ShiftCard({
    shift,
    current,
    onEdit,
    onToggle,
}: Props) {
    const { confirm } = useConfirm();

    const start = toMinutes(shift.start_time);

    const appearance =
        start >= 300 && start < 720
            ? {
                  icon: Sun,
                  color: 'bg-amber-500/10 text-amber-500',
              }
            : start >= 720 && start < 1200
              ? {
                    icon: Sunset,
                    color: 'bg-orange-500/10 text-orange-500',
                }
              : {
                    icon: Moon,
                    color: 'bg-violet-500/10 text-violet-500',
                };

    const Icon = appearance.icon;

    function deleteShift() {
        confirm({
            title: '¿Eliminar turno?',

            description: `Estás a punto de eliminar permanentemente el turno ${shift.name} (${shift.code}), con horario de ${shift.start_time} a ${shift.end_time}. Esta acción es irreversible.`,

            variant: 'danger',

            confirmText: 'Eliminar turno',

            onConfirm: (finish) => {
                router.delete('/admin/shifts', {
                    data: {
                        id: shift.id,
                    },

                    preserveScroll: true,

                    onSuccess: () => {
                        toast.success(
                            'Turno eliminado correctamente',
                        );
                    },

                    onError: (errors) => {
                        toast.error(
                            errors.id ??
                                'No se pudo eliminar el turno.',
                        );
                    },

                    onFinish: () => finish(),
                });
            },
        });
    }

    return (
        <article
            className={`flex min-w-0 flex-col rounded-2xl border bg-panel shadow-sm transition-colors ${
                current
                    ? 'border-primary/60 ring-1 ring-primary/20'
                    : 'border-line'
            }`}
        >
            <div className="flex-1 p-5">
                <div className="flex items-start justify-between gap-3">
                    <div
                        className={`flex size-12 items-center justify-center rounded-xl ${appearance.color}`}
                    >
                        <Icon size={24} strokeWidth={1.7} />
                    </div>

                    <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                            shift.is_active
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                : 'bg-zinc-500/10 text-subtle'
                        }`}
                    >
                        <span className="size-1.5 rounded-full bg-current" />

                        {shift.is_active ? 'Activo' : 'Inactivo'}
                    </span>
                </div>

                <div className="mt-5">
                    <h3 className="wrap-anywhere text-xl font-semibold tracking-tight text-heading">
                        {shift.name}
                    </h3>

                    <p className="mt-1 wrap-anywhere font-mono text-xs text-subtle">
                        {shift.code}
                    </p>
                </div>

                <div className="mt-6 flex items-center justify-between gap-2 rounded-xl border border-line bg-canvas p-4">
                    <div>
                        <p className="text-xs text-subtle">
                            Entrada
                        </p>

                        <p className="mt-1 font-mono text-xl font-semibold text-heading">
                            {shift.start_time}
                        </p>
                    </div>

                    <ArrowRight
                        size={18}
                        className="shrink-0 text-subtle"
                    />

                    <div className="text-right">
                        <p className="text-xs text-subtle">
                            Salida
                        </p>

                        <p className="mt-1 font-mono text-xl font-semibold text-heading">
                            {shift.end_time}
                        </p>
                    </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm text-subtle">
                        <Clock3 size={16} />

                        {formatDuration(shift.duration_minutes)}
                    </div>

                    {shift.crosses_midnight && (
                        <span className="text-xs text-subtle">
                            Termina al día siguiente
                        </span>
                    )}
                </div>

                {current && (
                    <div className="mt-4 flex items-center gap-2 text-sm font-medium text-accent">
                        <span className="size-2 rounded-full bg-primary" />
                        Horario actual
                    </div>
                )}
            </div>

            <footer className="flex flex-wrap items-center gap-2 border-t border-line p-4">
                <button
                    type="button"
                    onClick={onEdit}
                    className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-line px-3 text-sm font-medium text-heading transition-colors hover:bg-hover"
                >
                    <Pencil size={16} />
                    Editar
                </button>

                <button
                    type="button"
                    onClick={onToggle}
                    className={`flex h-10 flex-1 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors ${
                        shift.is_active
                            ? 'bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 dark:text-amber-400'
                            : 'bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400'
                    }`}
                >
                    <Power size={16} />

                    {shift.is_active ? 'Desactivar' : 'Activar'}
                </button>

                <button
                    type="button"
                    onClick={deleteShift}
                    aria-label={`Eliminar turno ${shift.name}`}
                    title="Eliminar turno"
                    className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-red-500/20 bg-red-500/10 text-red-500 transition-colors hover:bg-red-500 hover:text-white"
                >
                    <Trash2 size={17} strokeWidth={1.8} />
                </button>
            </footer>
        </article>
    );
}