import { Head } from '@inertiajs/react';

import Logo from '../components/Logo';

interface Props {
    error: {
        status: number;
        message: string;
    };
}

export default function Error({ error }: Props) {
    return (
        <>
            <Head title={`${error.status} | LineSync`} />
            <div className="flex min-h-screen items-center justify-center bg-white px-6 text-[#1b1b18]">
                <main className="flex flex-col items-center gap-5 text-[#706f6c]">
                    <Logo className="h-auto w-14 text-primary" aria-label="LineSync" />
                    <div className="flex items-center gap-4">
                        <span className="border-r border-[#1b1b18]/10 pr-4 text-lg font-medium text-[#1b1b18]">
                            {error.status}
                        </span>
                        <p className="text-sm">{error.message}</p>
                    </div>
                </main>
            </div>
        </>
    );
}
