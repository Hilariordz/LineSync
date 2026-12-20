import { router, usePage, usePoll } from '@inertiajs/react';
import { useState, type ReactNode } from 'react';

import { useSelectedLine } from '../../layouts/DashboardLayout';

interface HourlyProduction {
    line_id: number;
    shift_name: string;
    shift_start: string;
    shift_end: string;
    production_date: string;
    is_open: boolean;
    is_demo: boolean;
    start_time: string | null;
    end_time: string | null;
    target_qty: number;
    ok_qty: number;
    ng_qty: number;
    downtime_minutes: number;
    recorded: boolean;
}

interface Hour {
    start: string;
    end: string;
    target: number;
    ok: number;
    ng: number;
    downtime: number;
    captures: number;
    blocks: number;
}

const number = new Intl.NumberFormat('es-MX');
const percent = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1, style: 'percent' });
const clock = new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

function groupHours(data: HourlyProduction[]) {
    const hours = new Map<string, Hour>();
    for (const row of data) {
        if (!row.start_time || !row.end_time) continue;
        const hour = hours.get(row.start_time) ?? {
            start: row.start_time,
            end: row.end_time,
            target: 0,
            ok: 0,
            ng: 0,
            downtime: 0,
            captures: 0,
            blocks: 0,
        };
        if (row.end_time > hour.end) hour.end = row.end_time;
        hour.blocks++;
        hour.target += row.target_qty;
        if (row.recorded) {
            hour.captures++;
            hour.ok += row.ok_qty;
            hour.ng += row.ng_qty;
            hour.downtime += row.downtime_minutes;
        }
        hours.set(hour.start, hour);
    }
    return Array.from(hours.values());
}

