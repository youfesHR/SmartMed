'use client';

import { useState, useEffect } from 'react';
import { Search, UserPlus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useToast } from '@/components/ui/Toast';

interface Doctor {
    id: string;
    firstName: string;
    lastName: string;
    specialty: string;
    consultationFee: number;
}

export default function DoctorSearch() {
    const t = useTranslations('Dashboard');
    const [query, setQuery] = useState('');
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [loading, setLoading] = useState(false);
    const [isBookingOpen, setIsBookingOpen] = useState(false);
    const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
    const [bookingData, setBookingData] = useState({ date: '', time: '', type: 'ONLINE', notes: '' });
    const [bookingLoading, setBookingLoading] = useState(false);
    const toast = useToast();

    // Simple debounce effect
    useEffect(() => {
        const timer = setTimeout(() => {
            searchDoctors(query);
        }, 500);

        return () => clearTimeout(timer);
    }, [query]);

    const searchDoctors = async (q: string) => {
        setLoading(true);
        try {
            const res = await fetch(`/api/doctors/search?q=${encodeURIComponent(q)}`);
            if (res.ok) {
                const data = await res.json();
                setDoctors(data.doctors || []);
            }
        } catch (error) {
            console.error('Search error:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleRequestAccess = async (doctorId: string) => {
        try {
            const res = await fetch('/api/patient/request-access', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ doctorId }),
            });

            const data = await res.json();

            if (res.ok) {
                toast.success('Access request sent successfully!');
            } else {
                toast.error(data.error || 'Failed to send request');
            }
        } catch (error) {
            console.error(error);
            toast.error('Network error');
        }
    };

    const openBookingModal = (doctor: Doctor) => {
        setSelectedDoctor(doctor);
        setIsBookingOpen(true);
    };

    const handleBookingSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedDoctor || !bookingData.date || !bookingData.time) return;

        setBookingLoading(true);
        try {
            const dateTime = new Date(`${bookingData.date}T${bookingData.time}`);

            const res = await fetch('/api/appointments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    doctorId: selectedDoctor.id,
                    date: dateTime.toISOString(),
                    type: bookingData.type,
                    notes: bookingData.notes
                }),
            });

            const data = await res.json();

            if (res.ok) {
                toast.success('Appointment booked successfully!');
                setIsBookingOpen(false);
                setBookingData({ date: '', time: '', type: 'ONLINE', notes: '' });
                setSelectedDoctor(null);
            } else {
                toast.error(data.error || 'Failed to book appointment');
            }
        } catch (error) {
            console.error(error);
            toast.error('Network error');
        } finally {
            setBookingLoading(false);
        }
    };

    return (
        <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-800">Find a Doctor</h2>

            <div className="relative mb-6">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-500">
                    <Search size={20} />
                </span>
                <input
                    type="text"
                    className="w-full rounded-lg border border-gray-300 bg-gray-50 py-3 pl-10 pr-4 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="Search by name or specialty..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                />
            </div>

            {loading && <p className="text-center text-gray-500">Searching...</p>}

            <div className="space-y-4">
                {doctors.map((doctor) => (
                    <div key={doctor.id} className="flex items-center justify-between rounded-lg border border-gray-100 p-4 transition-colors hover:bg-gray-50">
                        <div className="flex items-center gap-4">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-lg font-bold text-blue-600">
                                {doctor.firstName[0]}{doctor.lastName[0]}
                            </div>
                            <div>
                                <p className="font-medium text-gray-900">Dr. {doctor.firstName} {doctor.lastName}</p>
                                <p className="text-sm text-blue-600">{doctor.specialty}</p>
                                <p className="text-xs text-gray-500">{doctor.consultationFee} TND / Visit</p>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => handleRequestAccess(doctor.id)}
                                className="flex items-center gap-2 rounded-lg border border-blue-600 px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50"
                            >
                                <UserPlus size={16} />
                                Access
                            </button>
                            <button
                                onClick={() => openBookingModal(doctor)}
                                className="flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
                            >
                                Book
                            </button>
                        </div>
                    </div>
                ))}

                {query && !loading && doctors.length === 0 && (
                    <p className="text-center text-gray-500">No doctors found.</p>
                )}
            </div>

            {/* Booking Modal */}
            {isBookingOpen && selectedDoctor && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="mb-4 text-xl font-bold text-gray-900">
                            Book Appointment with Dr. {selectedDoctor.firstName} {selectedDoctor.lastName}
                        </h3>

                        <form onSubmit={handleBookingSubmit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="mb-1 block text-sm font-medium text-gray-700">Date</label>
                                    <input
                                        type="date"
                                        required
                                        className="w-full rounded-lg border border-gray-300 p-2 focus:border-blue-500 focus:outline-none"
                                        value={bookingData.date}
                                        onChange={(e) => setBookingData({ ...bookingData, date: e.target.value })}
                                        min={new Date().toISOString().split('T')[0]}
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium text-gray-700">Time</label>
                                    <input
                                        type="time"
                                        required
                                        className="w-full rounded-lg border border-gray-300 p-2 focus:border-blue-500 focus:outline-none"
                                        value={bookingData.time}
                                        onChange={(e) => setBookingData({ ...bookingData, time: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium text-gray-700">Type</label>
                                <select
                                    className="w-full rounded-lg border border-gray-300 p-2 focus:border-blue-500 focus:outline-none"
                                    value={bookingData.type}
                                    onChange={(e) => setBookingData({ ...bookingData, type: e.target.value })}
                                >
                                    <option value="ONLINE">Online Consultation</option>
                                    <option value="ONSITE">On-site Visit</option>
                                </select>
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium text-gray-700">Notes</label>
                                <textarea
                                    className="w-full rounded-lg border border-gray-300 p-2 focus:border-blue-500 focus:outline-none"
                                    rows={3}
                                    placeholder="Briefly describe your symptoms..."
                                    value={bookingData.notes}
                                    onChange={(e) => setBookingData({ ...bookingData, notes: e.target.value })}
                                />
                            </div>

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setIsBookingOpen(false)}
                                    className="rounded-lg px-4 py-2 text-gray-600 hover:bg-gray-100"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={bookingLoading}
                                    className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
                                >
                                    {bookingLoading ? 'Booking...' : 'Confirm Booking'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
