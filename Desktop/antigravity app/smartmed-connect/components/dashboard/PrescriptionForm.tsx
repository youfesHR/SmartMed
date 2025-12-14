'use client';

import { useState, useEffect } from 'react';
import { Plus, X, Save, AlertTriangle, Activity, Pill, Stethoscope } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

interface Patient {
    id: string;
    firstName: string;
    lastName: string;
}

interface Template {
    id: string;
    name: string;
    description?: string;
    diagnosis?: string;
    medications: TemplateMedication[];
}

interface TemplateMedication {
    medicationName: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions?: string;
}

interface Medication {
    medicationName: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions: string;
}

interface ClinicalSummary {
    allergies: { type: string; value: string; note?: string }[];
    conditions: { name: string; status: string }[];
    activeMedications: { medicationName: string; dosage: string }[];
    labResults: { testName: string; value: string; unit?: string; flag?: string }[];
}

interface PrescriptionFormProps {
    onClose: () => void;
    onSuccess: () => void;
}

export default function PrescriptionForm({ onClose, onSuccess }: PrescriptionFormProps) {
    const toast = useToast();
    const [loading, setLoading] = useState(false);
    const [patients, setPatients] = useState<Patient[]>([]);
    const [templates, setTemplates] = useState<Template[]>([]);

    const [selectedPatient, setSelectedPatient] = useState('');
    const [selectedTemplate, setSelectedTemplate] = useState('');
    const [diagnosis, setDiagnosis] = useState('');
    const [allergies, setAllergies] = useState('');
    const [labTests, setLabTests] = useState('');
    const [followUpDate, setFollowUpDate] = useState('');
    const [validityEnabled, setValidityEnabled] = useState(false);
    const [validUntil, setValidUntil] = useState('');
    const [saveAsTemplate, setSaveAsTemplate] = useState(false);
    const [templateName, setTemplateName] = useState('');

    const [clinicalSummary, setClinicalSummary] = useState<ClinicalSummary | null>(null);
    const [loadingSummary, setLoadingSummary] = useState(false);

    const [medications, setMedications] = useState<Medication[]>([
        { medicationName: '', dosage: '', frequency: '', duration: '', instructions: '' },
    ]);

    useEffect(() => {
        fetchPatients();
        fetchTemplates();
    }, []);

    useEffect(() => {
        if (selectedPatient) {
            fetchClinicalSummary(selectedPatient);
        } else {
            setClinicalSummary(null);
            setAllergies('');
        }
    }, [selectedPatient]);

    const fetchPatients = async () => {
        try {
            const res = await fetch('/api/patient/approved');
            if (res.ok) {
                const data = await res.json();
                setPatients(data.patients || []);
            }
        } catch (error) {
            console.error('Fetch patients error:', error);
        }
    };

    const fetchTemplates = async () => {
        try {
            const res = await fetch('/api/prescriptions/templates');
            if (res.ok) {
                const data = await res.json();
                setTemplates(data.templates || []);
            }
        } catch (error) {
            console.error('Fetch templates error:', error);
        }
    };

    const fetchClinicalSummary = async (patientId: string) => {
        setLoadingSummary(true);
        try {
            const res = await fetch(`/api/patient/${patientId}/clinical-summary`);
            if (res.ok) {
                const data = await res.json();
                setClinicalSummary(data);

                // Auto-fill allergies if available
                if (data.allergies && data.allergies.length > 0) {
                    const allergyString = data.allergies.map((a: any) => `${a.value} (${a.type})`).join(', ');
                    setAllergies(allergyString);
                } else {
                    setAllergies('None Known');
                }
            }
        } catch (error) {
            console.error('Fetch clinical summary error:', error);
        } finally {
            setLoadingSummary(false);
        }
    };

    const handleTemplateSelect = (templateId: string) => {
        setSelectedTemplate(templateId);
        if (!templateId) return;

        const template = templates.find(t => t.id === templateId);
        if (template) {
            setDiagnosis(template.diagnosis || '');
            setMedications(template.medications.map(m => ({
                medicationName: m.medicationName,
                dosage: m.dosage,
                frequency: m.frequency,
                duration: m.duration,
                instructions: m.instructions || '',
            })));
        }
    };

    const addMedication = () => {
        setMedications([...medications, { medicationName: '', dosage: '', frequency: '', duration: '', instructions: '' }]);
    };

    const removeMedication = (index: number) => {
        setMedications(medications.filter((_, i) => i !== index));
    };

    const updateMedication = (index: number, field: keyof Medication, value: string) => {
        const updated = [...medications];
        updated[index][field] = value;
        setMedications(updated);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!selectedPatient || !diagnosis || medications.length === 0) {
            toast.error('Please fill in all required fields');
            return;
        }

        // Validate medications
        const invalidMed = medications.find(m => !m.medicationName || !m.dosage || !m.frequency || !m.duration);
        if (invalidMed) {
            toast.error('Please complete all medication fields');
            return;
        }

        setLoading(true);
        try {
            const res = await fetch('/api/prescriptions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    patientId: selectedPatient,
                    diagnosis,
                    allergies: allergies || null,
                    labTests: labTests || null,
                    followUpDate: followUpDate || null,
                    validUntil: validityEnabled && validUntil ? validUntil : null,
                    medications,
                }),
            });

            const data = await res.json();

            if (res.ok) {
                toast.success('Prescription created successfully!');

                // Save as template if requested
                if (saveAsTemplate && templateName) {
                    await fetch('/api/prescriptions/templates', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            name: templateName,
                            diagnosis,
                            medications,
                        }),
                    });
                }

                onSuccess();
                onClose();
            } else {
                toast.error(data.error || 'Failed to create prescription');
            }
        } catch (error) {
            console.error('Create prescription error:', error);
            toast.error('Network error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black bg-opacity-50 p-4 overflow-y-auto">
            <div className="relative w-full max-w-6xl rounded-2xl bg-white p-6 shadow-xl my-8 flex flex-col md:flex-row gap-6">
                {/* Main Form */}
                <div className="flex-1">
                    <div className="mb-6 flex items-center justify-between">
                        <h2 className="text-2xl font-bold text-gray-900">Create Prescription</h2>
                        <button onClick={onClose} className="md:hidden text-gray-400 hover:text-gray-600">
                            <X size={24} />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Template Selection */}
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                Load from Template (Optional)
                            </label>
                            <select
                                value={selectedTemplate}
                                onChange={(e) => handleTemplateSelect(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 p-2 focus:border-blue-500 focus:outline-none"
                            >
                                <option value="">-- Select Template --</option>
                                {templates.map((template) => (
                                    <option key={template.id} value={template.id}>
                                        {template.name} {template.description && `- ${template.description}`}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Patient Selection */}
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                Patient <span className="text-red-500">*</span>
                            </label>
                            <select
                                required
                                value={selectedPatient}
                                onChange={(e) => setSelectedPatient(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 p-2 focus:border-blue-500 focus:outline-none"
                            >
                                <option value="">-- Select Patient --</option>
                                {patients.map((patient) => (
                                    <option key={patient.id} value={patient.id}>
                                        {patient.firstName} {patient.lastName}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Diagnosis */}
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                Diagnosis <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                required
                                value={diagnosis}
                                onChange={(e) => setDiagnosis(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 p-2 focus:border-blue-500 focus:outline-none"
                                placeholder="e.g., Upper Respiratory Tract Infection"
                            />
                        </div>

                        {/* Allergies */}
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">Allergies</label>
                            <input
                                type="text"
                                value={allergies}
                                onChange={(e) => setAllergies(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 p-2 focus:border-blue-500 focus:outline-none"
                                placeholder="e.g., Penicillin, Peanuts"
                            />
                        </div>

                        {/* Lab Tests */}
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">Recommended Lab Tests</label>
                            <input
                                type="text"
                                value={labTests}
                                onChange={(e) => setLabTests(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 p-2 focus:border-blue-500 focus:outline-none"
                                placeholder="e.g., Complete Blood Count, Chest X-Ray"
                            />
                        </div>

                        {/* Follow-up Date */}
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">Follow-up Date</label>
                            <input
                                type="date"
                                value={followUpDate}
                                onChange={(e) => setFollowUpDate(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 p-2 focus:border-blue-500 focus:outline-none"
                                min={new Date().toISOString().split('T')[0]}
                            />
                        </div>

                        {/* Validity Period */}
                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                                <input
                                    type="checkbox"
                                    checked={validityEnabled}
                                    onChange={(e) => setValidityEnabled(e.target.checked)}
                                    className="rounded"
                                />
                                Set Validity Period
                            </label>
                            {validityEnabled && (
                                <input
                                    type="date"
                                    value={validUntil}
                                    onChange={(e) => setValidUntil(e.target.value)}
                                    className="mt-2 w-full rounded-lg border border-gray-300 p-2 focus:border-blue-500 focus:outline-none"
                                    min={new Date().toISOString().split('T')[0]}
                                />
                            )}
                        </div>

                        {/* Medications */}
                        <div>
                            <div className="mb-3 flex items-center justify-between">
                                <label className="text-sm font-medium text-gray-700">
                                    Medications <span className="text-red-500">*</span>
                                </label>
                                <button
                                    type="button"
                                    onClick={addMedication}
                                    className="flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1 text-sm text-white hover:bg-blue-700"
                                >
                                    <Plus size={16} /> Add Medication
                                </button>
                            </div>

                            <div className="space-y-4">
                                {medications.map((med, index) => (
                                    <div key={index} className="rounded-lg border border-gray-200 p-4">
                                        <div className="mb-3 flex items-center justify-between">
                                            <span className="font-medium text-gray-700">Medication {index + 1}</span>
                                            {medications.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeMedication(index)}
                                                    className="text-red-500 hover:text-red-700"
                                                >
                                                    <X size={18} />
                                                </button>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="col-span-2">
                                                <input
                                                    type="text"
                                                    required
                                                    value={med.medicationName}
                                                    onChange={(e) => updateMedication(index, 'medicationName', e.target.value)}
                                                    className="w-full rounded-lg border border-gray-300 p-2 focus:border-blue-500 focus:outline-none"
                                                    placeholder="Medication Name"
                                                />
                                            </div>
                                            <input
                                                type="text"
                                                required
                                                value={med.dosage}
                                                onChange={(e) => updateMedication(index, 'dosage', e.target.value)}
                                                className="w-full rounded-lg border border-gray-300 p-2 focus:border-blue-500 focus:outline-none"
                                                placeholder="Dosage (e.g., 500mg)"
                                            />
                                            <input
                                                type="text"
                                                required
                                                value={med.frequency}
                                                onChange={(e) => updateMedication(index, 'frequency', e.target.value)}
                                                className="w-full rounded-lg border border-gray-300 p-2 focus:border-blue-500 focus:outline-none"
                                                placeholder="Frequency (e.g., Twice daily)"
                                            />
                                            <input
                                                type="text"
                                                required
                                                value={med.duration}
                                                onChange={(e) => updateMedication(index, 'duration', e.target.value)}
                                                className="w-full rounded-lg border border-gray-300 p-2 focus:border-blue-500 focus:outline-none"
                                                placeholder="Duration (e.g., 7 days)"
                                            />
                                            <input
                                                type="text"
                                                value={med.instructions}
                                                onChange={(e) => updateMedication(index, 'instructions', e.target.value)}
                                                className="w-full rounded-lg border border-gray-300 p-2 focus:border-blue-500 focus:outline-none"
                                                placeholder="Instructions (e.g., Take with food)"
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Save as Template */}
                        <div className="rounded-lg border border-gray-200 p-4">
                            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                                <input
                                    type="checkbox"
                                    checked={saveAsTemplate}
                                    onChange={(e) => setSaveAsTemplate(e.target.checked)}
                                    className="rounded"
                                />
                                Save as Template
                            </label>
                            {saveAsTemplate && (
                                <input
                                    type="text"
                                    value={templateName}
                                    onChange={(e) => setTemplateName(e.target.value)}
                                    className="mt-2 w-full rounded-lg border border-gray-300 p-2 focus:border-blue-500 focus:outline-none"
                                    placeholder="Template Name"
                                />
                            )}
                        </div>

                        {/* Submit Buttons */}
                        <div className="flex justify-end gap-3 pt-4">
                            <button
                                type="button"
                                onClick={onClose}
                                className="rounded-lg px-6 py-2 text-gray-600 hover:bg-gray-100"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={loading}
                                className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                                <Save size={18} />
                                {loading ? 'Creating...' : 'Create Prescription'}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Clinical Context Sidebar */}
                <div className="hidden w-80 shrink-0 border-l border-gray-200 pl-6 md:block">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-gray-900">Clinical Context</h3>
                        <button onClick={onClose} className="md:hidden text-gray-400 hover:text-gray-600">
                            <X size={24} />
                        </button>
                    </div>

                    {loadingSummary ? (
                        <div className="text-center text-sm text-gray-500 py-4">Loading patient data...</div>
                    ) : !selectedPatient ? (
                        <div className="text-center text-sm text-gray-500 py-4">Select a patient to view clinical data</div>
                    ) : clinicalSummary ? (
                        <div className="space-y-6">
                            {/* Allergies */}
                            <div>
                                <div className="flex items-center gap-2 mb-2 text-red-600">
                                    <AlertTriangle size={16} />
                                    <h4 className="font-medium text-sm">Allergies</h4>
                                </div>
                                {clinicalSummary.allergies.length > 0 ? (
                                    <ul className="space-y-1">
                                        {clinicalSummary.allergies.map((allergy, i) => (
                                            <li key={i} className="text-sm text-gray-700 bg-red-50 px-2 py-1 rounded">
                                                <span className="font-medium">{allergy.value}</span>
                                                <span className="text-gray-500 text-xs ml-1">({allergy.type})</span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-sm text-gray-500 italic">None known</p>
                                )}
                            </div>

                            {/* Active Conditions */}
                            <div>
                                <div className="flex items-center gap-2 mb-2 text-blue-600">
                                    <Activity size={16} />
                                    <h4 className="font-medium text-sm">Active Conditions</h4>
                                </div>
                                {clinicalSummary.conditions.length > 0 ? (
                                    <ul className="space-y-1">
                                        {clinicalSummary.conditions.map((condition, i) => (
                                            <li key={i} className="text-sm text-gray-700 bg-blue-50 px-2 py-1 rounded">
                                                {condition.name}
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-sm text-gray-500 italic">None recorded</p>
                                )}
                            </div>

                            {/* Active Medications */}
                            <div>
                                <div className="flex items-center gap-2 mb-2 text-green-600">
                                    <Pill size={16} />
                                    <h4 className="font-medium text-sm">Active Medications</h4>
                                </div>
                                {clinicalSummary.activeMedications.length > 0 ? (
                                    <ul className="space-y-1">
                                        {clinicalSummary.activeMedications.map((med, i) => (
                                            <li key={i} className="text-sm text-gray-700 bg-green-50 px-2 py-1 rounded">
                                                <span className="font-medium">{med.medicationName}</span>
                                                <span className="text-gray-500 text-xs ml-1">{med.dosage}</span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-sm text-gray-500 italic">None active</p>
                                )}
                            </div>

                            {/* Recent Lab Results */}
                            <div>
                                <div className="flex items-center gap-2 mb-2 text-purple-600">
                                    <Stethoscope size={16} />
                                    <h4 className="font-medium text-sm">Recent Labs</h4>
                                </div>
                                {clinicalSummary.labResults.length > 0 ? (
                                    <ul className="space-y-2">
                                        {clinicalSummary.labResults.map((lab, i) => (
                                            <li key={i} className="text-sm text-gray-700 border-b border-gray-100 pb-1 last:border-0">
                                                <div className="flex justify-between">
                                                    <span className="font-medium">{lab.testName}</span>
                                                    <span className={`font-bold ${lab.flag === 'high' || lab.flag === 'low' ? 'text-red-500' : 'text-gray-700'}`}>
                                                        {lab.value} {lab.unit}
                                                    </span>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-sm text-gray-500 italic">No recent results</p>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="text-center text-sm text-gray-500 py-4">Failed to load data</div>
                    )}
                </div>
            </div>
        </div>
    );
}
