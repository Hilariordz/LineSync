import { Link, router } from '@inertiajs/react';
import toast from 'react-hot-toast';
import { useConfirm } from '../../../hooks/useConfirm';
import AccountForm, { type EditableAccount, type LineOption } from './AccountForm';
import { useEffect, useMemo, useRef, useState } from 'react';

import { Search, ChevronLeft, ChevronRight, EllipsisVertical, ShieldCheck, Activity, X, SearchX } from 'lucide-react';

import FieldIcon from '../../../components/ui/FieldIcon';
import DashboardLayout from '../../../layouts/DashboardLayout';

interface UserRow extends EditableAccount {
    is_active: boolean;
    role: string;
    plant: string;
    lines: string;
    created_at: string | null;
}

interface Props {
    users: UserRow[];
    lineOptions: LineOption[];
    auth: {
        id: number;
    };
}

const roleColors: Record<string, string> = {
    admin: 'bg-primary/10 text-accent',
    supervisor: 'bg-violet-500/10 text-violet-500',
    leader: 'bg-emerald-500/10 text-emerald-500',
    unassigned: 'bg-zinc-500/10 text-secondary',
};

function lineNames(user: UserRow) {
    return user.role_slug === 'admin' ? 'Todas las líneas' : user.lines || 'Sin asignar';
}

const badge = 'inline-flex max-w-full items-center gap-1 rounded-full px-2 py-1 text-xs font-medium leading-tight';

function roleBadge(user: UserRow) {
    return <span className={`${badge} ${roleColors[user.role_slug] ?? roleColors.unassigned}`}>{user.role}</span>;
}

function UserIdentity({ user, own }: { user: UserRow; own: boolean }) {
    const initials = user.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word.charAt(0))
        .join('')
        .toLocaleUpperCase('es-MX');
    return (
        <div className="flex min-w-0 items-center gap-2.5">
            <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-accent"
            >
                {initials}
            </span>
            <div className="min-w-0">
                <p className="break-words font-semibold text-heading">
                    {user.name}
                    {own && ' · Tú'}
                </p>
                <p className="break-all text-xs text-secondary">{user.email}</p>
            </div>
        </div>
    );
}

function accountStatus(user: UserRow) {
    return (
        <span
            className={`${badge} ${user.is_active ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-red-500/10 text-danger'}`}
        >
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />
            {user.is_active ? 'Activo' : 'Inactivo'}
        </span>
    );
}

function normalize(value: string) {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}

