import { router } from '@inertiajs/react';
import { useState } from 'react';
import {
    Activity,
    ChevronDown,
    Search,
    Plus,
    Workflow,
    EllipsisVertical,
    Pencil,
    Power,
    Archive,
    ArchiveRestore,
    Trash2,
    ChevronLeft,
    ChevronRight,
    SearchX,
} from 'lucide-react';
import toast from 'react-hot-toast';

import UserAvatar from '../../../components/ui/UserAvatar';
import DashboardLayout from '../../../layouts/DashboardLayout';
import { useConfirm } from '../../../hooks/useConfirm';

import ProductionLineForm, {
    getAssignedStaff,
    type ProductionLine,
    type Staff,
} from './ProductionLineForm';

interface Props {
    productionLines: ProductionLine[];
    staff: Staff[];
}

function normalize(value: string) {
    return value
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
}

function LineDescription({ text }: { text: string }) {
    const [expanded, setExpanded] = useState(false);

    if (!text) return null;

    return (
        <div className="mt-1">
            <p className={`text-xs leading-5 wrap-anywhere text-subtle ${expanded ? '' : 'line-clamp-2'}`}>
                {text}
            </p>
            {text.length > 60 && (
                <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setExpanded(!expanded)}
                    className="mt-1 text-xs font-medium text-accent transition hover:underline"
                >
                    {expanded ? 'Ver menos' : 'Ver más'}
                </button>
            )}
        </div>
    );
}

function StaffList({ people }: { people: Staff[] }) {
    if (!people.length) {
        return <span className="text-sm text-secondary">Sin asignar</span>;
    }

    return (
        <div className="flex flex-col items-start gap-2">
            {people.map((person) => (
                <div key={person.id} title={person.email} className="flex max-w-full items-center gap-2.5">
                    <UserAvatar
                        name={person.name}
                        photo={person.photo}
                        className={`size-8 text-xs ${
                            person.slug === 'supervisor'
                                ? 'bg-violet-500/10 text-violet-500'
                                : 'bg-emerald-500/10 text-emerald-500'
                        }`}
                    />
                    <div className="min-w-0">
                        <p className="text-sm font-medium wrap-anywhere text-heading">{person.name}</p>
                        {!person.is_active && <span className="text-xs text-danger">Suspendido</span>}
                    </div>
                </div>
            ))}
        </div>
    );
}

