'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Users, Clock, Check, X } from 'lucide-react';
import { useRouter } from '@/i18n/routing';

interface AccessRequest {
    id: string;
    status: string;
    createdAt: string;
    patient: {
        id: string;
        firstName: string;
        lastName: string;
        user: {
            id: string;
            email: string;
        };
    };
}

export default function DoctorPatientsPage() {
    const t = useTranslations('DoctorPatients');
    const router = useRouter();
    const [pending, setPending] = useState<AccessRequest[]>([]);
    const [approved, setApproved] = useState<AccessRequest[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchPatients();
    }, []);

    const fetchPatients = async () => {
        try {
            const res = await fetch('/api/doctor/patients', { cache: 'no-store' });
            if (res.ok) {
                const data = await res.json();
                setPending(data.pending || []);
                setApproved(data.approved || []);
            }
        } catch (error) {
            console.error('Fetch patients error:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleRequest = async (requestId: string, action: 'approve' | 'reject') => {
        try {
            const res = await fetch('/api/doctor/patients', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ requestId, action }),
            });

            if (res.ok) {
                fetchPatients();
            }
        } catch (error) {
            console.error('Handle request error:', error);
        }
    };

    if (loading) {
        return <div className="text-center">Loading...</div>;
    }

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-gray-800">{t('title')}</h1>

            {/* Pending Access Requests */}
            <div className="rounded-xl bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center gap-2">
                    <Clock className="text-yellow-600" size={20} />
                    <h2 className="text-lg font-semibold text-gray-800">
                        {t('pendingRequests')} ({pending.length})
                    </h2>
                </div>

                {pending.length === 0 ? (
                    <p className="text-gray-500">{t('noPending')}</p>
                ) : (
                    <div className="space-y-3">
                        {pending.map((request) => (
                            <div
                                key={request.id}
                                className="flex items-center justify-between rounded-lg border border-gray-200 p-4"
                            >
                                <div className="flex items-center gap-4">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-lg font-bold text-blue-600">
                                        {request.patient.firstName[0]}{request.patient.lastName[0]}
                                    </div>
                                    <div>
                                        <p className="font-medium text-gray-900">
                                            {request.patient.firstName} {request.patient.lastName}
                                        </p>
                                        <p className="text-sm text-gray-500">{request.patient.user.email}</p>
                                        <p className="text-xs text-gray-400">
                                            {t('requested', { date: new Date(request.createdAt).toLocaleDateString() })}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => handleRequest(request.id, 'approve')}
                                        className="flex items-center gap-1 rounded-lg bg-green-600 px-3 py-2 text-sm font-medium text-white hover:bg-green-700"
                                    >
                                        <Check size={16} />
                                        {t('approve')}
                                    </button>
                                    <button
                                        onClick={() => handleRequest(request.id, 'reject')}
                                        className="flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                    >
                                        <X size={16} />
                                        {t('reject')}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Approved Patients */}
            <div className="rounded-xl bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center gap-2">
                    <Users className="text-green-600" size={20} />
                    <h2 className="text-lg font-semibold text-gray-800">
                        {t('myPatients')} ({approved.length})
                    </h2>
                </div>

                {approved.length === 0 ? (
                    <p className="text-gray-500">{t('noPatients')}</p>
                ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {approved.map((request) => (
                            <div
                                key={request.id}
                                className="rounded-lg border border-gray-200 p-4 transition-shadow hover:shadow-md"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-lg font-bold text-green-600">
                                        {request.patient.firstName[0]}{request.patient.lastName[0]}
                                    </div>
                                    <div className="flex-1">
                                        <p className="font-medium text-gray-900">
                                            {request.patient.firstName} {request.patient.lastName}
                                        </p>
                                        <p className="text-sm text-gray-500">{request.patient.user.email}</p>
                                    </div>
                                </div>
                                <div className="mt-3 flex gap-2">
                                    <button
                                        onClick={() => router.push(`/dashboard/doctor/patient-records?patientId=${request.patient.id}&patientName=${request.patient.firstName} ${request.patient.lastName}`)}
                                        className="flex-1 rounded-lg border border-blue-600 px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50"
                                    >
                                        {t('viewRecords')}
                                    </button>
                                    <button
                                        onClick={() => router.push(`/dashboard/messages?userId=${request.patient.user.id}&userName=${request.patient.firstName} ${request.patient.lastName}`)}
                                        className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
                                    >
                                        {t('message')}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
