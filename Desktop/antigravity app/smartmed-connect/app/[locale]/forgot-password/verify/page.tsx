'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Shield, ArrowLeft } from 'lucide-react';
import { Link } from '@/i18n/routing';

export default function VerifyResetOTPPage() {
    const t = useTranslations('ForgotPassword');
    const router = useRouter();
    const searchParams = useSearchParams();
    const email = searchParams.get('email') || '';

    const [code, setCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [resending, setResending] = useState(false);

    useEffect(() => {
        if (!email) {
            router.push('/forgot-password');
        }
    }, [email, router]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage('');

        try {
            const res = await fetch('/api/auth/verify-reset-otp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, code }),
            });

            const data = await res.json();

            if (res.ok) {
                // Navigate to reset password page with token
                router.push(`/forgot-password/reset?token=${encodeURIComponent(data.resetToken)}`);
            } else {
                setMessage(data.error || t('invalidCode'));
            }
        } catch (error) {
            setMessage(t('errorOccurred'));
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        setResending(true);
        setMessage('');

        try {
            const res = await fetch('/api/auth/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email }),
            });

            if (res.ok) {
                setMessage(t('codeSent'));
            } else {
                setMessage(t('errorOccurred'));
            }
        } catch (error) {
            setMessage(t('errorOccurred'));
        } finally {
            setResending(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
            <div className="w-full max-w-md">
                <div className="bg-white rounded-2xl shadow-xl p-8">
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
                            <Shield className="text-green-600" size={32} />
                        </div>
                        <h1 className="text-2xl font-bold text-gray-900">{t('verifyTitle')}</h1>
                        <p className="text-gray-600 mt-2">{t('verifySubtitle')}</p>
                        <p className="text-sm text-blue-600 mt-2 font-medium">{email}</p>
                    </div>

                    {message && (
                        <div className={`mb-4 p-3 rounded-lg text-sm ${message === t('codeSent')
                                ? 'bg-green-50 border border-green-200 text-green-700'
                                : 'bg-red-50 border border-red-200 text-red-700'
                            }`}>
                            {message}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                {t('codeLabel')}
                            </label>
                            <input
                                type="text"
                                value={code}
                                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                placeholder={t('codePlaceholder')}
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-center text-2xl tracking-widest font-mono"
                                maxLength={6}
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading || code.length !== 6}
                            className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            {loading ? '...' : t('verifyCode')}
                        </button>
                    </form>

                    <div className="mt-6 text-center space-y-3">
                        <button
                            onClick={handleResend}
                            disabled={resending}
                            className="text-blue-600 hover:text-blue-700 font-medium disabled:opacity-50"
                        >
                            {resending ? '...' : t('resendCode')}
                        </button>

                        <div>
                            <Link
                                href="/forgot-password"
                                className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-700"
                            >
                                <ArrowLeft size={16} />
                                {t('backToLogin')}
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
