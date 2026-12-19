import { Link, router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import {
    ChevronDown,
    LogOut,
    UserRound,
    LoaderCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { useConfirm } from '../../hooks/useConfirm';

interface UserMenuProps {
    photo: string | null;
    name: string;
    role: string;
}

export default function UserMenu({
    photo,
    name,
    role,
}: UserMenuProps) {
    const { confirm } = useConfirm();
    const [open, setOpen] = useState(false);
    const [processing, setProcessing] = useState(false);

    const containerRef = useRef<HTMLDivElement>(null);

    const initials = name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word.charAt(0))
        .join('')
        .toUpperCase();

    useEffect(() => {
        function handleOutside(event: MouseEvent) {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setOpen(false);
            }
        }

        function handleEscape(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setOpen(false);
            }
        }

        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('keydown', handleEscape);

        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, []);

    function logout() {
        if (processing) return;

        setOpen(false);

        confirm({
            title: '¿Cerrar sesión?',
            description:
                'Tendrás que ingresar nuevamente tus credenciales para acceder a LineSync.',
            confirmText: 'Cerrar sesión',
            cancelText: 'Cancelar',
            variant: 'danger',

            onConfirm: (finish) => {
                router.post('/logout', {}, {
                    replace: true,

                    onStart: () => setProcessing(true),

                    onSuccess: (page) => {
                        if (page.component === 'Auth/Login') {
                            toast.success('Sesión cerrada correctamente');
                        }
                    },

                    onError: () => {
                        toast.error('No se pudo cerrar la sesión');
                    },

                    onFinish: () => {
                        setProcessing(false);
                        finish();
                    },
                });
            },
        });
    }

    return (
        <div ref={containerRef} className="relative">
            <button
                type="button"
                aria-expanded={open}
                aria-label="Menú de usuario"
                onClick={() => setOpen(!open)}
                className="flex items-center gap-2 rounded-lg p-1.5 transition-colors hover:bg-hover"
            >
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">
                    {photo ? <img src={photo} alt="" className="size-full rounded-full object-cover" /> : initials}
                </div>

                <div className="hidden max-w-44 text-left sm:block">
                    <p className="truncate text-sm font-medium text-heading">{name}</p>
                    <p className="truncate text-xs text-subtle">{role}</p>
                </div>
                <ChevronDown size={16} strokeWidth={1.7} className="text-subtle" />
            </button>

            {open && (
                <div
                    className="absolute top-full right-0 z-50 mt-2 w-60 max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-panel p-1.5 shadow-xl shadow-black/10"
                >
                    <div className="border-b border-line px-3 py-3">
                        <p className="truncate text-sm font-medium text-heading">
                            {name}
                        </p>

                        <p className="mt-1 text-xs text-subtle">
                            {role}
                        </p>
                    </div>

                    <Link
                        href="/profile"
                        onClick={() => setOpen(false)}
                        className="mt-1 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-secondary transition-colors hover:bg-hover"
                    >
                        <UserRound size={17} strokeWidth={1.7} />
                        Mi perfil
                    </Link>

                    <button
                        type="button"
                        disabled={processing}
                        onClick={logout}
                        className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-500 transition-colors hover:bg-red-500/10 disabled:opacity-50"
                    >
                        {processing ? (
                            <LoaderCircle
                                size={17}
                                className="animate-spin"
                            />
                        ) : (
                            <LogOut size={17} strokeWidth={1.7} />
                        )}

                        {processing ? 'Cerrando...' : 'Cerrar sesión'}
                    </button>
                </div>
            )}
        </div>
    );
}
