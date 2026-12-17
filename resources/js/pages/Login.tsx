import { Head, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import {
    Mail,
    LockKeyhole,
    Eye,
    EyeOff,
    ArrowRight,
    LoaderCircle,
} from 'lucide-react';

import Logo from '../components/Logo';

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

        post('/login', {
            onFinish: () => reset('password'),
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
                        <div className="w-full max-w-sm">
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

                                    <div className="relative">
                                        <Mail
                                            size={19}
                                            strokeWidth={1.6}
                                            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted"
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
                                            className="h-13 w-full rounded-lg border border-border bg-transparent pr-4 pl-12 text-sm text-white outline-none transition-all duration-200 placeholder:text-zinc-500 hover:border-zinc-600 focus:border-primary focus:ring-2 focus:ring-primary/20"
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

                                    <div className="relative">
                                        <LockKeyhole
                                            size={19}
                                            strokeWidth={1.6}
                                            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted"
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
                                            className="h-13 w-full rounded-lg border border-border bg-transparent px-12 text-sm text-white outline-none transition-all duration-200 placeholder:text-zinc-500 hover:border-zinc-600 focus:border-primary focus:ring-2 focus:ring-primary/20"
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
                                            className="absolute top-1/2 right-4 -translate-y-1/2 text-muted transition-colors duration-200 hover:text-white"
                                        >
                                            {showPassword ? (
                                                <EyeOff
                                                    size={19}
                                                    strokeWidth={1.6}
                                                />
                                            ) : (
                                                <Eye
                                                    size={19}
                                                    strokeWidth={1.6}
                                                />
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

                                <label className="flex w-fit cursor-pointer items-center gap-2.5">
                                    <input
                                        type="checkbox"
                                        name="remember"
                                        checked={data.remember}
                                        onChange={(e) =>
                                            setData('remember', e.target.checked)
                                        }
                                        className="size-4 cursor-pointer accent-primary"
                                    />

                                    <span className="text-sm text-muted transition-colors duration-200 hover:text-white">
                                        Recordar sesión
                                    </span>
                                </label>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="group flex h-13 w-full items-center justify-center gap-3 rounded-lg bg-primary text-sm font-semibold text-white transition-all duration-200 hover:bg-primary-hover active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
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

                    <footer className="text-xs text-zinc-500">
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

                    <div className="absolute inset-0 bg-linear-to-r from-black/80 via-black/40 to-black/20" />

                    <div className="absolute inset-0 bg-linear-to-t from-black/70 via-transparent to-black/20" />

                    <div className="relative flex h-full items-center px-16 xl:px-24">
                        <div className="max-w-lg">

                            <h2 className="text-5xl leading-tight font-medium tracking-tight xl:text-6xl">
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