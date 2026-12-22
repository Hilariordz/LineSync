import { router } from '@inertiajs/react';
import {
    Plus,
    Clock3,
    CalendarClock,
    CircleCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import DashboardLayout from '../../../layouts/DashboardLayout';
import { useConfirm } from '../../../hooks/useConfirm';

import ShiftCard from './ShiftCard';
import ShiftForm from './ShiftForm';
import ShiftTimeline from './ShiftTimeline';

import {
    isCurrentShift,
    type Shift,
    type ShiftPageProps,
} from './types';

function getPlantMinutes(timezone: string): number {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: timezone,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(new Date());

    const hours = Number(
        parts.find((part) => part.type === 'hour')?.value ?? 0,
    );

    const minutes = Number(
        parts.find((part) => part.type === 'minute')?.value ?? 0,
    );

    return hours * 60 + minutes;
}

export default function Index({
    shifts,
    timezone,
}: ShiftPageProps) {
    const { confirm } = useConfirm();

    const [formOpen, setFormOpen] = useState(false);
    const [selectedShift, setSelectedShift] =
        useState<Shift | null>(null);

    const [currentMinutes, setCurrentMinutes] = useState(
        () => getPlantMinutes(timezone),
    );

    useEffect(() => {
        function updateTime() {
            setCurrentMinutes(getPlantMinutes(timezone));
        }

        updateTime();

        const timer = window.setInterval(updateTime, 10000);

        document.addEventListener('visibilitychange', updateTime);

        return () => {
            window.clearInterval(timer);

            document.removeEventListener(
                'visibilitychange',
                updateTime,
            );
        };
    }, [timezone]);

    const activeShifts = shifts.filter(
        (shift) => shift.is_active,
    );

    const currentShift = activeShifts.find((shift) =>
        isCurrentShift(shift, currentMinutes),
    );

    function openCreate() {
        setSelectedShift(null);
        setFormOpen(true);
    }

    function openEdit(shift: Shift) {
        setSelectedShift(shift);
        setFormOpen(true);
    }

    function closeForm() {
        setFormOpen(false);
        setSelectedShift(null);
    }

    function toggleStatus(shift: Shift) {
        const activating = !shift.is_active;

        confirm({
            title: activating
                ? '¿Activar turno?'
                : '¿Desactivar turno?',

            description: activating
                ? `El turno ${shift.name} volverá a estar disponible para producción.`
                : `El turno ${shift.name} dejará de estar disponible para iniciar producción. Se conservará su historial.`,

            variant: activating ? 'primary' : 'warning',

            confirmText: activating
                ? 'Activar turno'
                : 'Desactivar turno',

            onConfirm: (finish) => {
                router.put(
                    '/admin/shifts/status',
                    {
                        id: shift.id,
                        is_active: activating,
                    },
                    {
                        preserveScroll: true,

                        onSuccess: () => {
                            toast.success(
                                activating
                                    ? 'Turno activado correctamente'
                                    : 'Turno desactivado correctamente',
                            );
                        },

                        onError: (errors) => {
                            toast.error(
                                errors.is_active ??
                                    'No se pudo actualizar el turno.',
                            );
                        },

                        onFinish: () => finish(),
                    },
                );
            },
        });
    }

    return (
        <DashboardLayout
            title="Turnos"
            role="Administrador"
            description=""
            hideTitle
        >
            <div className="space-y-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight text-heading lg:text-3xl">
                            Turnos de trabajo
                        </h1>

                        <p className="mt-1.5 text-sm text-subtle">
                            Administra los horarios de producción de tu planta.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={openCreate}
                        className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-lg bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover sm:self-auto"
                    >
                        <Plus size={18} />
                        Agregar turno
                    </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    <section className="flex items-center gap-4 rounded-xl border border-line bg-panel p-5 shadow-sm">
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-accent">
                            <CalendarClock size={23} />
                        </div>

                        <div>
                            <p className="text-sm text-subtle">
                                Turnos registrados
                            </p>

                            <p className="mt-1 text-2xl font-semibold text-heading">
                                {shifts.length}
                            </p>
                        </div>
                    </section>

                    <section className="flex items-center gap-4 rounded-xl border border-line bg-panel p-5 shadow-sm">
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
                            <CircleCheck size={23} />
                        </div>

                        <div>
                            <p className="text-sm text-subtle">
                                Turnos activos
                            </p>

                            <p className="mt-1 text-2xl font-semibold text-heading">
                                {activeShifts.length}
                            </p>
                        </div>
                    </section>

                    <section className="flex min-w-0 items-center gap-4 rounded-xl border border-line bg-panel p-5 shadow-sm sm:col-span-2 xl:col-span-1">
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500">
                            <Clock3 size={23} />
                        </div>

                        <div className="min-w-0">
                            <p className="text-sm text-subtle">
                                Horario actual
                            </p>

                            <p className="mt-1 truncate text-xl font-semibold text-heading">
                                {currentShift?.name ?? 'Sin cobertura'}
                            </p>
                        </div>
                    </section>
                </div>

                <ShiftTimeline
                    shifts={shifts}
                    currentMinutes={currentMinutes}
                    timezone={timezone}
                />

                <section>
                    <div className="mb-4">
                        <h2 className="text-lg font-semibold tracking-tight text-heading">
                            Horarios configurados
                        </h2>

                        <p className="mt-1 text-sm text-subtle">
                            Consulta y modifica los turnos de trabajo.
                        </p>
                    </div>

                    {shifts.length > 0 ? (
                        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                            {shifts.map((shift) => (
                                <ShiftCard
                                    key={shift.id}
                                    shift={shift}
                                    current={isCurrentShift(
                                        shift,
                                        currentMinutes,
                                    )}
                                    onEdit={() => openEdit(shift)}
                                    onToggle={() => toggleStatus(shift)}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-panel px-6 py-16 text-center">
                            <div className="flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-accent">
                                <Clock3 size={30} />
                            </div>

                            <h3 className="mt-5 text-lg font-semibold text-heading">
                                Sin turnos registrados
                            </h3>

                            <p className="mt-2 max-w-sm text-sm text-subtle">
                                Registra el primer turno para comenzar a
                                configurar los horarios de producción.
                            </p>

                            <button
                                type="button"
                                onClick={openCreate}
                                className="mt-5 flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-hover"
                            >
                                <Plus size={17} />
                                Agregar turno
                            </button>
                        </div>
                    )}
                </section>
            </div>

            {formOpen && (
                <ShiftForm
                    shift={selectedShift}
                    onClose={closeForm}
                />
            )}
        </DashboardLayout>
    );
}