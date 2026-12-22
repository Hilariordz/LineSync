import { Clock3 } from 'lucide-react';

import {
    formatDuration,
    toMinutes,
    type Shift,
} from './types';

interface Props {
    shifts: Shift[];
    currentMinutes: number;
    timezone: string;
}

const colors = [
    'bg-primary',
    'bg-emerald-500',
    'bg-violet-500',
    'bg-orange-500',
    'bg-cyan-500',
    'bg-pink-500',
];

export default function ShiftTimeline({
    shifts,
    currentMinutes,
    timezone,
}: Props) {
    const active = shifts.filter((shift) => shift.is_active);

    const coveredMinutes = active.reduce(
        (total, shift) => total + shift.duration_minutes,
        0,
    );

    const uncoveredMinutes = Math.max(0, 1440 - coveredMinutes);

    const hours = Math.floor(currentMinutes / 60);
    const minutes = currentMinutes % 60;

    const currentTime =
        `${String(hours).padStart(2, '0')}:` +
        String(minutes).padStart(2, '0');

    return (
        <section className="rounded-2xl border border-line bg-panel p-5 shadow-sm lg:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h2 className="text-lg font-semibold tracking-tight text-heading">
                        Cobertura diaria
                    </h2>

                    <p className="mt-1 text-sm text-subtle">
                        Distribución de los turnos activos durante el día.
                    </p>
                </div>

                <div className="flex items-center gap-2 rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-heading">
                    <Clock3 size={16} />

                    <span className="font-mono font-medium">
                        {currentTime}
                    </span>

                    <span className="text-xs text-subtle">
                        {timezone}
                    </span>
                </div>
            </div>

            <div className="mt-8">
                <div className="relative">
                    <div className="relative h-9 overflow-hidden rounded-lg bg-zinc-500/10">
                        {active.map((shift, index) => {
                            const start = toMinutes(shift.start_time);
                            const end = toMinutes(shift.end_time);

                            const segments =
                                start > end
                                    ? [
                                          [start, 1440],
                                          [0, end],
                                      ]
                                    : [[start, end]];

                            return segments.map(([from, to]) => (
                                <div
                                    key={`${shift.id}-${from}`}
                                    title={`${shift.name} · ${shift.start_time} - ${shift.end_time}`}
                                    className={`absolute inset-y-0 flex items-center justify-center overflow-hidden border-r border-panel text-xs font-semibold text-white ${
                                        colors[index % colors.length]
                                    }`}
                                    style={{
                                        left: `${(from / 1440) * 100}%`,
                                        width: `${((to - from) / 1440) * 100}%`,
                                    }}
                                >
                                    {to - from >= 120 && (
                                        <span className="truncate px-1">
                                            {shift.code}
                                        </span>
                                    )}
                                </div>
                            ));
                        })}
                    </div>

                    <div
                        className="pointer-events-none absolute -top-2 -bottom-2 z-10 w-0.5 bg-heading"
                        style={{
                            left: `${(currentMinutes / 1440) * 100}%`,
                        }}
                    >
                        <span className="absolute -top-1 left-1/2 size-2.5 -translate-x-1/2 rounded-full bg-heading" />
                    </div>
                </div>

                <div className="mt-3 flex justify-between font-mono text-xs text-subtle">
                    {['00:00', '06:00', '12:00', '18:00', '24:00'].map(
                        (hour) => (
                            <span key={hour}>{hour}</span>
                        ),
                    )}
                </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
                {active.map((shift, index) => (
                    <div
                        key={shift.id}
                        className="flex items-center gap-2 text-sm text-subtle"
                    >
                        <span
                            className={`size-2.5 shrink-0 rounded-full ${
                                colors[index % colors.length]
                            }`}
                        />

                        {shift.name}
                    </div>
                ))}
            </div>

            <div className="mt-5 flex flex-wrap justify-between gap-3 border-t border-line pt-4 text-sm">
                <span className="text-subtle">
                    Cobertura configurada

                    <strong className="ml-2 font-semibold text-heading">
                        {formatDuration(coveredMinutes)}
                    </strong>
                </span>

                <span
                    className={
                        uncoveredMinutes
                            ? 'text-amber-500'
                            : 'text-emerald-600 dark:text-emerald-400'
                    }
                >
                    {uncoveredMinutes
                        ? `${formatDuration(uncoveredMinutes)} sin cobertura`
                        : 'Cobertura completa de 24 horas'}
                </span>
            </div>
        </section>
    );
}