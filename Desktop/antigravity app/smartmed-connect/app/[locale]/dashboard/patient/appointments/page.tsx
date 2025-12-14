'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Calendar, Clock, MapPin, Video, FileText, Plus, Check, X } from 'lucide-react';
import DoctorSearch from '@/components/dashboard/DoctorSearch';
import { Link } from '@/i18n/routing';

interface Appointment {
    id: string;
    date: string;
    status: string;
    type: string;
    notes: string;
    rescheduleCount: number;
    doctor: {
        firstName: string;
        lastName: string;
        specialty: string;
    };
}

import { useToast } from '@/components/ui/Toast';

export default function PatientAppointmentsPage() {
    const t = useTranslations('PatientAppointments');
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [loading, setLoading] = useState(true);
    const [rescheduleData, setRescheduleData] = useState<{ id: string | null, date: string, time: string }>({ id: null, date: '', time: '' });
    const [isRescheduleOpen, setIsRescheduleOpen] = useState(false);
    const [isBookModalOpen, setIsBookModalOpen] = useState(false);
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
                toast.success('Appointment updated successfully');
            } else {
                const data = await res.json();
                toast.error(data.error || 'Failed to update appointment');
            }
        } catch (error) {
            console.error('Update status error:', error);
            toast.error('Network error');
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
        // Patient rescheduling sets status to PENDING (waiting for doctor approval)
        updateStatus(rescheduleData.id, 'PENDING', dateTime.toISOString());
    };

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

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-gray-800">{t('myAppointments')}</h1>
                <button
                    onClick={() => setIsBookModalOpen(true)}
                    className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                >
                    <Plus size={20} />
                    {t('bookAppointment')}
                </button>
            </div>

            <div>
                {loading ? (
                    <p className="text-center text-gray-500">{t('loadingAppointments')}</p>
                ) : appointments.length === 0 ? (
                    <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
                        <Calendar size={48} className="mx-auto mb-4 text-gray-300" />
                        <h3 className="text-lg font-medium text-gray-900">{t('noAppointments')}</h3>
                        <p className="mt-1 text-gray-500">{t('bookFirstAppointment')}</p>
                    </div>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {appointments.map((apt) => (
                            <div key={apt.id} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
                                <div className="mb-4 flex items-start justify-between">
                                    <div>
                                        <h3 className="font-semibold text-gray-900">
                                            Dr. {apt.doctor.firstName} {apt.doctor.lastName}
                                        </h3>
                                        <p className="text-sm text-blue-600">{apt.doctor.specialty}</p>
                                    </div>
                                    <div className={`rounded-full px-2 py-1 text-xs font-medium ${apt.status === 'CONFIRMED' ? 'bg-green-100 text-green-700' :
                                        apt.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                                            apt.status === 'RESCHEDULED' ? 'bg-blue-100 text-blue-700' :
                                                apt.status === 'CANCELLED' ? 'bg-red-100 text-red-700' :
                                                    'bg-gray-100 text-gray-700'
                                        }`}>
                                        {apt.status === 'RESCHEDULED' ? t('newProposal') : apt.status}
                                    </div>
                                </div>

                                <div className="space-y-2 text-sm text-gray-600">
                                    <div className="flex items-center gap-2">
                                        <Calendar size={16} className="text-gray-400" />
                                        {formatDate(apt.date)}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Clock size={16} className="text-gray-400" />
                                        {formatTime(apt.date)}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {apt.type === 'ONLINE' ? <Video size={16} className="text-gray-400" /> : <MapPin size={16} className="text-gray-400" />}
                                        {apt.type} {t('consultation')}
                                    </div>
                                    {apt.rescheduleCount >= 2 && (
                                        <p className="mt-2 text-xs text-red-500">{t('rescheduleLimitReached')}</p>
                                    )}
                                </div>

                                {apt.status === 'CONFIRMED' && (
                                    <div className="mt-4 border-t pt-4">
                                        <Link
                                            href={`/dashboard/consultation/${apt.id}`}
                                            className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                                        >
                                            <Video size={16} />
                                            {t('joinConsultation')}
                                        </Link>
                                    </div>
                                )}

                                {apt.status === 'RESCHEDULED' && (
                                    <div className="mt-4 flex gap-2 border-t pt-4">
                                        <button
                                            onClick={() => updateStatus(apt.id, 'CONFIRMED')}
                                            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-green-600 px-3 py-2 text-sm font-medium text-white hover:bg-green-700"
                                        >
                                            <Check size={16} />
                                            {t('accept')}
                                        </button>
                                        <button
                                            onClick={() => openRescheduleModal(apt)}
                                            disabled={apt.rescheduleCount >= 2}
                                            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                                        >
                                            <Clock size={16} />
                                            {t('propose')}
                                        </button>
                                    </div>
                                )}

                                {apt.status === 'PENDING' && (
                                    <div className="mt-4 flex gap-2 border-t pt-4">
                                        <button
                                            onClick={() => updateStatus(apt.id, 'CANCELLED')}
                                            className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                                        >
                                            <X size={16} />
                                            {t('cancel')}
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Reschedule Modal */}
            {isRescheduleOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="mb-4 text-xl font-bold text-gray-900">{t('proposeNewTime')}</h3>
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

            {/* Booking Modal */}
            {isBookModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
                    <div className="relative w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
                        <button
                            onClick={() => {
                                setIsBookModalOpen(false);
                                fetchAppointments(); // Refresh list after potential booking
                            }}
                            className="absolute right-4 top-4 text-gray-500 hover:text-gray-700"
                        >
                            <X size={24} />
                        </button>
                        <DoctorSearch />
                    </div>
                </div>
            )}
        </div>
    );
}
