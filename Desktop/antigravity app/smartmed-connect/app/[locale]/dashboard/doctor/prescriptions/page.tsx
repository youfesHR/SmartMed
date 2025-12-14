'use client';

import { useState, useEffect } from 'react';
import { Plus, FileText } from 'lucide-react';
import PrescriptionForm from '@/components/dashboard/PrescriptionForm';
import PrescriptionCard from '@/components/dashboard/PrescriptionCard';

interface Prescription {
    id: string;
    diagnosis: string;
    allergies?: string;
    labTests?: string;
    followUpDate?: string;
    validUntil?: string;
    createdAt: string;
    patient: {
        firstName: string;
        lastName: string;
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

export default function DoctorPrescriptionsPage() {
    const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
    const [loading, setLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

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

    const filteredPrescriptions = prescriptions.filter(p =>
        p.patient.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.patient.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.diagnosis.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-gray-800">Prescriptions</h1>
                <button
                    onClick={() => setIsFormOpen(true)}
                    className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                >
                    <Plus size={20} />
                    Create Prescription
                </button>
            </div>

            {/* Search */}
            <div className="rounded-xl bg-white p-4 shadow-sm">
                <input
                    type="text"
                    placeholder="Search by patient name or diagnosis..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
            </div>

            {/* Prescriptions List */}
            {loading ? (
                <div className="text-center text-gray-500">Loading prescriptions...</div>
            ) : filteredPrescriptions.length === 0 ? (
                <div className="rounded-xl bg-white p-12 text-center shadow-sm">
                    <FileText className="mx-auto mb-4 text-gray-400" size={48} />
                    <p className="text-gray-500">
                        {searchQuery ? 'No prescriptions found matching your search.' : 'No prescriptions yet. Create your first prescription!'}
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {filteredPrescriptions.map((prescription) => (
                        <PrescriptionCard
                            key={prescription.id}
                            prescription={prescription}
                            showPatient={true}
                        />
                    ))}
                </div>
            )}

            {/* Prescription Form Modal */}
            {isFormOpen && (
                <PrescriptionForm
                    onClose={() => setIsFormOpen(false)}
                    onSuccess={fetchPrescriptions}
                />
            )}
        </div>
    );
}
