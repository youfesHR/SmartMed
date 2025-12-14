'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { FileText, Calendar } from 'lucide-react';
import PrescriptionCard from '@/components/dashboard/PrescriptionCard';

interface Prescription {
    id: string;
    diagnosis: string;
    allergies?: string;
    labTests?: string;
    followUpDate?: string;
    validUntil?: string;
    createdAt: string;
    doctor: {
        firstName: string;
        lastName: string;
        specialty: string;
        licenseNumber: string;
    };
    medications: {
        id: string;
        medicationName: string;
        dosage: string;
        frequency: string;
        duration: string;
        instructions?: string;
    }[];
}

export default function PatientPrescriptionsPage() {
    const t = useTranslations('Prescriptions');
    const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
    const [loading, setLoading] = useState(true);
    const [filterDate, setFilterDate] = useState('');

    useEffect(() => {
        fetchPrescriptions();
    }, []);

    const fetchPrescriptions = async () => {
        try {
            const res = await fetch('/api/prescriptions');
            if (res.ok) {
                const data = await res.json();
                setPrescriptions(data.prescriptions || []);
            }
        } catch (error) {
            console.error('Fetch prescriptions error:', error);
        } finally {
            setLoading(false);
        }
    };

    const filteredPrescriptions = filterDate
        ? prescriptions.filter(p => {
            const prescriptionDate = new Date(p.createdAt).toISOString().split('T')[0];
            return prescriptionDate === filterDate;
        })
        : prescriptions;

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-gray-800">{t('myPrescriptions')}</h1>

            {/* Filter */}
            <div className="rounded-xl bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                    <Calendar className="text-gray-400" size={20} />
                    <input
                        type="date"
                        value={filterDate}
                        onChange={(e) => setFilterDate(e.target.value)}
                        className="flex-1 rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        placeholder={t('filterDate')}
                    />
                    {filterDate && (
                        <button
                            onClick={() => setFilterDate('')}
                            className="text-sm text-blue-600 hover:text-blue-700"
                        >
                            {t('clear')}
                        </button>
                    )}
                </div>
            </div>

            {/* Prescriptions List */}
            {loading ? (
                <div className="text-center text-gray-500">{t('loading')}</div>
            ) : filteredPrescriptions.length === 0 ? (
                <div className="rounded-xl bg-white p-12 text-center shadow-sm">
                    <FileText className="mx-auto mb-4 text-gray-400" size={48} />
                    <p className="text-gray-500">
                        {filterDate ? t('noPrescriptionsDate') : t('noPrescriptions')}
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {filteredPrescriptions.map((prescription) => (
                        <PrescriptionCard
                            key={prescription.id}
                            prescription={prescription}
                            showDoctor={true}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
