import '../css/app.css';
import { createInertiaApp, router } from '@inertiajs/react';
import { Toaster } from 'react-hot-toast';

import ConfirmProvider from './providers/ConfirmProvider';

void createInertiaApp({
    serverHead: true,

    progress: {
        color: '#3045F5',
    },

    withApp(app) {
        return (
            <ConfirmProvider>
                {app}

                <Toaster
                    position="top-right"
                    reverseOrder={false}
                    gutter={12}
                    containerStyle={{
                        top: 24,
                        right: 24,
                    }}
                    toastOptions={{
                        duration: 4000,
                        style: {
                            background: '#101012',
                            color: '#FAFAFA',
                            border: '1px solid #29292E',
                            borderRadius: '12px',
                            padding: '16px 20px',
                            fontSize: '14px',
                            fontWeight: 500,
                            fontFamily: 'Geist Variable, sans-serif',
                            boxShadow: '0 8px 30px rgba(0,0,0,0.35)',
                        },
                        success: {
                            iconTheme: {
                                primary: '#22C55E',
                                secondary: '#101012',
                            },
                        },
                        error: {
                            duration: 5000,
                            iconTheme: {
                                primary: '#EF4444',
                                secondary: '#101012',
                            },
                        },
                        loading: {
                            iconTheme: {
                                primary: '#3045F5',
                                secondary: '#101012',
                            },
                        },
                    }}
                />
            </ConfirmProvider>
        );
    },
});

if (import.meta.env.DEV && typeof document !== 'undefined') {
    document.addEventListener('laravel:restarted', (event) => {
        event.preventDefault();
        router.reload();
    });
}