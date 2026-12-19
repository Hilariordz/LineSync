import {
    createContext,
    useCallback,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import toast from 'react-hot-toast';

import ConfirmDialog, {
    type ConfirmVariant,
} from '../components/ui/ConfirmDialog';

export interface ConfirmOptions {
    title: string;
    description: string;
    confirmText?: string;
    cancelText?: string;
    variant?: ConfirmVariant;
    content?: ReactNode;
    onConfirm: (finish: () => void) => void;
}

interface ConfirmContextValue {
    confirm: (options: ConfirmOptions) => void;
}

interface ConfirmProviderProps {
    children: ReactNode;
}

export const ConfirmContext =
    createContext<ConfirmContextValue | null>(null);

export default function ConfirmProvider({
    children,
}: ConfirmProviderProps) {
    const [options, setOptions] =
        useState<ConfirmOptions | null>(null);

    const [processing, setProcessing] = useState(false);

    const processingRef = useRef(false);
    const openRef = useRef(false);

    const confirm = useCallback((values: ConfirmOptions) => {
        if (openRef.current) return;

        openRef.current = true;
        setOptions(values);
    }, []);

    const finish = useCallback(() => {
        processingRef.current = false;
        openRef.current = false;

        setProcessing(false);
        setOptions(null);
    }, []);

    function handleConfirm() {
        if (!options || processingRef.current) return;

        processingRef.current = true;
        setProcessing(true);

        try {
            options.onConfirm(finish);
        } catch {
            finish();
            toast.error('No se pudo completar la operación.');
        }
    }

    function handleCancel() {
        if (processingRef.current) return;

        finish();
    }

    return (
        <ConfirmContext.Provider value={{ confirm }}>
            {children}

            {options && (
                <ConfirmDialog
                    open
                    title={options.title}
                    description={options.description}
                    confirmText={options.confirmText}
                    cancelText={options.cancelText}
                    variant={options.variant}
                    processing={processing}
                    onConfirm={handleConfirm}
                    onCancel={handleCancel}
                >
                    {options.content}
                </ConfirmDialog>
            )}
        </ConfirmContext.Provider>
    );
}