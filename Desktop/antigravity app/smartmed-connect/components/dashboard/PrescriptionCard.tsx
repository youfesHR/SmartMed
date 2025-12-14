'use client';

import { useTranslations } from 'next-intl';
import { FileText, Calendar, AlertCircle, Download } from 'lucide-react';

interface Prescription {
    id: string;
    diagnosis: string;
    allergies?: string;
    labTests?: string;
    followUpDate?: string;
    validUntil?: string;
    createdAt: string;
    patient?: {
        firstName: string;
        lastName: string;
    };
    doctor?: {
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

interface PrescriptionCardProps {
    prescription: Prescription;
    showPatient?: boolean;
    showDoctor?: boolean;
}

export default function PrescriptionCard({ prescription, showPatient, showDoctor }: PrescriptionCardProps) {
    const t = useTranslations('Prescriptions');

    const handlePrint = () => {
        window.print();
    };

    const handleDownload = () => {
        // Create a printable version
        const printWindow = window.open('', '_blank');
        if (!printWindow) return;

        const content = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>${t('prescription')} - ${prescription.id}</title>
                <style>
                    body { font-family: Arial, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; }
                    .header { text-align: center; border-bottom: 2px solid #2563eb; padding-bottom: 20px; margin-bottom: 20px; }
                    .section { margin-bottom: 20px; }
                    .section-title { font-weight: bold; color: #2563eb; margin-bottom: 10px; }
                    .medication { border: 1px solid #e5e7eb; padding: 15px; margin-bottom: 10px; border-radius: 8px; }
                    .alert { background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 10px; margin-bottom: 15px; }
                    .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; color: #6b7280; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>${t('medicalPrescription')}</h1>
                    ${showDoctor && prescription.doctor ? `
                        <p><strong>Dr. ${prescription.doctor.firstName} ${prescription.doctor.lastName}</strong></p>
                        <p>${prescription.doctor.specialty}</p>
                        <p>${t('license', { number: prescription.doctor.licenseNumber })}</p>
                    ` : ''}
                </div>

                ${showPatient && prescription.patient ? `
                    <div class="section">
                        <div class="section-title">${t('patientInfo')}</div>
                        <p><strong>${t('patient')}:</strong> ${prescription.patient.firstName} ${prescription.patient.lastName}</p>
                    </div>
                ` : ''}

                <div class="section">
                    <div class="section-title">${t('diagnosis')}</div>
                    <p>${prescription.diagnosis}</p>
                </div>

                ${prescription.allergies ? `
                    <div class="alert">
                        <strong>⚠️ ${t('allergies')}:</strong> ${prescription.allergies}
                    </div>
                ` : ''}

                <div class="section">
                    <div class="section-title">${t('medications')}</div>
                    ${prescription.medications.map((med, index) => `
                        <div class="medication">
                            <p><strong>${index + 1}. ${med.medicationName}</strong></p>
                            <p><strong>${t('dosage')}:</strong> ${med.dosage}</p>
                            <p><strong>${t('frequency')}:</strong> ${med.frequency}</p>
                            <p><strong>${t('duration')}:</strong> ${med.duration}</p>
                            ${med.instructions ? `<p><strong>${t('instructions')}:</strong> ${med.instructions}</p>` : ''}
                        </div>
                    `).join('')}
                </div>

                ${prescription.labTests ? `
                    <div class="section">
                        <div class="section-title">${t('labTests')}</div>
                        <p>${prescription.labTests}</p>
                    </div>
                ` : ''}

                ${prescription.followUpDate ? `
                    <div class="section">
                        <div class="section-title">${t('followUpDate')}</div>
                        <p>${new Date(prescription.followUpDate).toLocaleDateString()}</p>
                    </div>
                ` : ''}

                ${prescription.validUntil ? `
                    <div class="section">
                        <div class="section-title">${t('validUntilTitle')}</div>
                        <p>${new Date(prescription.validUntil).toLocaleDateString()}</p>
                    </div>
                ` : ''}

                <div class="footer">
                    <p>${t('dateIssued', { date: new Date(prescription.createdAt).toLocaleDateString() })}</p>
                    <p>${t('id', { id: prescription.id })}</p>
                </div>
            </body>
            </html>
        `;

        printWindow.document.write(content);
        printWindow.document.close();
        printWindow.print();
    };

    return (
        <div className="rounded-xl bg-white p-6 shadow-sm border border-gray-200">
            {/* Header */}
            <div className="mb-6 flex items-start justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
                        <FileText className="text-blue-600" size={24} />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900">{t('prescription')}</h3>
                        <p className="text-sm text-gray-500">
                            {new Date(prescription.createdAt).toLocaleDateString()}
                        </p>
                    </div>
                </div>
                <button
                    onClick={handleDownload}
                    className="flex items-center gap-2 rounded-lg border border-blue-600 px-4 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50"
                >
                    <Download size={16} />
                    {t('printDownload')}
                </button>
            </div>

            {/* Patient Info (for doctors) */}
            {showPatient && prescription.patient && (
                <div className="mb-4 rounded-lg bg-gray-50 p-4">
                    <p className="text-sm font-medium text-gray-700">{t('patient')}</p>
                    <p className="text-gray-900">
                        {prescription.patient.firstName} {prescription.patient.lastName}
                    </p>
                </div>
            )}

            {/* Doctor Info (for patients) */}
            {showDoctor && prescription.doctor && (
                <div className="mb-4 rounded-lg bg-gray-50 p-4">
                    <p className="text-sm font-medium text-gray-700">{t('prescribedBy')}</p>
                    <p className="font-medium text-gray-900">
                        Dr. {prescription.doctor.firstName} {prescription.doctor.lastName}
                    </p>
                    <p className="text-sm text-gray-600">{prescription.doctor.specialty}</p>
                    <p className="text-xs text-gray-500">{t('license', { number: prescription.doctor.licenseNumber })}</p>
                </div>
            )}

            {/* Diagnosis */}
            <div className="mb-4">
                <p className="mb-1 text-sm font-medium text-gray-700">{t('diagnosis')}</p>
                <p className="text-gray-900">{prescription.diagnosis}</p>
            </div>

            {/* Allergies */}
            {prescription.allergies && (
                <div className="mb-4 rounded-lg border-l-4 border-red-500 bg-red-50 p-3">
                    <div className="flex items-center gap-2">
                        <AlertCircle className="text-red-500" size={18} />
                        <p className="text-sm font-medium text-red-900">{t('allergies')}</p>
                    </div>
                    <p className="mt-1 text-sm text-red-800">{prescription.allergies}</p>
                </div>
            )}

            {/* Medications */}
            <div className="mb-4">
                <p className="mb-3 text-sm font-medium text-gray-700">{t('medications')}</p>
                <div className="space-y-3">
                    {prescription.medications.map((med, index) => (
                        <div key={med.id} className="rounded-lg border border-gray-200 p-4">
                            <p className="mb-2 font-medium text-gray-900">
                                {index + 1}. {med.medicationName}
                            </p>
                            <div className="grid grid-cols-2 gap-2 text-sm">
                                <div>
                                    <span className="text-gray-600">{t('dosage')}:</span>
                                    <span className="ml-2 text-gray-900">{med.dosage}</span>
                                </div>
                                <div>
                                    <span className="text-gray-600">{t('frequency')}:</span>
                                    <span className="ml-2 text-gray-900">{med.frequency}</span>
                                </div>
                                <div className="col-span-2">
                                    <span className="text-gray-600">{t('duration')}:</span>
                                    <span className="ml-2 text-gray-900">{med.duration}</span>
                                </div>
                                {med.instructions && (
                                    <div className="col-span-2">
                                        <span className="text-gray-600">{t('instructions')}:</span>
                                        <span className="ml-2 text-gray-900">{med.instructions}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Lab Tests */}
            {prescription.labTests && (
                <div className="mb-4">
                    <p className="mb-1 text-sm font-medium text-gray-700">{t('labTests')}</p>
                    <p className="text-gray-900">{prescription.labTests}</p>
                </div>
            )}

            {/* Follow-up Date */}
            {prescription.followUpDate && (
                <div className="mb-4 flex items-center gap-2 rounded-lg bg-blue-50 p-3">
                    <Calendar className="text-blue-600" size={18} />
                    <div>
                        <p className="text-sm font-medium text-blue-900">{t('followUp')}</p>
                        <p className="text-sm text-blue-700">
                            {new Date(prescription.followUpDate).toLocaleDateString()}
                        </p>
                    </div>
                </div>
            )}

            {/* Validity */}
            {prescription.validUntil && (
                <div className="mb-4">
                    <p className="text-sm text-gray-600">
                        {t('validUntil', { date: new Date(prescription.validUntil).toLocaleDateString() })}
                    </p>
                </div>
            )}

            {/* Footer */}
            <div className="mt-6 border-t border-gray-200 pt-4">
                <p className="text-xs text-gray-500">{t('id', { id: prescription.id })}</p>
            </div>
        </div>
    );
}
