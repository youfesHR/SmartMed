'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Upload, FileText, Eye } from 'lucide-react';

interface MedicalRecord {
    id: string;
    fileUrl: string;
    fileType: string;
    description: string;
    createdAt: string;
    doctor?: {
        firstName: string;
        lastName: string;
        specialty: string;
    };
}

import { useToast } from '@/components/ui/Toast';
import ClinicalSummary from '@/components/dashboard/ClinicalSummary';

export default function MedicalRecordsPage() {
    const t = useTranslations('MedicalRecords');
    const [records, setRecords] = useState<MedicalRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [description, setDescription] = useState('');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const toast = useToast();

    useEffect(() => {
        fetchRecords();
    }, []);

    const fetchRecords = async () => {
        try {
            const res = await fetch('/api/medical-records');
            if (res.ok) {
                const data = await res.json();
                setRecords(data.records || []);
            }
        } catch (error) {
            console.error('Fetch records error:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setSelectedFile(e.target.files[0]);
        }
    };

    const handleUpload = async () => {
        if (!selectedFile) {
            toast.error(t('selectFile'));
            return;
        }

        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('file', selectedFile);
            formData.append('description', description || selectedFile.name);

            const res = await fetch('/api/medical-records', {
                method: 'POST',
                body: formData,
            });

            if (res.ok) {
                toast.success(t('uploadSuccess'));
                setSelectedFile(null);
                setDescription('');
                fetchRecords();
            } else {
                const data = await res.json();
                toast.error(data.error || t('uploadFailed'));
            }
        } catch (error) {
            console.error('Upload error:', error);
            toast.error(t('uploadFailed'));
        } finally {
            setUploading(false);
        }
    };

    const handleView = (record: MedicalRecord) => {
        // Create a blob from base64 and open it
        const base64Data = record.fileUrl.split(',')[1];
        const mimeType = record.fileType;

        // Convert base64 to blob
        const byteCharacters = atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: mimeType });

        // Create object URL and open it
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');

        // Clean up after a delay
        setTimeout(() => URL.revokeObjectURL(url), 100);
    };

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-gray-800">{t('title')}</h1>

            {/* Clinical Summary */}
            <div className="mb-6">
                <h2 className="text-xl font-bold text-gray-800 mb-4">{t('myHealthSummary')}</h2>
                <ClinicalSummary isDoctor={false} patientName="My Health Record" />
            </div>

            {/* Upload Section */}
            <div className="rounded-xl bg-white p-6 shadow-sm">
                <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-800">
                    <Upload size={20} />
                    {t('upload')}
                </h2>

                <div className="space-y-4">
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            {t('description')}
                        </label>
                        <input
                            type="text"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            placeholder={t('placeholder')}
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            {t('file')}
                        </label>
                        <input
                            type="file"
                            onChange={handleFileChange}
                            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                            className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                        {selectedFile && (
                            <p className="mt-2 text-sm text-gray-600">
                                {t('selected', { name: selectedFile.name, size: (selectedFile.size / 1024).toFixed(2) })}
                            </p>
                        )}
                    </div>

                    <button
                        onClick={handleUpload}
                        disabled={uploading || !selectedFile}
                        className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Upload size={18} />
                        {uploading ? t('uploading') : t('uploadButton')}
                    </button>
                </div>
            </div>

            {/* Records List */}
            <div className="rounded-xl bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-lg font-semibold text-gray-800">{t('myRecords')}</h2>

                {loading ? (
                    <p className="text-gray-500">{t('loading')}</p>
                ) : records.length === 0 ? (
                    <p className="text-gray-500">{t('noRecords')}</p>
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
                                            {new Date(record.createdAt).toLocaleDateString()}
                                            {record.doctor && ` • Dr. ${record.doctor.firstName} ${record.doctor.lastName}`}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleView(record)}
                                    className="flex items-center gap-2 rounded-lg border border-blue-600 px-4 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50"
                                >
                                    <Eye size={16} />
                                    {t('view')}
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
