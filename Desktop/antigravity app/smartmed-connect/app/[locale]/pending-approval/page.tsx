'use client';

import { useEffect } from 'react';
import { useRouter } from '@/i18n/routing';
import { useTranslations } from 'next-intl';

export default function PendingApprovalPage() {
    const t = useTranslations('PendingApproval');
    const router = useRouter();

    useEffect(() => {
        // Check approval status every 10 seconds
        const checkApproval = async () => {
            try {
                const res = await fetch('/api/doctor/approval-status');
                if (res.ok) {
                    const data = await res.json();

                    if (data.isApproved) {
                        // Approved! Redirect to dashboard
                        router.push('/dashboard');
                    }
                }
            } catch (error) {
                console.error('Approval check failed:', error);
            }
        };

        // Initial check
        checkApproval();

        // Set up interval
        const interval = setInterval(checkApproval, 10000);

        return () => clearInterval(interval);
    }, [router]);

    const handleLogout = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.href = '/login';
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">


                <h1 className="text-3xl font-bold text-gray-900 mb-4">
                    {t('title')}
                </h1>

                <p className="text-gray-600 mb-6">
                    {t('description')}
                </p>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                    <p className="text-sm text-blue-800 font-medium mb-2">
                        {t('whatNext')}
                    </p>
                    <ul className="text-sm text-blue-700 text-left space-y-1">
                        <li>{t('step1')}</li>
                        <li>{t('step2')}</li>
                        <li>{t('step3')}</li>
                    </ul>
                </div>

                <p className="text-xs text-gray-500 mb-4">
                    {t('duration')}
                </p>

                <button
                    onClick={handleLogout}
                    className="w-full px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                >
                    {t('logout')}
                </button>
            </div>
        </div>
    );
}
