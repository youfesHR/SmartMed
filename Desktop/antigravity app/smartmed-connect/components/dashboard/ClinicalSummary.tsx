'use client';

import { useState, useEffect } from 'react';
import {
    Activity, AlertCircle, Syringe, FileText,
    Thermometer, Clipboard, Users, Plus, X, Download, ShieldCheck
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { exportToPDF, exportToFHIR } from '@/utils/exportClinicalData';

interface ClinicalSummaryProps {
    patientId?: string;
    patientName?: string;
    isDoctor: boolean;
}

export default function ClinicalSummary({ patientId, patientName = 'Patient', isDoctor }: ClinicalSummaryProps) {
    const [activeTab, setActiveTab] = useState('conditions');
    const [data, setData] = useState<any>({
        conditions: [],
        allergies: [],
        immunizations: [],
        vitalSigns: [],
        labResults: [],
        procedures: [],
        familyHistory: []
    });
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const toast = useToast();

    useEffect(() => {
        fetchData();
    }, [patientId]);

    const fetchData = async () => {
        try {
            const url = patientId
                ? `/api/patient/clinical-data?patientId=${patientId}`
                : '/api/patient/clinical-data';

            const res = await fetch(url);
            if (res.ok) {
                const result = await res.json();
                setData(result);
            }
        } catch (error) {
            console.error('Error fetching clinical data:', error);
        } finally {
            setLoading(false);
        }
    };

    const tabs = [
        { id: 'conditions', label: 'Problems', icon: Activity, color: 'text-red-600', bg: 'bg-red-100' },
        { id: 'allergies', label: 'Allergies', icon: AlertCircle, color: 'text-orange-600', bg: 'bg-orange-100' },
        { id: 'vitalSigns', label: 'Vitals', icon: Thermometer, color: 'text-blue-600', bg: 'bg-blue-100' },
        { id: 'immunizations', label: 'Immunizations', icon: Syringe, color: 'text-green-600', bg: 'bg-green-100' },
        { id: 'labResults', label: 'Lab Results', icon: FileText, color: 'text-purple-600', bg: 'bg-purple-100' },
        { id: 'procedures', label: 'Procedures', icon: Clipboard, color: 'text-indigo-600', bg: 'bg-indigo-100' },
        { id: 'familyHistory', label: 'Family History', icon: Users, color: 'text-teal-600', bg: 'bg-teal-100' },
    ];

    const handleExportPDF = () => {
        exportToPDF(data, patientName);
        toast.success('PDF Report downloaded');
    };

    const handleExportFHIR = () => {
        exportToFHIR(data, patientId || 'patient-id');
        toast.success('FHIR Bundle downloaded');
    };

    return (
        <div className="space-y-6">
            {/* Header Actions */}
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800">Clinical Summary</h2>
                <div className="flex gap-2">
                    <button
                        onClick={handleExportPDF}
                        className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
                        title="Download Clinical Summary PDF"
                    >
                        <Download size={16} />
                        Export PDF
                    </button>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex flex-wrap gap-2">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === tab.id
                            ? 'bg-gray-900 text-white'
                            : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                            }`}
                    >
                        <tab.icon size={16} className={activeTab === tab.id ? 'text-white' : tab.color} />
                        {tab.label}
                        <span className="ml-1 px-2 py-0.5 rounded-full bg-gray-200/20 text-xs">
                            {data[tab.id]?.length || 0}
                        </span>
                    </button>
                ))}
            </div>

            {/* Content Area */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 min-h-[400px]">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        {tabs.find(t => t.id === activeTab)?.label}
                    </h3>
                    {isDoctor && (
                        <button
                            onClick={() => setShowAddModal(true)}
                            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
                        >
                            <Plus size={16} />
                            Add New
                        </button>
                    )}
                </div>

                {loading ? (
                    <div className="flex justify-center py-12">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    </div>
                ) : data[activeTab]?.length === 0 ? (
                    <div className="text-center py-12 text-gray-500 bg-gray-50 rounded-lg border border-dashed border-gray-200">
                        <p>No records found.</p>
                        {isDoctor && <p className="text-sm mt-1">Click "Add New" to create a record.</p>}
                    </div>
                ) : (
                    <div className="space-y-4">
                        {data[activeTab]?.map((item: any) => (
                            <ClinicalItem key={item.id} type={activeTab} data={item} />
                        ))}
                    </div>
                )}
            </div>

            {/* Add Modal */}
            {showAddModal && (
                <AddClinicalDataModal
                    type={activeTab}
                    patientId={patientId}
                    onClose={() => setShowAddModal(false)}
                    onSuccess={() => {
                        fetchData();
                        setShowAddModal(false);
                        toast.success('Record added successfully');
                    }}
                />
            )}
        </div>
    );
}

function ClinicalItem({ type, data }: { type: string; data: any }) {
    const formatDate = (date: string) => new Date(date).toLocaleDateString();

    switch (type) {
        case 'conditions':
            return (
                <div className="flex justify-between items-start p-4 rounded-lg border border-gray-100 hover:border-gray-300 transition-colors bg-gray-50/50">
                    <div>
                        <h4 className="font-bold text-gray-900">{data.name}</h4>
                        <p className="text-sm text-gray-600">Status: <span className="capitalize">{data.status}</span></p>
                        {data.onsetDate && <p className="text-xs text-gray-500">Onset: {formatDate(data.onsetDate)}</p>}
                    </div>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${data.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                        }`}>
                        {data.status}
                    </span>
                </div>
            );
        case 'allergies':
            return (
                <div className="flex justify-between items-start p-4 rounded-lg border border-red-100 bg-red-50/30">
                    <div>
                        <h4 className="font-bold text-gray-900">{data.substance}</h4>
                        <p className="text-sm text-gray-600">Reaction: {data.reaction || 'None specified'}</p>
                    </div>
                    <span className="px-2 py-1 rounded text-xs font-medium bg-red-100 text-red-700 capitalize">
                        {data.criticality || 'Unknown'} Criticality
                    </span>
                </div>
            );
        case 'vitalSigns':
            return (
                <div className="flex justify-between items-center p-4 rounded-lg border border-blue-100 bg-blue-50/30">
                    <div>
                        <h4 className="font-bold text-gray-900">{data.type}</h4>
                        <p className="text-2xl font-bold text-blue-600">{data.value} <span className="text-sm font-normal text-gray-500">{data.unit}</span></p>
                    </div>
                    <div className="text-right">
                        <p className="text-sm text-gray-500">{formatDate(data.measuredAt)}</p>
                        <p className="text-xs text-gray-400">{new Date(data.measuredAt).toLocaleTimeString()}</p>
                    </div>
                </div>
            );
        case 'immunizations':
            return (
                <div className="flex justify-between items-center p-4 rounded-lg border border-green-100 bg-green-50/30">
                    <div>
                        <h4 className="font-bold text-gray-900">{data.vaccineName}</h4>
                        <p className="text-sm text-gray-600">Site: {data.site || 'Not specified'}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-sm text-gray-500">{formatDate(data.occurrenceDate)}</p>
                        <span className="px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-700 capitalize">
                            {data.status || 'Completed'}
                        </span>
                    </div>
                </div>
            );
        case 'labResults':
            return (
                <div className="flex justify-between items-center p-4 rounded-lg border border-purple-100 bg-purple-50/30">
                    <div>
                        <h4 className="font-bold text-gray-900">{data.testName}</h4>
                        <p className="text-lg font-semibold text-purple-700">{data.value} <span className="text-sm font-normal text-gray-500">{data.unit}</span></p>
                    </div>
                    <div className="text-right">
                        <p className="text-sm text-gray-500">{formatDate(data.collectedAt)}</p>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${data.flag === 'high' ? 'bg-red-100 text-red-700' :
                            data.flag === 'low' ? 'bg-yellow-100 text-yellow-700' :
                                'bg-gray-100 text-gray-600'
                            }`}>
                            {data.flag || 'Normal'}
                        </span>
                    </div>
                </div>
            );
        case 'procedures':
            return (
                <div className="flex justify-between items-center p-4 rounded-lg border border-indigo-100 bg-indigo-50/30">
                    <div>
                        <h4 className="font-bold text-gray-900">{data.name}</h4>
                        <p className="text-sm text-gray-600">Outcome: {data.outcome || 'Not specified'}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-sm text-gray-500">{formatDate(data.performedAt)}</p>
                        <span className="px-2 py-1 rounded text-xs font-medium bg-indigo-100 text-indigo-700 capitalize">
                            {data.status}
                        </span>
                    </div>
                </div>
            );
        case 'familyHistory':
            return (
                <div className="flex justify-between items-center p-4 rounded-lg border border-teal-100 bg-teal-50/30">
                    <div>
                        <h4 className="font-bold text-gray-900">{data.condition}</h4>
                        <p className="text-sm text-gray-600">Relationship: {data.relationship}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-xs text-gray-400">Recorded: {formatDate(data.recordedDate)}</p>
                    </div>
                </div>
            );
        default:
            return (
                <div className="p-4 rounded-lg border border-gray-200">
                    <pre className="text-xs overflow-auto">{JSON.stringify(data, null, 2)}</pre>
                </div>
            );
    }
}

function AddClinicalDataModal({ type, patientId, onClose, onSuccess }: any) {
    const [formData, setFormData] = useState<any>({});
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        // Add required date fields based on type
        const data = { ...formData };
        if (type === 'vitalSigns' && !data.measuredAt) data.measuredAt = new Date().toISOString();
        if (type === 'immunizations' && !data.occurrenceDate) data.occurrenceDate = new Date().toISOString();
        if (type === 'labResults' && !data.collectedAt) data.collectedAt = new Date().toISOString();
        if (type === 'procedures' && !data.performedAt) data.performedAt = new Date().toISOString();

        // Map plural tab IDs to singular API types
        const typeMapping: Record<string, string> = {
            conditions: 'condition',
            allergies: 'allergy',
            immunizations: 'immunization',
            vitalSigns: 'vitalSign',
            labResults: 'labResult',
            procedures: 'procedure',
            familyHistory: 'familyHistory'
        };

        const apiType = typeMapping[type] || type.slice(0, -1);

        try {
            const res = await fetch('/api/patient/clinical-data', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type: apiType, patientId, data })
            });

            if (res.ok) {
                onSuccess();
            } else {
                const errorData = await res.json();
                alert(`Failed to save: ${errorData.error || 'Unknown error'}`);
            }
        } catch (error) {
            console.error(error);
            alert('Network error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold capitalize">Add {type.slice(0, -1)}</h3>
                    <button onClick={onClose}><X size={20} /></button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Dynamic Form Fields based on Type */}
                    {type === 'conditions' && (
                        <>
                            <input
                                placeholder="Condition Name (e.g. Diabetes)"
                                className="w-full p-2 border rounded"
                                onChange={e => setFormData({ ...formData, name: e.target.value })}
                                required
                            />
                            <select
                                className="w-full p-2 border rounded"
                                onChange={e => setFormData({ ...formData, status: e.target.value })}
                                required
                            >
                                <option value="">Select Status</option>
                                <option value="active">Active</option>
                                <option value="resolved">Resolved</option>
                                <option value="remission">Remission</option>
                            </select>
                            <label className="block text-sm text-gray-600">Onset Date</label>
                            <input
                                type="date"
                                className="w-full p-2 border rounded"
                                onChange={e => setFormData({ ...formData, onsetDate: new Date(e.target.value).toISOString() })}
                            />
                        </>
                    )}

                    {type === 'allergies' && (
                        <>
                            <input
                                placeholder="Substance (e.g. Peanuts)"
                                className="w-full p-2 border rounded"
                                onChange={e => setFormData({ ...formData, substance: e.target.value })}
                                required
                            />
                            <input
                                placeholder="Reaction (e.g. Hives)"
                                className="w-full p-2 border rounded"
                                onChange={e => setFormData({ ...formData, reaction: e.target.value })}
                            />
                            <select
                                className="w-full p-2 border rounded"
                                onChange={e => setFormData({ ...formData, criticality: e.target.value })}
                            >
                                <option value="low">Low Criticality</option>
                                <option value="high">High Criticality</option>
                            </select>
                        </>
                    )}

                    {type === 'vitalSigns' && (
                        <>
                            <select
                                className="w-full p-2 border rounded"
                                onChange={e => setFormData({ ...formData, type: e.target.value })}
                                required
                            >
                                <option value="">Select Type</option>
                                <option value="Blood Pressure">Blood Pressure</option>
                                <option value="Heart Rate">Heart Rate</option>
                                <option value="Body Weight">Body Weight</option>
                                <option value="Temperature">Temperature</option>
                                <option value="SpO2">SpO2</option>
                            </select>
                            <div className="flex gap-2">
                                <input
                                    placeholder="Value"
                                    className="flex-1 p-2 border rounded"
                                    onChange={e => setFormData({ ...formData, value: e.target.value })}
                                    required
                                />
                                <input
                                    placeholder="Unit"
                                    className="w-24 p-2 border rounded"
                                    onChange={e => setFormData({ ...formData, unit: e.target.value })}
                                    required
                                />
                            </div>
                        </>
                    )}

                    {type === 'immunizations' && (
                        <>
                            <input
                                placeholder="Vaccine Name (e.g. Influenza)"
                                className="w-full p-2 border rounded"
                                onChange={e => setFormData({ ...formData, vaccineName: e.target.value })}
                                required
                            />
                            <input
                                placeholder="Site (e.g. Left Arm)"
                                className="w-full p-2 border rounded"
                                onChange={e => setFormData({ ...formData, site: e.target.value })}
                            />
                            <input
                                placeholder="Dose Quantity (e.g. 0.5 ml)"
                                className="w-full p-2 border rounded"
                                onChange={e => setFormData({ ...formData, doseQuantity: e.target.value })}
                            />
                            <label className="block text-sm text-gray-600">Date Administered</label>
                            <input
                                type="date"
                                className="w-full p-2 border rounded"
                                onChange={e => setFormData({ ...formData, occurrenceDate: new Date(e.target.value).toISOString() })}
                                required
                            />
                            <select
                                className="w-full p-2 border rounded"
                                onChange={e => setFormData({ ...formData, status: e.target.value })}
                                defaultValue="completed"
                            >
                                <option value="completed">Completed</option>
                                <option value="not-done">Not Done</option>
                            </select>
                        </>
                    )}

                    {type === 'labResults' && (
                        <>
                            <input
                                placeholder="Test Name (e.g. Hemoglobin A1c)"
                                className="w-full p-2 border rounded"
                                onChange={e => setFormData({ ...formData, testName: e.target.value })}
                                required
                            />
                            <div className="flex gap-2">
                                <input
                                    placeholder="Value"
                                    className="flex-1 p-2 border rounded"
                                    onChange={e => setFormData({ ...formData, value: e.target.value })}
                                    required
                                />
                                <input
                                    placeholder="Unit"
                                    className="w-24 p-2 border rounded"
                                    onChange={e => setFormData({ ...formData, unit: e.target.value })}
                                />
                            </div>
                            <select
                                className="w-full p-2 border rounded"
                                onChange={e => setFormData({ ...formData, flag: e.target.value })}
                            >
                                <option value="normal">Normal</option>
                                <option value="high">High</option>
                                <option value="low">Low</option>
                            </select>
                            <label className="block text-sm text-gray-600">Collection Date</label>
                            <input
                                type="date"
                                className="w-full p-2 border rounded"
                                onChange={e => setFormData({ ...formData, collectedAt: new Date(e.target.value).toISOString() })}
                            />
                        </>
                    )}

                    {type === 'procedures' && (
                        <>
                            <input
                                placeholder="Procedure Name (e.g. Appendectomy)"
                                className="w-full p-2 border rounded"
                                onChange={e => setFormData({ ...formData, name: e.target.value })}
                                required
                            />
                            <select
                                className="w-full p-2 border rounded"
                                onChange={e => setFormData({ ...formData, status: e.target.value })}
                                required
                            >
                                <option value="">Select Status</option>
                                <option value="completed">Completed</option>
                                <option value="in-progress">In Progress</option>
                                <option value="not-done">Not Done</option>
                            </select>
                            <label className="block text-sm text-gray-600">Date Performed</label>
                            <input
                                type="date"
                                className="w-full p-2 border rounded"
                                onChange={e => setFormData({ ...formData, performedAt: new Date(e.target.value).toISOString() })}
                            />
                            <input
                                placeholder="Outcome (optional)"
                                className="w-full p-2 border rounded"
                                onChange={e => setFormData({ ...formData, outcome: e.target.value })}
                            />
                        </>
                    )}

                    {type === 'familyHistory' && (
                        <>
                            <input
                                placeholder="Condition (e.g. Heart Disease)"
                                className="w-full p-2 border rounded"
                                onChange={e => setFormData({ ...formData, condition: e.target.value })}
                                required
                            />
                            <input
                                placeholder="Relationship (e.g. Father)"
                                className="w-full p-2 border rounded"
                                onChange={e => setFormData({ ...formData, relationship: e.target.value })}
                                required
                            />
                            <textarea
                                placeholder="Notes (optional)"
                                className="w-full p-2 border rounded"
                                onChange={e => setFormData({ ...formData, note: e.target.value })}
                            />
                        </>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-blue-600 text-white py-2 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
                    >
                        {loading ? 'Saving...' : 'Save Record'}
                    </button>
                </form>
            </div>
        </div>
    );
}
