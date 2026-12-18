import { Head, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import {
    Mail,
    LockKeyhole,
    Eye,
    EyeOff,
    ArrowRight,
    LoaderCircle,
    Check,
} from 'lucide-react';

import Logo from '../../components/Logo';

export default function Login() {
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors, reset } =
        useForm({
            email: '',
            password: '',
            remember: false,
        });

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (processing) return;

        post('/login', {
            onStart: () => {
                toast.loading('Iniciando sesión...', {
                    id: 'login-loading',
                });
            },

            onSuccess: (page) => {
                if (
                    [
                        'Admin/Dashboard',
                        'Supervisor/Dashboard',
                        'Leader/Dashboard',
                    ].includes(page.component)
                ) {
                    toast.success('Sesión iniciada correctamente', {
                        id: 'login-success',
                    });
                }
            },

            onError: () => {
                toast.error('Verifica tu correo electrónico y contraseña.', {
                    id: 'login-error',
                });
            },

            onFinish: () => {
                reset('password');
                toast.dismiss('login-loading');
            },
        });
    }

    return (
        <>
            <Head title="Iniciar sesión | LineSync" />

            <main className="grid min-h-dvh bg-background lg:grid-cols-[40%_60%]">
                <section className="flex flex-col px-7 py-10 sm:px-14 lg:px-12 xl:px-20">
                    <header className="flex items-center gap-3">
                        <Logo className="h-auto w-11 text-primary" />

                        <span className="text-2xl font-semibold tracking-tight text-white">
                            LineSync
                        </span>
                    </header>

                    <div className="flex flex-1 items-center justify-center py-16">
                        <div className="animate-login w-full max-w-sm">
                            <h1 className="text-4xl font-semibold tracking-tight">
                                Iniciar sesión
                            </h1>

                            <p className="mt-3 text-sm text-muted">
                                Ingresa tus credenciales para continuar.
                            </p>

                            <form
                                onSubmit={handleSubmit}
                                className="mt-10 space-y-6"
                            >
                                <div>
                                    <label
                                        htmlFor="email"
                                        className="mb-2 block text-sm font-medium"
                                    >
                                        Correo electrónico
                                    </label>

                                    <div className="group relative">
                                        <Mail
                                            size={19}
                                            strokeWidth={1.6}
                                            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted transition-colors duration-200 group-focus-within:text-primary"
                                        />

                                        <input
                                            id="email"
                                            name="email"
                                            type="email"
                                            autoComplete="email"
                                            placeholder="nombre@empresa.com"
                                            value={data.email}
                                            onChange={(e) =>
                                                setData('email', e.target.value)
                                            }
                                            required
                                            aria-invalid={Boolean(errors.email)}
                                            className="h-13 w-full rounded-lg border border-border bg-surface pr-4 pl-12 text-sm text-white outline-none transition-all duration-200 placeholder:text-zinc-400 hover:border-zinc-600 focus:border-primary focus:ring-3 focus:ring-primary/15 aria-invalid:border-red-500"
                                        />
                                    </div>

                                    {errors.email && (
                                        <p
                                            role="alert"
                                            className="mt-2 text-sm text-red-400"
                                        >
                                            {errors.email}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="password"
                                        className="mb-2 block text-sm font-medium"
                                    >
                                        Contraseña
                                    </label>

                                    <div className="group relative">
                                        <LockKeyhole
                                            size={19}
                                            strokeWidth={1.6}
                                            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted transition-colors duration-200 group-focus-within:text-primary"
                                        />

                                        <input
                                            id="password"
                                            name="password"
                                            type={showPassword ? 'text' : 'password'}
                                            autoComplete="current-password"
                                            placeholder="Ingresa tu contraseña"
                                            value={data.password}
                                            onChange={(e) =>
                                                setData('password', e.target.value)
                                            }
                                            required
                                            aria-invalid={Boolean(errors.password)}
                                            className="h-13 w-full rounded-lg border border-border bg-surface px-12 text-sm text-white outline-none transition-all duration-200 placeholder:text-zinc-400 hover:border-zinc-600 focus:border-primary focus:ring-3 focus:ring-primary/15 aria-invalid:border-red-500"
                                        />

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowPassword(!showPassword)
                                            }
                                            aria-label={
                                                showPassword
                                                    ? 'Ocultar contraseña'
                                                    : 'Mostrar contraseña'
                                            }
                                            className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-muted transition-colors duration-200 hover:text-white"
                                        >
                                            {showPassword ? (
                                                <EyeOff size={19} strokeWidth={1.6} />
                                            ) : (
                                                <Eye size={19} strokeWidth={1.6} />
                                            )}
                                        </button>
                                    </div>

                                    {errors.password && (
                                        <p
                                            role="alert"
                                            className="mt-2 text-sm text-red-400"
                                        >
                                            {errors.password}
                                        </p>
                                    )}
                                </div>

                                <label className="group flex w-fit cursor-pointer items-center gap-3">
                                    <span className="relative flex size-4.5 items-center justify-center">
                                        <input
                                            type="checkbox"
                                            name="remember"
                                            checked={data.remember}
                                            onChange={(e) =>
                                                setData('remember', e.target.checked)
                                            }
                                            className="peer size-4.5 cursor-pointer appearance-none rounded-[5px] border border-zinc-600 bg-surface transition-all duration-200 checked:border-primary checked:bg-primary focus-visible:ring-2 focus-visible:ring-primary/50"
                                        />

                                        <Check
                                            size={13}
                                            strokeWidth={3}
                                            className="pointer-events-none absolute scale-50 text-white opacity-0 transition-all duration-200 peer-checked:scale-100 peer-checked:opacity-100"
                                        />
                                    </span>

                                    <span className="text-sm text-muted transition-colors duration-200 group-hover:text-white">
                                        Recordar sesión
                                    </span>
                                </label>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="group flex h-13 w-full items-center justify-center gap-3 rounded-lg bg-primary text-sm font-semibold text-white transition-all duration-200 hover:bg-primary-hover hover:shadow-lg hover:shadow-primary/15 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {processing ? (
                                        <>
                                            <LoaderCircle
                                                size={19}
                                                className="animate-spin"
                                            />
                                            Iniciando sesión...
                                        </>
                                    ) : (
                                        <>
                                            Iniciar sesión

                                            <ArrowRight
                                                size={18}
                                                className="transition-transform duration-200 group-hover:translate-x-1"
                                            />
                                        </>
                                    )}
                                </button>
                            </form>
                        </div>
                    </div>

                    <footer className="text-xs text-zinc-400">
                        © {new Date().getFullYear()} LineSync. Todos los derechos
                        reservados.
                    </footer>
                </section>

                <section className="relative hidden overflow-hidden bg-zinc-900 lg:block">
                    <div
                        className="absolute inset-0 bg-cover bg-center grayscale"
                        style={{
                            backgroundImage:
                                "url('/images/industrialimage.webp')",
                        }}
                    />

                    <div className="absolute inset-0 bg-linear-to-r from-black/85 via-black/50 to-black/20" />

                    <div className="absolute inset-0 bg-linear-to-t from-black/70 via-transparent to-black/20" />

                    <div className="relative flex h-full items-center px-16 xl:px-24">
                        <div className="animate-login max-w-lg">
                            <h2 className="text-5xl leading-[1.12] font-medium tracking-tight xl:text-6xl">
                                Cada hora
                                <br />
                                cuenta.
                            </h2>

                            <p className="mt-6 max-w-sm text-lg leading-relaxed text-zinc-300">
                                Visualiza, controla y optimiza tu producción en
                                tiempo real.
                            </p>
                        </div>
                    </div>
                </section>
            </main>
        </>
    );
}