'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Calendar, FileText, Activity, Pill } from 'lucide-react';
import DoctorSearch from '@/components/dashboard/DoctorSearch';
import { useToast } from '@/components/ui/Toast';

interface DashboardStats {
    upcomingAppointmentsCount: number;
    medicalRecordsCount: number;
    prescriptionsCount: number;
    healthScore: number;
}

interface Appointment {
    id: string;
    date: string;
    doctor: {
        firstName: string;
        lastName: string;
        specialty: string;
    };
}

export default function PatientDashboard() {
    const t = useTranslations('Dashboard');
    const toast = useToast();
    const [stats, setStats] = useState<DashboardStats>({
        upcomingAppointmentsCount: 0,
        medicalRecordsCount: 0,
        prescriptionsCount: 0,
        healthScore: 98,
    });
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            const res = await fetch('/api/patient/dashboard');
            if (res.ok) {
                const data = await res.json();
                setStats(data.stats);
                setAppointments(data.upcomingAppointments || []);
                checkReminders(data.upcomingAppointments || []);
            }
        } catch (error) {
            console.error('Fetch dashboard error:', error);
        } finally {
            setLoading(false);
        }
    };

    const checkReminders = (appointments: Appointment[]) => {
        if (appointments.length === 0) return;

        const nextAppointment = new Date(appointments[0].date);
        const now = new Date();
        const diffMs = nextAppointment.getTime() - now.getTime();
        const diffHours = diffMs / (1000 * 60 * 60);

        if (diffHours > 0 && diffHours <= 24) {
            const timeString = nextAppointment.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            toast.info(t('reminder', {
                doctor: appointments[0].doctor.lastName,
                when: diffHours <= 1 ? t('soon') : t('tomorrow'),
                time: timeString
            }));
        }
    };

    const statCards = [
        { label: t('upcomingAppointments'), value: stats.upcomingAppointmentsCount, icon: Calendar, color: 'bg-blue-500' },
        { label: t('records'), value: stats.medicalRecordsCount, icon: FileText, color: 'bg-green-500' },
        { label: t('prescriptions'), value: stats.prescriptionsCount, icon: Pill, color: 'bg-purple-500' },
    ];

    if (loading) {
        return <div className="p-8 text-center text-gray-500">{t('loading')}</div>;
    }

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-gray-800">{t('overview')}</h1>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {statCards.map((stat, index) => {
                    const Icon = stat.icon;
                    return (
                        <div key={index} className="rounded-xl bg-white/70 backdrop-blur-md p-6 shadow-md transition-all duration-300 hover:shadow-xl hover:bg-white/80 hover:-translate-y-1">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-gray-600">{stat.label}</p>
                                    <p className="mt-2 text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-700">{stat.value}</p>
                                </div>
                                <div className={`rounded-xl p-4 shadow-lg ${stat.color} bg-opacity-20 backdrop-blur-sm`}>
                                    <Icon className={`h-6 w-6 ${stat.color.replace('bg-', 'text-')}`} />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Doctor Search */}
                <div className="transform transition-all duration-300 hover:scale-[1.01]">
                    <DoctorSearch />
                </div>

                {/* Upcoming Appointments */}
                <div className="rounded-xl bg-white/70 backdrop-blur-md p-6 shadow-md transition-all duration-300 hover:shadow-xl">
                    <h2 className="mb-4 text-lg font-bold text-gray-800 flex items-center gap-2">
                        <Calendar className="text-blue-500" size={20} />
                        {t('upcomingAppointments')}
                    </h2>
                    {appointments.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-8 text-center bg-white/50 rounded-xl border border-dashed border-gray-300">
                            <Calendar size={48} className="text-gray-300 mb-2" />
                            <p className="text-gray-500 font-medium">{t('noAppointments')}</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {appointments.map((apt) => (
                                <div key={apt.id} className="flex items-center justify-between rounded-xl bg-white/60 border border-white/40 p-4 shadow-sm transition-all hover:bg-white hover:shadow-md hover:scale-[1.02]">
                                    <div className="flex items-center gap-4">
                                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-blue-200 text-blue-700 font-bold shadow-sm">
                                            {apt.doctor.firstName[0]}{apt.doctor.lastName[0]}
                                        </div>
                                        <div>
                                            <p className="font-bold text-gray-900">Dr. {apt.doctor.firstName} {apt.doctor.lastName}</p>
                                            <p className="text-sm text-blue-600 font-medium">{apt.doctor.specialty}</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className="inline-flex flex-col items-end">
                                            <span className="font-bold text-gray-800 bg-blue-50 px-3 py-1 rounded-full text-sm">
                                                {new Date(apt.date).toLocaleDateString()}
                                            </span>
                                            <span className="text-sm text-gray-500 mt-1 font-medium flex items-center gap-1">
                                                {new Date(apt.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>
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
