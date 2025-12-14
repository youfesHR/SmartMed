'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { FileText, Eye, ArrowLeft, Video, Download } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface MedicalRecord {
    id: string;
    fileUrl: string;
    fileType: string;
    description: string;
    createdAt: string;
}

interface ConsultationRecording {
    id: string;
    filePath: string;
    fileName: string;
    fileSize: number;
    duration: number | null;
    createdAt: string;
    doctor: {
        firstName: string;
        lastName: string;
        specialty: string;
    };
    appointment: {
        date: string;
    };
}

import { useToast } from '@/components/ui/Toast';
import ClinicalSummary from '@/components/dashboard/ClinicalSummary';

export default function PatientRecordsPage() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const patientId = searchParams.get('patientId');
    const patientName = searchParams.get('patientName');
    const toast = useToast();

    const [records, setRecords] = useState<MedicalRecord[]>([]);
    const [recordings, setRecordings] = useState<ConsultationRecording[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (patientId) {
            fetchData();
        }
    }, [patientId]);

    const fetchData = async () => {
        try {
            // Fetch medical records
            const recordsRes = await fetch(`/api/medical-records?patientId=${patientId}`);
            if (recordsRes.ok) {
                const recordsData = await recordsRes.json();
                setRecords(recordsData.records || []);
            }

            // Fetch consultation recordings
            const recordingsRes = await fetch(`/api/consultation/recordings?patientId=${patientId}`);
            if (recordingsRes.ok) {
                const recordingsData = await recordingsRes.json();
                setRecordings(recordingsData.recordings || []);
            }
        } catch (error) {
            console.error('Fetch error:', error);
            toast.error('Failed to load records');
        } finally {
            setLoading(false);
        }
    };

    const handleView = (record: MedicalRecord) => {
        const base64Data = record.fileUrl.split(',')[1];
        const mimeType = record.fileType;

        const byteCharacters = atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: mimeType });

        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');

        setTimeout(() => URL.revokeObjectURL(url), 100);
    };

    const formatFileSize = (bytes: number) => {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    const formatDuration = (seconds: number | null) => {
        if (!seconds) return 'Unknown';
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <button
                    onClick={() => router.back()}
                    className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
                >
                    <ArrowLeft size={20} />
                    Back
                </button>
                <h1 className="text-2xl font-bold text-gray-800">
                    Medical Records - {patientName || 'Patient'}
                </h1>
            </div>

            {loading ? (
                <div className="rounded-xl bg-white p-6 shadow-sm">
                    <p className="text-gray-500">Loading records...</p>
                </div>
            ) : (
                <>
                    {/* Clinical Summary Section */}
                    <div className="mb-6">
                        <h2 className="text-xl font-bold text-gray-800 mb-4">Clinical Summary</h2>
                        {patientId && <ClinicalSummary patientId={patientId} patientName={patientName || 'Patient'} isDoctor={true} />}
                    </div>

                    {/* Consultation Recordings Section */}
                    <div className="rounded-xl bg-white p-6 shadow-sm">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <Video size={20} className="text-purple-600" />
                            Consultation Recordings
                        </h2>
                        {recordings.length === 0 ? (
                            <p className="text-gray-500">No consultation recordings found.</p>
                        ) : (
                            <div className="space-y-4">
                                {recordings.map((recording) => (
                                    <div
                                        key={recording.id}
                                        className="rounded-lg border border-gray-200 p-4 space-y-3"
                                    >
                                        <div className="flex items-start justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-purple-100">
                                                    <Video className="text-purple-600" size={24} />
                                                </div>
                                                <div>
                                                    <p className="font-medium text-gray-900">
                                                        Consultation with Dr. {recording.doctor.firstName} {recording.doctor.lastName}
                                                    </p>
                                                    <p className="text-sm text-gray-600">
                                                        {recording.doctor.specialty}
                                                    </p>
                                                    <p className="text-sm text-gray-500">
                                                        {new Date(recording.appointment.date).toLocaleDateString()} • {formatDuration(recording.duration)} • {formatFileSize(recording.fileSize)}
                                                    </p>
                                                </div>
                                            </div>
                                            <a
                                                href={recording.filePath}
                                                download={recording.fileName}
                                                className="flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700"
                                            >
                                                <Download size={16} />
                                                Download
                                            </a>
                                        </div>

                                        {/* Video Player */}
                                        <video
                                            controls
                                            className="w-full rounded-lg bg-black"
                                            style={{ maxHeight: '400px' }}
                                        >
                                            <source src={recording.filePath} type="video/webm" />
                                            Your browser does not support the video tag.
                                        </video>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Medical Records Section */}
                    <div className="rounded-xl bg-white p-6 shadow-sm">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <FileText size={20} className="text-blue-600" />
                            Uploaded Documents
                        </h2>
                        {records.length === 0 ? (
                            <p className="text-gray-500">No uploaded documents found.</p>
                        ) : (
                            <div className="space-y-3">
                                {records.map((record) => (
                                    <div
                                        key={record.id}
                                        className="flex items-center justify-between rounded-lg border border-gray-200 p-4"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100">
                                                <FileText className="text-blue-600" size={20} />
                                            </div>
                                            <div>
                                                <p className="font-medium text-gray-900">{record.description}</p>
                                                <p className="text-sm text-gray-500">
                                                    Uploaded: {new Date(record.createdAt).toLocaleDateString()}
                                                </p>
                                                <p className="text-xs text-gray-400">Type: {record.fileType}</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => handleView(record)}
                                            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                                        >
                                            <Eye size={16} />
                                            View
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