function HourBars({ hours }: { hours: Hour[] }) {
    const [tooltip, setTooltip] = useState<{ start: string; left: number } | null>(null);
    const active = hours.find((hour) => hour.start === tooltip?.start);
    const max = hours.reduce((value, hour) => Math.max(value, hour.ok, hour.target), 1);

    function show(hour: Hour, button: HTMLButtonElement) {
        const chart = button.closest('[data-hour-chart]')!.getBoundingClientRect();
        const bar = button.getBoundingClientRect();
        setTooltip({
            start: hour.start,
            left: Math.max(0, Math.min(bar.left - chart.left + bar.width / 2 - 96, chart.width - 192)),
        });
    }

    return (
        <div data-hour-chart className="relative mt-3">
            <div className="overflow-x-auto" onScroll={() => setTooltip(null)}>
                <div className="flex gap-2 border-b border-line pt-2" style={{ minWidth: hours.length * 48 }}>
                    {hours.map((hour) => {
                        const complete = hour.captures === hour.blocks;
                        const color =
                            !complete || !hour.target
                                ? 'bg-sky-500'
                                : hour.ok >= hour.target
                                  ? 'bg-emerald-500'
                                  : 'bg-amber-500';
                        return (
                            <button
                                key={hour.start}
                                type="button"
                                className="group min-w-10 flex-1 rounded-t-md px-1 pt-1 hover:bg-hover focus-visible:ring-2 focus-visible:ring-accent"
                                aria-label={`${hour.start}, meta ${hour.target}, ${hour.captures ? hour.ok + ' OK' : 'pendiente de captura'}`}
                                aria-describedby={active?.start === hour.start ? 'hour-details' : undefined}
                                onMouseEnter={(e) => show(hour, e.currentTarget)}
                                onMouseLeave={() => setTooltip(null)}
                                onFocus={(e) => show(hour, e.currentTarget)}
                                onBlur={() => setTooltip(null)}
                                onClick={(e) => show(hour, e.currentTarget)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Escape') setTooltip(null);
                                }}
                            >
                                <span className="mx-auto flex h-32 max-w-12 items-end justify-center gap-1">
                                    <span
                                        className={`w-2/3 rounded-t-sm ${color}`}
                                        style={{ height: `${(100 * hour.ok) / max}%` }}
                                    />
                                    <span
                                        className="w-1/4 rounded-t-sm bg-primary"
                                        style={{ height: `${(100 * hour.target) / max}%` }}
                                    />
                                </span>
                                <span className="block border-t border-line py-2 font-mono text-xs text-secondary">
                                    {hour.start.slice(11)}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>
            {active && tooltip && (
                <div
                    id="hour-details"
                    role="tooltip"
                    style={{ left: tooltip.left }}
                    className="pointer-events-none absolute bottom-10 z-10 w-48 max-w-full rounded-lg border border-line bg-panel p-3 text-xs text-secondary shadow-lg"
                >
                    <strong className="block text-heading">
                        {active.start.slice(11)} – {active.end.slice(11)}
                    </strong>
                    <p>
                        {active.start.slice(0, 10)} · {active.captures}/{active.blocks} capturas
                    </p>
                    <p className="mt-2">Meta: {number.format(active.target)}</p>
                    {active.captures ? (
                        <p>
                            OK: {number.format(active.ok)} · NG: {number.format(active.ng)}
                            <br />
                            Tiempo muerto: {active.downtime} min
                        </p>
                    ) : (
                        <p>Pendiente de captura</p>
                    )}
                </div>
            )}
        </div>
    );
}

function QualityChart({ ok, ng, demo }: { ok: number; ng: number; demo: boolean }) {
    const total = ok + ng;
    const share = total ? ok / total : 0;
    return (
        <section className="rounded-2xl border border-line bg-panel p-6 shadow-xs">
            <h2 className="text-lg font-semibold text-heading">Calidad de producción</h2>
            <p className="mt-1 text-sm text-secondary">{demo ? 'Piezas de demostración' : 'Piezas registradas'}</p>
            <div
                className="mx-auto my-6 grid size-40 place-items-center rounded-full bg-hover"
                style={
                    total
                        ? { background: `conic-gradient(#10b981 0 ${share * 100}%, #ef4444 ${share * 100}% 100%)` }
                        : undefined
                }
            >
                <div className="grid size-28 content-center rounded-full bg-panel text-center">
                    <strong className="text-2xl text-heading">{total ? percent.format(share) : '—'}</strong>
                    <span className="text-xs text-secondary">Piezas OK</span>
                </div>
            </div>
            {total ? (
                <div className="flex justify-between gap-2 text-sm text-heading">
                    <span>
                        <i className="mr-2 inline-block size-2 rounded-full bg-emerald-500" />
                        OK · {number.format(ok)}
                    </span>
                    <span>
                        <i className="mr-2 inline-block size-2 rounded-full bg-red-500" />
                        NG · {number.format(ng)}
                    </span>
                </div>
            ) : (
                <p className="text-center text-sm text-secondary">Sin piezas registradas</p>
            )}
        </section>
    );
}

export default function ProductionChart({ children }: { children?: ReactNode }) {
    const { url, props } = usePage<{
        hourlyProduction: HourlyProduction[];
        productionDate: string | null;
        updatedAt: string;
    }>();
    const selected = useSelectedLine();
    const [source, setSource] = useState<'real' | 'demo'>('real');
    const { hourlyProduction, productionDate, updatedAt } = props;
    usePoll(30_000, {
        only: [
            'hourlyProduction',
            'updatedAt',
            'productionDate',
            'dashboardScope',
            'stats',
            'roleDistribution',
            'lineOverview',
        ],
    });

    const scoped = hourlyProduction.filter(
        (row) => selected && (selected.id === 'all' || String(row.line_id) === String(selected.id)),
    );
    const hasDemo = scoped.some((row) => row.is_demo);
    const hasReal = scoped.some((row) => !row.is_demo);
    const demo = hasDemo && (!hasReal || source === 'demo');
    const data = scoped.filter((row) => row.is_demo === demo);
    const recorded = data.filter((row) => row.recorded);
    const live = !demo && recorded.some((row) => row.is_open);
    const shifts = [
        ...new Set(
            data.map((row) => `${row.shift_name} · ${row.shift_start}–${row.shift_end} · ${row.production_date}`),
        ),
    ];
    const hours = groupHours(data);
    const totals = recorded.reduce(
        (sum, row) => ({
            ok: sum.ok + row.ok_qty,
            ng: sum.ng + row.ng_qty,
            target: sum.target + row.target_qty,
            downtime: sum.downtime + row.downtime_minutes,
        }),
        { ok: 0, ng: 0, target: 0, downtime: 0 },
    );

    function selectDate(date: string) {
        router.get(url.split('?')[0], date ? { date } : {}, { preserveState: true, preserveScroll: true });
    }

    return (
        <section className="grid min-w-0 gap-6 xl:grid-cols-3">
            <div className="min-w-0 rounded-2xl border border-line bg-panel p-5 shadow-xs sm:p-6 xl:col-span-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h2 className="text-lg font-semibold text-heading">Producción por hora</h2>
                        <p className="text-sm text-secondary">{selected?.name ?? 'Sin líneas disponibles'}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-secondary">
                        {demo && (
                            <strong className="rounded bg-amber-500/10 px-2 py-1 text-demo">
                                Datos de demostración
                            </strong>
                        )}
                        {live && (
                            <span className="flex items-center gap-1.5">
                                <i className="size-2 rounded-full bg-emerald-500 motion-safe:animate-pulse" />
                                En vivo
                            </span>
                        )}
                        {hasDemo && hasReal && (
                            <select
                                aria-label="Origen de producción"
                                value={source}
                                onChange={(e) => setSource(e.target.value === 'demo' ? 'demo' : 'real')}
                                className="rounded border border-line bg-panel p-1"
                            >
                                <option value="real">Producción real</option>
                                <option value="demo">Demostración</option>
                            </select>
                        )}
                        <label className="flex items-center gap-2">
                            Fecha de producción
                            <input
                                type="date"
                                className="rounded-md border border-line bg-canvas p-1.5 text-heading"
                                value={productionDate ?? ''}
                                onChange={(e) => selectDate(e.target.value)}
                            />
                        </label>
                        {productionDate && (
                            <button type="button" className="text-accent underline" onClick={() => selectDate('')}>
                                Ver turnos en curso
                            </button>
                        )}
                    </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                    <div className="text-sm text-secondary">
                        <p className="text-xs">{productionDate ? 'Turnos de la fecha' : 'Turnos en curso'}</p>
                        {shifts.length ? (
                            shifts.map((shift) => (
                                <p key={shift} className="font-medium text-heading">
                                    {shift}
                                </p>
                            ))
                        ) : (
                            <p>Sin turnos</p>
                        )}
                    </div>
                    <div className="text-right">
                        <p className="text-xs text-secondary">Cumplimiento</p>
                        <strong className="text-3xl font-semibold tabular-nums text-accent">
                            {totals.target ? percent.format(totals.ok / totals.target) : '—'}
                        </strong>
                    </div>
                </div>
                {hours.length ? (
                    <>
                        <HourBars hours={hours} />
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-secondary">
                            {[
                                ['Meta', 'bg-primary'],
                                ['Meta alcanzada', 'bg-emerald-500'],
                                ['Bajo meta', 'bg-amber-500'],
                                ['Parcial o sin meta', 'bg-sky-500'],
                            ].map(([label, color]) => (
                                <span key={label}>
                                    <i className={`mr-1 inline-block size-2 rounded-full ${color}`} />
                                    {label}
                                </span>
                            ))}
                        </div>
                    </>
                ) : (
                    <p className="py-8 text-center text-sm text-subtle">Sin datos de producción para esta selección.</p>
                )}
                <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-3">
                    {[
                        ['Piezas OK', number.format(totals.ok)],
                        ['Piezas NG', number.format(totals.ng)],
                        ['Tiempo muerto', `${totals.downtime} min`],
                    ].map(([label, value]) => (
                        <div key={label}>
                            <dt className="text-xs text-secondary">{label}</dt>
                            <dd className="text-xl font-semibold tabular-nums text-heading">
                                {recorded.length ? value : '—'}
                            </dd>
                        </div>
                    ))}
                </dl>
                <p className="mt-3 text-xs text-subtle">
                    Última actualización · <time dateTime={updatedAt}>{clock.format(new Date(updatedAt))}</time>
                </p>
            </div>
            {children ?? <QualityChart ok={totals.ok} ng={totals.ng} demo={demo} />}
        </section>
    );
}
