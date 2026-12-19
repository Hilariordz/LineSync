import * as AlertDialog from '@radix-ui/react-alert-dialog';
import {
    CircleHelp,
    TriangleAlert,
    CircleAlert,
    LoaderCircle,
} from 'lucide-react';
import type { ReactNode } from 'react';

export type ConfirmVariant = 'primary' | 'warning' | 'danger';

interface ConfirmDialogProps {
    open: boolean;
    title: string;
    description: string;
    confirmText?: string;
    cancelText?: string;
    variant?: ConfirmVariant;
    processing?: boolean;
    children?: ReactNode;
    onConfirm: () => void;
    onCancel: () => void;
}

const variants = {
    primary: {
        icon: CircleHelp,
        iconStyle: 'bg-primary/10 text-accent',
        buttonStyle: 'bg-primary hover:bg-primary-hover',
    },
    warning: {
        icon: TriangleAlert,
        iconStyle: 'bg-amber-500/10 text-amber-500',
        buttonStyle: 'bg-amber-600 hover:bg-amber-700',
    },
    danger: {
        icon: CircleAlert,
        iconStyle: 'bg-red-500/10 text-red-500',
        buttonStyle: 'bg-red-600 hover:bg-red-700',
    },
};

export default function ConfirmDialog({
    open,
    title,
    description,
    confirmText = 'Confirmar',
    cancelText = 'Cancelar',
    variant = 'primary',
    processing = false,
    children,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    const config = variants[variant];
    const Icon = config.icon;

    const container =
        typeof document !== 'undefined'
            ? document.querySelector<HTMLElement>('.dashboard')
            : undefined;

    return (
        <AlertDialog.Root
            open={open}
            onOpenChange={(value) => {
                if (!value && !processing) {
                    onCancel();
                }
            }}
        >
            <AlertDialog.Portal container={container ?? undefined}>
                <AlertDialog.Overlay
                    className="animate-overlay fixed inset-0 z-100 bg-black/45 backdrop-blur-sm"
                />

                <AlertDialog.Content
                    onEscapeKeyDown={(event) => {
                        if (processing) {
                            event.preventDefault();
                        }
                    }}
                    className="animate-dialog fixed top-1/2 left-1/2 z-101 max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-line bg-panel p-6 shadow-2xl outline-none sm:p-7"
                >
                    <div
                        className={`
                            mb-5 flex size-12 items-center justify-center
                            rounded-xl ${config.iconStyle}
                        `}
                    >
                        <Icon size={25} strokeWidth={1.7} />
                    </div>

                    <AlertDialog.Title className="text-xl font-semibold tracking-tight text-heading">
                        {title}
                    </AlertDialog.Title>

                    <AlertDialog.Description className="mt-2 text-sm leading-6 text-subtle">
                        {description}
                    </AlertDialog.Description>

                    {children && (
                        <div className="mt-5">
                            {children}
                        </div>
                    )}

                    <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                        <AlertDialog.Cancel asChild>
                            <button
                                type="button"
                                disabled={processing}
                                className="h-11 rounded-lg border border-line bg-panel px-5 text-sm font-medium text-secondary transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {cancelText}
                            </button>
                        </AlertDialog.Cancel>

                        <AlertDialog.Action asChild>
                            <button
                                type="button"
                                disabled={processing}
                                onClick={(event) => {
                                    event.preventDefault();

                                    if (!processing) {
                                        onConfirm();
                                    }
                                }}
                                className={`
                                    flex h-11 items-center justify-center
                                    gap-2 rounded-lg px-5 text-sm
                                    font-medium text-white transition-colors
                                    disabled:cursor-not-allowed
                                    disabled:opacity-60
                                    ${config.buttonStyle}
                                `}
                            >
                                {processing && (
                                    <LoaderCircle
                                        size={17}
                                        className="animate-spin"
                                    />
                                )}

                                {processing
                                    ? 'Procesando...'
                                    : confirmText}
                            </button>
                        </AlertDialog.Action>
                    </div>
                </AlertDialog.Content>
            </AlertDialog.Portal>
        </AlertDialog.Root>
    );
}