'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Calendar, Clock, Check, X, User, MapPin, Video, FileText } from 'lucide-react';
import { useRouter, Link } from '@/i18n/routing';

interface Appointment {
    id: string;
    date: string;
    status: string;
    type: string;
    notes: string;
    rescheduleCount: number;
    patient: {
        firstName: string;
        lastName: string;
        gender: string;
        dob: string;
    };
}

import { useToast } from '@/components/ui/Toast';

export default function DoctorAppointmentsPage() {
    const t = useTranslations('Appointments');
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'upcoming' | 'pending' | 'history'>('upcoming');

    const [rescheduleData, setRescheduleData] = useState<{ id: string | null, date: string, time: string }>({ id: null, date: '', time: '' });
    const [isRescheduleOpen, setIsRescheduleOpen] = useState(false);
    const toast = useToast();

    useEffect(() => {
        fetchAppointments();
    }, []);

    const fetchAppointments = async () => {
        try {
            const res = await fetch('/api/appointments');
            if (res.ok) {
                const data = await res.json();
                setAppointments(data.appointments || []);
            }
        } catch (error) {
            console.error('Fetch appointments error:', error);
        } finally {
            setLoading(false);
        }
    };

    const updateStatus = async (id: string, status: string, newDate?: string) => {
        try {
            const body: any = { id, status };
            if (newDate) {
                body.date = newDate;
            }

            const res = await fetch('/api/appointments', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });

            if (res.ok) {
                fetchAppointments(); // Refresh list
                setIsRescheduleOpen(false);
                setRescheduleData({ id: null, date: '', time: '' });
                setRescheduleData({ id: null, date: '', time: '' });
                toast.success(t('success'));
            } else {
                const data = await res.json();
                toast.error(data.error || t('error'));
            }
        } catch (error) {
            console.error('Update status error:', error);
            toast.error(t('networkError'));
        }
    };

    const openRescheduleModal = (apt: Appointment) => {
        const dateObj = new Date(apt.date);
        setRescheduleData({
            id: apt.id,
            date: dateObj.toISOString().split('T')[0],
            time: dateObj.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false })
        });
        setIsRescheduleOpen(true);
    };

    const handleRescheduleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!rescheduleData.id || !rescheduleData.date || !rescheduleData.time) return;

        const dateTime = new Date(`${rescheduleData.date}T${rescheduleData.time}`);
        updateStatus(rescheduleData.id, 'RESCHEDULED', dateTime.toISOString());
    };

    const pendingAppointments = appointments.filter(a => a.status === 'PENDING');
    const upcomingAppointments = appointments.filter(a => a.status === 'CONFIRMED' && new Date(a.date) > new Date());
    const historyAppointments = appointments.filter(a =>
        a.status === 'COMPLETED' ||
        a.status === 'CANCELLED' ||
        (a.status === 'CONFIRMED' && new Date(a.date) <= new Date())
    );

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString(undefined, {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
    };

    const formatTime = (dateString: string) => {
        return new Date(dateString).toLocaleTimeString(undefined, {
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const renderAppointmentCard = (apt: Appointment, showActions = false) => (
        <div key={apt.id} className="mb-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                        <User size={24} />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                            {apt.patient.firstName} {apt.patient.lastName}
                        </h3>
                        <div className="mt-1 flex flex-wrap gap-3 text-sm text-gray-500">
                            <span className="flex items-center gap-1">
                                <Calendar size={14} />
                                {formatDate(apt.date)}
                            </span>
                            <span className="flex items-center gap-1">
                                <Clock size={14} />
                                {formatTime(apt.date)}
                            </span>
                            <span className="flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium">
                                {apt.type === 'ONLINE' ? <Video size={12} className="mr-1" /> : <MapPin size={12} className="mr-1" />}
                                {apt.type}
                            </span>
                        </div>
                        {apt.notes && (
                            <div className="mt-3 flex items-start gap-2 rounded-lg bg-gray-50 p-3 text-sm text-gray-600">
                                <FileText size={14} className="mt-0.5 shrink-0" />
                                <p>{apt.notes}</p>
                            </div>
                        )}
                        {apt.rescheduleCount >= 2 && (
                            <p className="mt-2 text-xs text-red-500">{t('limitReached')}</p>
                        )}
                    </div>
                </div>

                {showActions && (
                    <div className="flex flex-col gap-2 sm:flex-row">
                        <button
                            onClick={() => updateStatus(apt.id, 'CONFIRMED')}
                            className="flex items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
                        >
                            <Check size={16} />
                            {t('accept')}
                        </button>
                        <button
                            onClick={() => openRescheduleModal(apt)}
                            disabled={apt.rescheduleCount >= 2}
                            className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                        >
                            <Clock size={16} />
                            {t('reschedule')}
                        </button>
                        <button
                            onClick={() => updateStatus(apt.id, 'CANCELLED')}
                            className="flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                        >
                            <X size={16} />
                            {t('reject')}
                        </button>
                    </div>
                )}

                {!showActions && (
                    <div className={`rounded-full px-3 py-1 text-xs font-medium ${apt.status === 'CONFIRMED' ? 'bg-green-100 text-green-700' :
                        apt.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                            apt.status === 'RESCHEDULED' ? 'bg-blue-100 text-blue-700' :
                                apt.status === 'CANCELLED' ? 'bg-red-100 text-red-700' :
                                    'bg-gray-100 text-gray-700'
                        }`}>
                        {apt.status}
                    </div>
                )}
            </div>

            {apt.status === 'CONFIRMED' && (
                <div className="mt-4 flex justify-end gap-3 border-t pt-4">
                    <Link
                        href={`/dashboard/consultation/${apt.id}`}
                        className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                    >
                        <Video size={16} />
                        {t('join')}
                    </Link>

                    {new Date(apt.date) <= new Date() && (
                        <button
                            onClick={() => updateStatus(apt.id, 'COMPLETED')}
                            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                        >
                            <Check size={16} />
                            {t('complete')}
                        </button>
                    )}
                </div>
            )}
        </div>
    );

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-gray-800">{t('title')}</h1>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 border-b border-gray-200">
                <button
                    onClick={() => setActiveTab('upcoming')}
                    className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors ${activeTab === 'upcoming'
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                        }`}
                >
                    {t('upcoming')} ({upcomingAppointments.length})
                </button>
                <button
                    onClick={() => setActiveTab('pending')}
                    className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors ${activeTab === 'pending'
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                        }`}
                >
                    {t('pending')} ({pendingAppointments.length})
                </button>
                <button
                    onClick={() => setActiveTab('history')}
                    className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors ${activeTab === 'history'
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                        }`}
                >
                    {t('history')}
                </button>
            </div>

            {/* Content */}
            <div>
                {loading ? (
                    <p className="text-center text-gray-500">{t('loading')}</p>
                ) : (
                    <>
                        {activeTab === 'upcoming' && (
                            upcomingAppointments.length > 0 ? (
                                upcomingAppointments.map(apt => renderAppointmentCard(apt))
                            ) : (
                                <p className="py-8 text-center text-gray-500">{t('noUpcoming')}</p>
                            )
                        )}

                        {activeTab === 'pending' && (
                            pendingAppointments.length > 0 ? (
                                pendingAppointments.map(apt => renderAppointmentCard(apt, true))
                            ) : (
                                <p className="py-8 text-center text-gray-500">{t('noPending')}</p>
                            )
                        )}

                        {activeTab === 'history' && (
                            historyAppointments.length > 0 ? (
                                historyAppointments.map(apt => renderAppointmentCard(apt))
                            ) : (
                                <p className="py-8 text-center text-gray-500">{t('noHistory')}</p>
                            )
                        )}
                    </>
                )}
            </div>

            {/* Reschedule Modal */}
            {isRescheduleOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="mb-4 text-xl font-bold text-gray-900">{t('rescheduleTitle')}</h3>
                        <form onSubmit={handleRescheduleSubmit} className="space-y-4">
                            <div>
                                <label className="mb-1 block text-sm font-medium text-gray-700">{t('newDate')}</label>
                                <input
                                    type="date"
                                    required
                                    className="w-full rounded-lg border border-gray-300 p-2 focus:border-blue-500 focus:outline-none"
                                    value={rescheduleData.date}
                                    onChange={(e) => setRescheduleData({ ...rescheduleData, date: e.target.value })}
                                    min={new Date().toISOString().split('T')[0]}
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-sm font-medium text-gray-700">{t('newTime')}</label>
                                <input
                                    type="time"
                                    required
                                    className="w-full rounded-lg border border-gray-300 p-2 focus:border-blue-500 focus:outline-none"
                                    value={rescheduleData.time}
                                    onChange={(e) => setRescheduleData({ ...rescheduleData, time: e.target.value })}
                                />
                            </div>
                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setIsRescheduleOpen(false)}
                                    className="rounded-lg px-4 py-2 text-gray-600 hover:bg-gray-100"
                                >
                                    {t('cancel')}
                                </button>
                                <button
                                    type="submit"
                                    className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                                >
                                    {t('sendProposal')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