export default function ProductionLinesIndex({
    productionLines,
    staff,
}: Props) {
    const { confirm } = useConfirm();

    const [editor, setEditor] = useState<
        ProductionLine | 'create' | null
    >(null);

    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('all');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const query = normalize(search);

    const filteredLines = productionLines.filter((line) => {
        const matchesSearch = normalize(
            `${line.name} ${line.code} ${line.description}`,
        ).includes(query);

        const matchesStatus =
            line.archived ? status === 'archived' : status === 'all' ||
            (status === 'active' && line.is_active) ||
            (status === 'inactive' && !line.is_active);

        return matchesSearch && matchesStatus;
    });

    const totalPages = Math.max(
        1,
        Math.ceil(filteredLines.length / pageSize),
    );

    const currentPage = Math.min(page, totalPages);
    const start = (currentPage - 1) * pageSize;

    const paginatedLines = filteredLines.slice(
        start,
        start + pageSize,
    );

    const selectClass =
        'h-10 rounded-lg border border-line bg-panel px-3 text-sm text-heading outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20';

    const paginationButton =
        'grid size-9 place-items-center rounded-lg border border-line text-secondary transition hover:bg-hover disabled:cursor-not-allowed disabled:opacity-40';

    function manageLine(line: ProductionLine, remove: boolean) {
        const action = remove ? 'Eliminar' : line.archived ? 'Restaurar' : 'Archivar';
        confirm({
            title: `¿${action} ${line.name}?`,
            description: remove ? (line.has_shift_runs
                ? 'Se borrarán permanentemente esta línea, sus asignaciones, sus turnos, sus metas y sus capturas de producción. Esta acción no se puede deshacer.'
                : 'Se borrarán permanentemente esta línea y sus asignaciones.')
                : line.archived ? 'Volverá al listado como inactiva y podrás reactivarla.'
                : 'La línea dejará de aparecer en el listado principal. Podrás consultarla en Archivadas con sus turnos y asignaciones.',
            confirmText: remove && line.has_shift_runs ? 'Eliminar línea e historial' : action,
            variant: remove ? 'danger' : line.archived ? 'primary' : 'warning',
            onConfirm: finish => {
                const options = {
                    preserveScroll: true,
                    onFinish: finish,
                    onSuccess: () => { toast.success(remove ? 'Línea eliminada' : line.archived ? 'Línea restaurada' : 'Línea archivada'); },
                    onError: (errors: Record<string, string>) => { toast.error(errors.line || errors.is_active || 'No se pudo completar la operación.'); },
                };
                if (remove) router.delete('/admin/production-lines', { ...options, data: { id: line.id, delete_history: line.has_shift_runs } });
                else router.put('/admin/production-lines/archive', { id: line.id, archived: !line.archived }, options);
            },
        });
    }

    function changeStatus(line: ProductionLine) {
        const action = line.is_active
            ? 'Desactivar'
            : 'Reactivar';

        confirm({
            title: `¿${action} ${line.name}?`,

            description: line.is_active
                ? 'La línea dejará de aparecer en el selector. Su historial y asignaciones se conservarán.'
                : 'La línea volverá a estar disponible para el personal asignado.',

            confirmText: action,

            variant: line.is_active ? 'warning' : 'primary',

            onConfirm: (finish) => {
                router.put(
                    '/admin/production-lines/status',
                    {
                        id: line.id,
                        is_active: !line.is_active,
                    },
                    {
                        preserveScroll: true,

                        onSuccess: () => {
                            toast.success(
                                line.is_active
                                    ? 'Línea desactivada correctamente'
                                    : 'Línea reactivada correctamente',
                            );
                        },

                        onError: (errors) => {
                            toast.error(
                                errors.is_active ||
                                    'No se pudo cambiar el estado.',
                            );
                        },

                        onFinish: finish,
                    },
                );
            },
        });
    }

    return (
        <DashboardLayout
            title="Líneas de producción"
            role="Administrador"
            hideTitle
        >
            <section className="@container min-w-0 rounded-2xl border border-line bg-panel text-heading shadow-xs">
                <header className="space-y-6 p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h1 className="text-lg font-semibold tracking-tight">
                                Líneas de producción
                            </h1>

                            <p className="mt-1 text-sm text-secondary">
                                Administra las líneas y el personal de tu planta.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <button
                                type="button"
                                onClick={() => setEditor('create')}
                                className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:bg-primary-hover"
                            >
                                <Plus size={17} />

                                Agregar línea
                            </button>

                            <span className="rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs font-medium text-secondary">
                                {filteredLines.length}{' '}
                                {filteredLines.length === 1
                                    ? 'línea'
                                    : 'líneas'}
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-col gap-3 @xl:flex-row">
                        <div className="relative min-w-0 flex-1">
                            <Search
                                size={17}
                                strokeWidth={1.7}
                                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-subtle"
                            />

                            <input
                                type="search"
                                aria-label="Buscar líneas"
                                placeholder="Buscar por nombre o código..."
                                value={search}
                                onChange={(event) => {
                                    setSearch(event.target.value);
                                    setPage(1);
                                }}
                                className="h-10 w-full rounded-lg border border-line bg-canvas pr-4 pl-10 text-sm text-heading outline-none transition placeholder:text-subtle focus:border-accent focus:ring-2 focus:ring-accent/20"
                            />
                        </div>

                        <div className="relative">
                            <Activity
                                size={17}
                                strokeWidth={1.7}
                                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-secondary"
                            />
                            <select
                                aria-label="Filtrar por estado"
                                value={status}
                                onChange={(event) => {
                                    setStatus(event.target.value);
                                    setPage(1);
                                }}
                                className="h-10 w-full cursor-pointer appearance-none rounded-lg border border-line bg-panel pr-10 pl-10 text-sm font-medium text-heading outline-none transition hover:bg-hover focus:border-accent focus:ring-2 focus:ring-accent/20 @xl:w-48"
                            >
                                <option value="all">Sin archivar</option>
                                <option value="active">Activas</option>
                                <option value="inactive">Inactivas</option>
                                <option value="archived">Archivadas</option>
                            </select>
                            <ChevronDown
                                size={16}
                                strokeWidth={1.7}
                                className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-secondary"
                            />
                        </div>
                    </div>
                </header>

                <div className="hidden grid-cols-[minmax(0,1.25fr)_1fr_1fr_6rem_2.5rem] gap-4 border-y border-line bg-canvas px-6 py-4 text-sm font-medium text-secondary @4xl:grid">
                    <span>Línea</span>
                    <span>Supervisores</span>
                    <span>Líderes</span>
                    <span>Estado</span>
                    <span className="sr-only">Acciones</span>
                </div>

                {paginatedLines.map((line) => {
                    const people = getAssignedStaff(line, staff);

                    const supervisors = people.filter(
                        (person) => person.slug === 'supervisor',
                    );

                    const leaders = people.filter(
                        (person) => person.slug === 'leader',
                    );

                    return (
                        <article
                            key={line.id}
                            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-line p-5 text-sm transition-colors hover:bg-hover @4xl:grid-cols-[minmax(0,1.25fr)_1fr_1fr_6rem_2.5rem] @4xl:px-6"
                        >
                            <div className="flex min-w-0 items-center gap-3">
                                <div className="hidden size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-accent @md:grid">
                                    <Workflow
                                        size={20}
                                        strokeWidth={1.7}
                                    />
                                </div>

                                <div className="min-w-0 wrap-anywhere">
                                    <h2 className="font-semibold text-heading">
                                        {line.name}
                                    </h2>

                                    <p className="mt-1 font-mono text-xs text-secondary">
                                        {line.code}
                                    </p>

                                    <LineDescription text={line.description} />
                                </div>
                            </div>

                            <div className="col-span-2 min-w-0 @4xl:col-span-1">
                                <p className="mb-2 text-xs text-secondary @4xl:hidden">
                                    Supervisores
                                </p>

                                <StaffList people={supervisors} />
                            </div>

                            <div className="col-span-2 min-w-0 @4xl:col-span-1">
                                <p className="mb-2 text-xs text-secondary @4xl:hidden">
                                    Líderes
                                </p>

                                <StaffList people={leaders} />
                            </div>

                            <span
                                className={`inline-flex w-fit items-center gap-2 rounded-full px-2.5 py-1 text-xs font-medium ${
                                    line.is_active
                                        ? 'bg-emerald-500/10 text-emerald-600'
                                        : 'bg-red-500/10 text-red-500'
                                }`}
                            >
                                <span className="size-1.5 rounded-full bg-current" />

                                {line.archived ? 'Archivada' : line.is_active
                                    ? 'Activa'
                                    : 'Inactiva'}
                            </span>

                            <button
                                type="button"
                                popoverTarget={`line-actions-${line.id}`}
                                aria-label={`Acciones de ${line.name}`}
                                className="col-start-2 row-start-1 grid size-10 place-items-center rounded-lg text-secondary transition hover:bg-canvas hover:text-heading @4xl:col-auto @4xl:row-auto"
                            >
                                <EllipsisVertical size={19} />
                            </button>

                            <div
                                id={`line-actions-${line.id}`}
                                popover="auto"
                                className="fixed inset-auto m-0 w-48 max-w-[90vw] rounded-xl border border-line bg-panel p-1.5 text-heading shadow-xl"
                                onToggle={(event) => {
                                    const panel = event.currentTarget;

                                    if (!panel.matches(':popover-open')) {
                                        return;
                                    }

                                    const trigger =
                                        panel.previousElementSibling;

                                    if (!trigger) return;

                                    const box =
                                        trigger.getBoundingClientRect();

                                    panel.style.left =
                                        Math.max(
                                            8,
                                            box.right - panel.offsetWidth,
                                        ) + 'px';

                                    panel.style.top =
                                        (box.bottom +
                                            panel.offsetHeight +
                                            8 <
                                        window.innerHeight
                                            ? box.bottom + 4
                                            : Math.max(
                                                  8,
                                                  box.top -
                                                      panel.offsetHeight -
                                                      4,
                                              )) + 'px';
                                }}
                            >
                                {!line.archived && <>
                                <button
                                    type="button"
                                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition hover:bg-hover"
                                    onClick={(event) => {
                                        event.currentTarget.parentElement?.hidePopover();
                                        setEditor(line);
                                    }}
                                >
                                    <Pencil size={16} />

                                    Editar línea
                                </button>

                                <div className="my-1 border-t border-line" />

                                <button
                                    type="button"
                                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition hover:bg-hover ${
                                        line.is_active
                                            ? 'text-danger'
                                            : 'text-emerald-500'
                                    }`}
                                    onClick={(event) => {
                                        event.currentTarget.parentElement?.hidePopover();
                                        changeStatus(line);
                                    }}
                                >
                                    <Power size={16} />

                                    {line.is_active
                                        ? 'Desactivar'
                                        : 'Reactivar'}
                                </button>
                                </>}
                                <button type="button" className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-hover"
                                    onClick={event => { event.currentTarget.parentElement?.hidePopover(); manageLine(line, false); }}>
                                    {line.archived ? <ArchiveRestore size={16} /> : <Archive size={16} />}
                                    {line.archived ? 'Restaurar' : 'Archivar'}
                                </button>
                                <button type="button" className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-danger hover:bg-hover"
                                    onClick={event => { event.currentTarget.parentElement?.hidePopover(); manageLine(line, true); }}>
                                    <Trash2 size={16} /> Eliminar
                                </button>
                            </div>
                        </article>
                    );
                })}

                {paginatedLines.length === 0 && (
                    <div className="px-6 py-20 text-center">
                        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-accent">
                            <SearchX
                                size={27}
                                strokeWidth={1.6}
                            />
                        </div>

                        <h3 className="mt-4 font-medium text-heading">
                            No se encontraron líneas
                        </h3>

                        <p className="mt-1 text-sm text-secondary">
                            {productionLines.length
                                ? 'Prueba con otros filtros de búsqueda.'
                                : 'Registra la primera línea de producción de tu planta.'}
                        </p>

                        {(search || status !== 'all') && (
                            <button
                                type="button"
                                className="mt-4 text-sm font-medium text-accent hover:underline"
                                onClick={() => {
                                    setSearch('');
                                    setStatus('all');
                                    setPage(1);
                                }}
                            >
                                Limpiar filtros
                            </button>
                        )}
                    </div>
                )}

                <footer className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
                    <p className="text-sm text-secondary">
                        Mostrando{' '}
                        {filteredLines.length ? start + 1 : 0}
                        {' '}a{' '}
                        {Math.min(
                            start + pageSize,
                            filteredLines.length,
                        )}{' '}
                        de {filteredLines.length} líneas
                    </p>

                    <div className="flex flex-wrap items-center gap-3">
                        <select
                            aria-label="Líneas por página"
                            value={pageSize}
                            className={selectClass}
                            onChange={(event) => {
                                setPageSize(Number(event.target.value));
                                setPage(1);
                            }}
                        >
                            <option value={10}>10 por página</option>
                            <option value={25}>25 por página</option>
                            <option value={50}>50 por página</option>
                        </select>

                        <button
                            type="button"
                            aria-label="Página anterior"
                            disabled={currentPage === 1}
                            onClick={() => setPage(currentPage - 1)}
                            className={paginationButton}
                        >
                            <ChevronLeft size={17} />
                        </button>

                        <span className="text-sm text-secondary">
                            {currentPage} de {totalPages}
                        </span>

                        <button
                            type="button"
                            aria-label="Página siguiente"
                            disabled={currentPage === totalPages}
                            onClick={() => setPage(currentPage + 1)}
                            className={paginationButton}
                        >
                            <ChevronRight size={17} />
                        </button>
                    </div>
                </footer>
            </section>

            {editor && (
                <ProductionLineForm
                    key={editor === 'create' ? 'create' : editor.id}
                    line={editor === 'create' ? null : editor}
                    staff={staff}
                    onClose={() => setEditor(null)}
                />
            )}
        </DashboardLayout>
    );
}