function RowActions({
    user,
    own,
    edit,
    change,
}: {
    user: UserRow;
    own: boolean;
    edit: () => void;
    change: (remove: boolean) => void;
}) {
    const [open, setOpen] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) return;
        function outside(event: PointerEvent) {
            if (!root.current?.contains(event.target as Node)) setOpen(false);
        }
        function escape(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setOpen(false);
                trigger.current?.focus();
            }
        }
        document.addEventListener('pointerdown', outside);
        document.addEventListener('keydown', escape);
        return () => {
            document.removeEventListener('pointerdown', outside);
            document.removeEventListener('keydown', escape);
        };
    }, [open]);

    function choose(action: () => void) {
        setOpen(false);
        trigger.current?.focus();
        action();
    }

    const item = 'block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-hover focus-visible:bg-hover';
    return (
        <div
            ref={root}
            className="relative inline-block"
            onBlur={(e) => {
                if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
            }}
        >
            <button
                ref={trigger}
                type="button"
                aria-label={`Acciones de ${user.name}`}
                aria-expanded={open}
                className="grid size-10 place-items-center rounded-lg text-heading hover:bg-hover"
                onClick={() => setOpen(!open)}
            >
                <EllipsisVertical size={19} />
            </button>
            {open && (
                <div className="absolute right-0 top-full z-20 w-40 rounded-xl border border-line bg-panel p-1.5 text-heading shadow-lg">
                    {own ? (
                        <Link className={item} href="/profile">
                            Mi perfil
                        </Link>
                    ) : (
                        <>
                            <button className={item} onClick={() => choose(edit)}>
                                Editar
                            </button>
                            <button className={item} onClick={() => choose(() => change(false))}>
                                {user.is_active ? 'Suspender' : 'Reactivar'}
                            </button>
                            <button className={item + ' text-danger'} onClick={() => choose(() => change(true))}>
                                Eliminar
                            </button>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}

export default function UsersIndex({ users, auth, lineOptions }: Props) {
    const { confirm } = useConfirm();
    const [editor, setEditor] = useState<UserRow | 'create' | null>(null);

    function changeAccount(user: UserRow, remove: boolean) {
        const action = remove ? 'Eliminar' : user.is_active ? 'Suspender' : 'Reactivar';
        confirm({
            title: `¿${action} a ${user.name}?`,
            description: remove
                ? 'Esta acción no se puede deshacer.'
                : user.is_active
                  ? 'Perderá el acceso a LineSync hasta que reactives su cuenta.'
                  : 'Podrá ingresar nuevamente a LineSync.',
            confirmText: action,
            variant: remove ? 'danger' : user.is_active ? 'warning' : 'primary',
            onConfirm: (finish) => {
                const options = {
                    preserveScroll: true,
                    onSuccess: () => {
                        setEditor(null);
                        toast.success(
                            remove ? 'Usuario eliminado' : user.is_active ? 'Usuario suspendido' : 'Usuario reactivado',
                        );
                    },
                    onError: (errors: Record<string, string>) => {
                        toast.error(errors.account || 'No se pudo completar la operación.');
                    },
                    onFinish: finish,
                };
                if (remove) router.delete(`/admin/users/${user.id}`, options);
                else router.put(`/admin/users/${user.id}/status`, { is_active: !user.is_active }, options);
            },
        });
    }

    function actions(user: UserRow) {
        return (
            <RowActions
                user={user}
                own={user.id === auth.id}
                edit={() => setEditor(user)}
                change={(remove) => changeAccount(user, remove)}
            />
        );
    }

    const [search, setSearch] = useState('');
    const [role, setRole] = useState('all');
    const [status, setStatus] = useState('all');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const filteredUsers = useMemo(() => {
        const query = normalize(search);

        return users.filter((user) => {
            const matchesSearch = normalize(user.name).includes(query) || normalize(user.email).includes(query);

            const matchesRole = role === 'all' || user.role_slug === role;

            const matchesStatus =
                status === 'all' ||
                (status === 'active' && user.is_active) ||
                (status === 'inactive' && !user.is_active);

            return matchesSearch && matchesRole && matchesStatus;
        });
    }, [users, search, role, status]);

    const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));

    const currentPage = Math.min(page, totalPages);

    const start = (currentPage - 1) * pageSize;

    const paginatedUsers = filteredUsers.slice(start, start + pageSize);

    const hasFilters = search !== '' || role !== 'all' || status !== 'all';

    function clearFilters() {
        setSearch('');
        setRole('all');
        setStatus('all');
        setPage(1);
    }

    const selectClass =
        'h-10 rounded-lg border border-line bg-panel px-3 text-sm text-heading outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10';

    return (
        <DashboardLayout title="Usuarios" role="Administrador" hideTitle>
            <section className="min-w-0 rounded-2xl border border-line bg-panel shadow-xs">
                <div className="p-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h1 className="text-lg font-semibold tracking-tight text-heading">
                                Directorio de usuarios
                            </h1>

                            <p className="mt-1 text-sm text-secondary">Consulta el personal de tu planta.</p>
                        </div>

                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => setEditor('create')}
                                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white"
                            >
                                Agregar usuario
                            </button>
                            <span className="rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs font-medium text-secondary">
                                {filteredUsers.length} usuarios
                            </span>
                        </div>
                    </div>
                    {editor && (
                        <AccountForm
                            key={editor === 'create' ? 'create' : editor.id}
                            user={editor === 'create' ? null : editor}
                            lines={lineOptions}
                            onClose={() => setEditor(null)}
                        />
                    )}

                    <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center">
                        <div className="relative min-w-0 flex-1">
                            <Search
                                size={17}
                                strokeWidth={1.7}
                                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-subtle"
                            />

                            <input
                                type="search"
                                aria-label="Buscar usuarios"
                                placeholder="Buscar por nombre o correo..."
                                value={search}
                                onChange={(event) => {
                                    setSearch(event.target.value);
                                    setPage(1);
                                }}
                                className="h-10 w-full rounded-lg border border-line bg-canvas pr-4 pl-10 text-sm text-heading outline-none transition placeholder:text-subtle focus:border-primary focus:ring-2 focus:ring-primary/10"
                            />
                        </div>

                        <FieldIcon icon={ShieldCheck} select>
                            <select
                                aria-label="Filtrar por rol"
                                value={role}
                                onChange={(event) => {
                                    setRole(event.target.value);
                                    setPage(1);
                                }}
                                className={`${selectClass} w-full appearance-none pl-10 pr-9 hover:border-accent`}
                            >
                                <option value="all">Todos los roles</option>

                                <option value="admin">Administrador</option>

                                <option value="supervisor">Supervisor</option>

                                <option value="leader">Líder de línea</option>

                                <option value="unassigned">Sin rol</option>
                            </select>
                        </FieldIcon>

                        <FieldIcon icon={Activity} select>
                            <select
                                aria-label="Filtrar por estado"
                                value={status}
                                onChange={(event) => {
                                    setStatus(event.target.value);
                                    setPage(1);
                                }}
                                className={`${selectClass} w-full appearance-none pl-10 pr-9 hover:border-accent`}
                            >
                                <option value="all">Todos los estados</option>

                                <option value="active">Activos</option>

                                <option value="inactive">Inactivos</option>
                            </select>
                        </FieldIcon>

                        {hasFilters && (
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="flex h-10 items-center justify-center gap-2 rounded-lg border border-line px-3 text-sm text-secondary transition hover:bg-hover hover:text-heading"
                            >
                                <X size={16} />
                                Limpiar
                            </button>
                        )}
                    </div>
                </div>

                <div className="hidden xl:block">
                    <table className="w-full table-fixed text-left text-sm">
                        <thead>
                            <tr className="border-y border-line bg-canvas text-secondary">
                                {['Usuario', 'Rol', 'Planta', 'Líneas asignadas', 'Estado', 'Registro', ''].map(
                                    (label, i) => (
                                        <th
                                            key={i}
                                            className={`px-3 py-4 font-medium ${['w-[26%]', 'w-[15%]', 'w-[16%]', 'w-[16%]', 'w-[11%]', 'w-[10%]', 'w-[6%]'][i]}`}
                                        >
                                            {label || <span className="sr-only">Acciones</span>}
                                        </th>
                                    ),
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {paginatedUsers.map((user) => (
                                <tr key={user.id} className="border-b border-line last:border-b-0">
                                    <td className="break-words px-3 py-4">
                                        <UserIdentity user={user} own={user.id === auth.id} />
                                    </td>
                                    <td className="break-words px-3 py-4">{roleBadge(user)}</td>
                                    <td className="break-words px-3 py-4">{user.plant}</td>
                                    <td className="break-words px-3 py-4">{lineNames(user)}</td>
                                    <td className="px-3 py-4">{accountStatus(user)}</td>
                                    <td className="px-3 py-4 text-xs">{user.created_at ?? '—'}</td>
                                    <td className="text-right">{actions(user)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="grid gap-3 px-3 pb-4 sm:grid-cols-2 sm:px-6 xl:hidden">
                    {paginatedUsers.map((user) => (
                        <article key={user.id} className="min-w-0 rounded-xl border border-line bg-panel p-4">
                            <div className="flex items-start justify-between gap-2">
                                <UserIdentity user={user} own={user.id === auth.id} />
                                {actions(user)}
                            </div>
                            <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
                                <dt>Rol</dt>
                                <dd>{roleBadge(user)}</dd>
                                <dt>Planta</dt>
                                <dd className="break-words">{user.plant}</dd>
                                <dt>Líneas</dt>
                                <dd className="break-words">{lineNames(user)}</dd>
                                <dt>Estado</dt>
                                <dd>{accountStatus(user)}</dd>
                                <dt>Registro</dt>
                                <dd>{user.created_at ?? '—'}</dd>
                            </dl>
                        </article>
                    ))}
                </div>
                {!paginatedUsers.length && (
                    <div className="px-6 py-12 text-center">
                        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-accent">
                            <SearchX size={26} strokeWidth={1.6} />
                        </div>

                        <h3 className="mt-4 font-medium text-heading">No se encontraron usuarios</h3>

                        <p className="mt-1 text-sm text-secondary">
                            {hasFilters ? 'Prueba con otros filtros de búsqueda.' : 'Aún no hay usuarios registrados.'}
                        </p>

                        {hasFilters && (
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="mt-4 text-sm font-medium text-accent hover:underline"
                            >
                                Limpiar filtros
                            </button>
                        )}
                    </div>
                )}
                <footer className="flex flex-col gap-4 border-t border-line px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-secondary">
                        Mostrando {filteredUsers.length ? start + 1 : 0} a{' '}
                        {Math.min(start + pageSize, filteredUsers.length)} de {filteredUsers.length} usuarios
                    </p>

                    <div className="flex flex-wrap items-center gap-3">
                        <select
                            aria-label="Usuarios por página"
                            value={pageSize}
                            onChange={(event) => {
                                setPageSize(Number(event.target.value));
                                setPage(1);
                            }}
                            className={selectClass}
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
                            className="flex size-9 items-center justify-center rounded-lg border border-line text-secondary transition hover:bg-hover disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <ChevronLeft size={17} />
                        </button>

                        <span className="text-sm whitespace-nowrap text-secondary">
                            {currentPage} de {totalPages}
                        </span>

                        <button
                            type="button"
                            aria-label="Página siguiente"
                            disabled={currentPage === totalPages}
                            onClick={() => setPage(currentPage + 1)}
                            className="flex size-9 items-center justify-center rounded-lg border border-line text-secondary transition hover:bg-hover disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <ChevronRight size={17} />
                        </button>
                    </div>
                </footer>
            </section>
        </DashboardLayout>
    );
}
