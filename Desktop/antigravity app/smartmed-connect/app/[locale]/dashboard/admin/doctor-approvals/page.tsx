'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Check, X, User, Mail, Calendar, Award } from 'lucide-react';

interface PendingDoctor {
    id: string;
    firstName: string;
    lastName: string;
    specialty: string;
    licenseNumber: string;
    consultationFee: number;
    user: {
        email: string;
        createdAt: string;
    };
}

export default function DoctorApprovalsPage() {
    const t = useTranslations('Admin');
    const [doctors, setDoctors] = useState<PendingDoctor[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchPendingDoctors();
    }, []);

    const fetchPendingDoctors = async () => {
        try {
            const res = await fetch('/api/admin/doctor-approvals');
            if (res.ok) {
                const data = await res.json();
                setDoctors(data.doctors);
            }
        } catch (error) {
            console.error('Failed to fetch pending doctors:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleApproval = async (doctorId: string, approved: boolean) => {
        try {
            const res = await fetch('/api/admin/doctor-approvals', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ doctorId, approved }),
            });

            if (res.ok) {
                // Remove from list
                setDoctors(doctors.filter(d => d.id !== doctorId));
            }
        } catch (error) {
            console.error('Failed to update approval:', error);
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-800">{t('doctorApprovals')}</h1>
                <p className="text-sm text-gray-500 mt-1">{t('approvalsDescription')}</p>
            </div>

            {loading ? (
                <div className="text-center py-12">{t('loading')}</div>
            ) : doctors.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
                    <User className="mx-auto text-gray-400 mb-4" size={48} />
                    <p className="text-gray-600">{t('noApprovals')}</p>
                </div>
            ) : (
                <div className="grid gap-4">
                    {doctors.map((doctor) => (
                        <div key={doctor.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <div className="flex items-start justify-between">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-4">
                                        <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-lg">
                                            {doctor.firstName[0]}{doctor.lastName[0]}
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-bold text-gray-900">
                                                Dr. {doctor.firstName} {doctor.lastName}
                                            </h3>
                                            <p className="text-sm text-gray-500">{doctor.specialty}</p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                        <div className="flex items-center gap-2 text-gray-600">
                                            <Mail size={16} />
                                            <span>{doctor.user.email}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-gray-600">
                                            <Award size={16} />
                                            <span>{t('license', { number: doctor.licenseNumber })}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-gray-600">
                                            <Calendar size={16} />
                                            <span>{t('registered', { date: new Date(doctor.user.createdAt).toLocaleDateString() })}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-gray-600">
                                            <span>{t('fee', { amount: doctor.consultationFee })}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-2 ml-4">
                                    <button
                                        onClick={() => handleApproval(doctor.id, true)}
                                        className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                                    >
                                        <Check size={18} />
                                        {t('approve')}
                                    </button>
                                    <button
                                        onClick={() => handleApproval(doctor.id, false)}
                                        className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                                    >
                                        <X size={18} />
                                        {t('reject')}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
