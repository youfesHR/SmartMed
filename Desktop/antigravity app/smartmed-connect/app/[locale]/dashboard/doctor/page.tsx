'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Calendar, Users, Clock, DollarSign } from 'lucide-react';
import { useRouter } from '@/i18n/routing';

interface DashboardStats {
    upcomingAppointmentsCount: number;
    totalPatients: number;
    pendingRequestsCount: number;
    earnings: number;
}

interface Appointment {
    id: string;
    date: string;
    type: string;
    patient: {
        firstName: string;
        lastName: string;
    };
}

interface AccessRequest {
    id: string;
    patient: {
        firstName: string;
        lastName: string;
    };
}

export default function DoctorDashboard() {
    const t = useTranslations('Dashboard');
    const router = useRouter();
    const [stats, setStats] = useState<DashboardStats>({
        upcomingAppointmentsCount: 0,
        totalPatients: 0,
        pendingRequestsCount: 0,
        earnings: 0,
    });
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [pendingRequests, setPendingRequests] = useState<AccessRequest[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            const res = await fetch('/api/doctor/dashboard');
            if (res.ok) {
                const data = await res.json();
                setStats(data.stats);
                setAppointments(data.upcomingAppointments || []);
                setPendingRequests(data.pendingRequests || []);
            }
        } catch (error) {
            console.error('Fetch dashboard error:', error);
        } finally {
            setLoading(false);
        }
    };


    const handleAccessRequest = async (requestId: string, action: 'approve' | 'reject') => {
        try {
            const res = await fetch('/api/doctor/patients', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ requestId, action }),
            });

            if (res.ok) {
                fetchDashboardData(); // Refresh data
            }
        } catch (error) {
            console.error('Handle request error:', error);
        }
    };

    const statCards = [
        { label: t('upcomingAppointments'), value: stats.upcomingAppointmentsCount, icon: Calendar, color: 'bg-blue-500' },
        { label: t('totalPatients'), value: stats.totalPatients, icon: Users, color: 'bg-green-500' },
        { label: t('pendingRequests'), value: stats.pendingRequestsCount, icon: Clock, color: 'bg-yellow-500' },
        { label: t('earnings'), value: `${stats.earnings.toLocaleString()} TND`, icon: DollarSign, color: 'bg-purple-500' },
    ];

    if (loading) {
        return <div className="p-8 text-center text-gray-500">{t('loading')}</div>;
    }

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-gray-800">{t('overview')}</h1>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
                {statCards.map((stat, index) => {
                    const Icon = stat.icon;
                    return (
                        <div key={index} className="rounded-xl bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-gray-500">{stat.label}</p>
                                    <p className="mt-2 text-3xl font-bold text-gray-900">{stat.value}</p>
                                </div>
                                <div className={`rounded-lg p-3 ${stat.color} bg-opacity-10`}>
                                    <Icon className={`h-6 w-6 ${stat.color.replace('bg-', 'text-')}`} />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Recent Activity / Appointments */}
                <div className="rounded-xl bg-white p-6 shadow-sm">
                    <h2 className="mb-4 text-lg font-semibold text-gray-800">{t('upcomingAppointments')}</h2>
                    {appointments.length === 0 ? (
                        <p className="text-gray-500">{t('noAppointments')}</p>
                    ) : (
                        <div className="space-y-4">
                            {appointments.map((apt) => (
                                <div key={apt.id} className="flex items-center justify-between rounded-lg border border-gray-100 p-4 hover:bg-gray-50">
                                    <div className="flex items-center gap-4">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-600 font-bold">
                                            {apt.patient.firstName[0]}{apt.patient.lastName[0]}
                                        </div>
                                        <div>
                                            <p className="font-medium text-gray-900">{apt.patient.firstName} {apt.patient.lastName}</p>
                                            <p className="text-sm text-gray-500">{apt.type}</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-medium text-gray-900">
                                            {new Date(apt.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </p>
                                        <p className="text-sm text-gray-500">
                                            {new Date(apt.date).toLocaleDateString()}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Pending Requests */}
                <div className="rounded-xl bg-white p-6 shadow-sm">
                    <h2 className="mb-4 text-lg font-semibold text-gray-800">{t('pendingRequests')}</h2>
                    {pendingRequests.length === 0 ? (
                        <p className="text-gray-500">{t('noPending')}</p>
                    ) : (
                        <div className="space-y-4">
                            {pendingRequests.map((request) => (
                                <div key={request.id} className="flex items-center justify-between rounded-lg border border-gray-100 p-4 hover:bg-gray-50">
                                    <div className="flex items-center gap-4">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-yellow-100 text-yellow-600 font-bold">
                                            {request.patient.firstName[0]}{request.patient.lastName[0]}
                                        </div>
                                        <div>
                                            <p className="font-medium text-gray-900">{request.patient.firstName} {request.patient.lastName}</p>
                                            <p className="text-sm text-gray-500">{t('requestingAccess')}</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleAccessRequest(request.id, 'approve')}
                                            className="rounded-lg bg-blue-600 px-3 py-1 text-sm font-medium text-white hover:bg-blue-700"
                                        >
                                            {t('accept')}
                                        </button>
                                        <button
                                            onClick={() => handleAccessRequest(request.id, 'reject')}
                                            className="rounded-lg border border-gray-300 px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                        >
                                            {t('decline')}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
