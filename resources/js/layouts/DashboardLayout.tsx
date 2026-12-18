import { Head, router } from '@inertiajs/react';
import { LogOut, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';

import Logo from '../components/Logo';

interface Props {
    title: string;
    role: string;
    description: string;
}

export default function DashboardLayout({
    title,
    role,
    description,
}: Props) {
    const [processing, setProcessing] = useState(false);

    function logout() {
        if (processing) return;

        router.post('/logout', {}, {
            onStart: () => setProcessing(true),
            onSuccess: () => {
                toast.success('Sesión cerrada correctamente');
            },
            onError: () => {
                toast.error('No se pudo cerrar la sesión');
            },
            onFinish: () => setProcessing(false),
        });
    }

    return (
        <>
            <Head title={`${title} | LineSync`} />

            <div className="min-h-dvh bg-background text-white">
                <header className="flex items-center justify-between border-b border-border px-6 py-5 lg:px-12">
                    <div className="flex items-center gap-3">
                        <Logo className="h-auto w-10 text-primary" />

                        <span className="text-xl font-semibold tracking-tight">
                            LineSync
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={logout}
                        disabled={processing}
                        className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm text-zinc-300 transition-colors hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <LogOut size={17} strokeWidth={1.7} />
                        {processing ? 'Cerrando...' : 'Cerrar sesión'}
                    </button>
                </header>

                <main className="mx-auto max-w-7xl px-6 py-16 lg:px-12">
                    <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-2 text-sm text-indigo-400">
                        <ShieldCheck size={17} />
                        {role}
                    </div>

                    <h1 className="text-3xl font-semibold tracking-tight md:text-5xl">
                        {title}
                    </h1>

                    <p className="mt-4 text-muted">
                        {description}
                    </p>
                </main>
            </div>
        </>
    );
}