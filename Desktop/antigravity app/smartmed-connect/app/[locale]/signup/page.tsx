'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import LanguageSwitcher from '@/components/LanguageSwitcher';

export default function SignupPage() {
    const t = useTranslations('Auth');
    const router = useRouter();

    const [step, setStep] = useState<'form' | 'otp'>('form');
    const [email, setEmail] = useState('');
    const [role, setRole] = useState<'PATIENT' | 'DOCTOR'>('PATIENT');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [devOtp, setDevOtp] = useState('');

    const handleSignup = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        const formData = new FormData(e.currentTarget);
        const data: any = {
            email: formData.get('email') as string,
            password: formData.get('password') as string,
            role,
            firstName: formData.get('firstName') as string,
            lastName: formData.get('lastName') as string,
        };

        if (role === 'DOCTOR') {
            data.specialty = formData.get('specialty') as string;
            data.licenseNumber = formData.get('licenseNumber') as string;
            const fee = formData.get('consultationFee') as string;
            data.consultationFee = fee ? parseFloat(fee) : 0;
        }

        try {
            const res = await fetch('/api/auth/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });

            const result = await res.json();

            if (!res.ok) {
                setError(result.error || 'Signup failed');
                return;
            }

            setEmail(data.email);
            if (result.devOtp) setDevOtp(result.devOtp);
            setStep('otp');
        } catch (err) {
            setError('Network error');
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtp = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        const formData = new FormData(e.currentTarget);
        const otp = formData.get('otp') as string;

        try {
            const res = await fetch('/api/auth/verify-otp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, otp }),
            });

            const result = await res.json();

            if (!res.ok) {
                setError(result.error || 'Verification failed');
                return;
            }

            // Redirect based on role
            const dashboardPath = result.user.role === 'DOCTOR' ? '/dashboard/doctor' : '/dashboard/patient';
            router.push(dashboardPath);
        } catch (err) {
            setError('Network error');
        } finally {
            setLoading(false);
        }
    };

    if (step === 'otp') {
        return (
            <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-teal-50 p-4 relative">
                <div className="absolute top-4 right-4">
                    <LanguageSwitcher />
                </div>
                <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
                    <h1 className="mb-6 text-3xl font-bold text-blue-600">
                        {t('verifyOtp')}
                    </h1>

                    {devOtp && (
                        <div className="mb-4 rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800">
                            Dev OTP: <strong>{devOtp}</strong>
                        </div>
                    )}

                    {error && (
                        <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleVerifyOtp} className="space-y-4">
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                {t('otpCode')}
                            </label>
                            <input
                                type="text"
                                name="otp"
                                required
                                maxLength={6}
                                className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
                        >
                            {loading ? 'Verifying...' : t('verifyOtp')}
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-teal-50 p-4 relative">
            <div className="absolute top-4 right-4">
                <LanguageSwitcher />
            </div>
            <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
                <h1 className="mb-6 text-3xl font-bold text-blue-600">
                    {t('signup')}
                </h1>

                {error && (
                    <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSignup} className="space-y-4">
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            {t('role')}
                        </label>
                        <div className="flex gap-4">
                            <button
                                type="button"
                                onClick={() => setRole('PATIENT')}
                                className={`flex-1 rounded-lg border-2 px-4 py-3 font-medium transition-colors ${role === 'PATIENT'
                                    ? 'border-blue-600 bg-blue-50 text-blue-600'
                                    : 'border-gray-300 text-gray-700 hover:border-gray-400'
                                    }`}
                            >
                                {t('patient')}
                            </button>
                            <button
                                type="button"
                                onClick={() => setRole('DOCTOR')}
                                className={`flex-1 rounded-lg border-2 px-4 py-3 font-medium transition-colors ${role === 'DOCTOR'
                                    ? 'border-blue-600 bg-blue-50 text-blue-600'
                                    : 'border-gray-300 text-gray-700 hover:border-gray-400'
                                    }`}
                            >
                                {t('doctor')}
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                {t('firstName')}
                            </label>
                            <input
                                type="text"
                                name="firstName"
                                required
                                className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                            />
                        </div>
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                {t('lastName')}
                            </label>
                            <input
                                type="text"
                                name="lastName"
                                required
                                className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            {t('email')}
                        </label>
                        <input
                            type="email"
                            name="email"
                            required
                            className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            {t('password')}
                        </label>
                        <input
                            type="password"
                            name="password"
                            required
                            minLength={8}
                            className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                        />
                    </div>

                    {role === 'DOCTOR' && (
                        <>
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    {t('specialty')}
                                </label>
                                <input
                                    type="text"
                                    name="specialty"
                                    required
                                    className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                                />
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    {t('licenseNumber')}
                                </label>
                                <input
                                    type="text"
                                    name="licenseNumber"
                                    required
                                    className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                                />
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    {t('consultationFee')} (TND)
                                </label>
                                <input
                                    type="number"
                                    name="consultationFee"
                                    required
                                    min="0"
                                    step="0.01"
                                    className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                                />
                            </div>
                        </>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
                    >
                        {loading ? 'Processing...' : t('sendOtp')}
                    </button>

                    <p className="text-center text-sm text-gray-600">
                        {t('alreadyHaveAccount')}{' '}
                        <Link href="/login" className="font-medium text-blue-600 hover:underline">
                            {t('login')}
                        </Link>
                    </p>
                </form>
            </div>
        </div>
    );
}
