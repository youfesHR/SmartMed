'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Save, Shield, Users, Activity, Settings, Lock } from 'lucide-react';

interface SystemSettings {
    id: string;
    platformName: string;
    supportEmail: string;
    maintenanceMode: boolean;
    allowPatientSignup: boolean;
    allowDoctorSignup: boolean;
    requireDoctorApproval: boolean;
    enableChatbot: boolean;
    enableTelemedicine: boolean;
    enablePayments: boolean;
    sessionTimeoutMinutes: number;
    maxLoginAttempts: number;
    enforce2FA: boolean;
    defaultLanguage: string;
    defaultTimezone: string;
}

export default function AdminSystemSettings() {
    const t = useTranslations('AdminSettings');
    const [settings, setSettings] = useState<SystemSettings | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [activeTab, setActiveTab] = useState('general');
    const [message, setMessage] = useState({ type: '', text: '' });

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        try {
            const res = await fetch('/api/admin/settings');
            if (res.ok) {
                const data = await res.json();
                setSettings(data.settings);
            }
        } catch (error) {
            console.error('Failed to fetch settings:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!settings) return;

        setSaving(true);
        setMessage({ type: '', text: '' });

        try {
            const res = await fetch('/api/admin/settings', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(settings),
            });

            if (res.ok) {
                setMessage({ type: 'success', text: t('successMessage') });
                const data = await res.json();
                setSettings(data.settings);
            } else {
                setMessage({ type: 'error', text: t('failedToUpdate') });
            }
        } catch (error) {
            setMessage({ type: 'error', text: t('errorOccurred') });
        } finally {
            setSaving(false);
        }
    };

    const handleChange = (field: keyof SystemSettings, value: string | number | boolean) => {
        if (!settings) return;
        setSettings({ ...settings, [field]: value });
    };

    if (loading) return <div className="p-8 text-center">{t('loadingSettings')}</div>;
    if (!settings) return <div className="p-8 text-center text-red-600">{t('failedToLoad')}</div>;

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                    <Settings className="text-blue-600" />
                    {t('title')}
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                    {t('subtitle')}
                </p>
            </div>

            <div className="flex flex-col md:flex-row min-h-[500px]">
                {/* Sidebar */}
                <div className="w-full md:w-64 bg-gray-50 border-r border-gray-200 p-4 space-y-2">
                    <TabButton
                        active={activeTab === 'general'}
                        onClick={() => setActiveTab('general')}
                        icon={Activity}
                        label={t('tabGeneral')}
                    />
                    <TabButton
                        active={activeTab === 'users'}
                        onClick={() => setActiveTab('users')}
                        icon={Users}
                        label={t('tabUserManagement')}
                    />
                    <TabButton
                        active={activeTab === 'features'}
                        onClick={() => setActiveTab('features')}
                        icon={Settings}
                        label={t('tabFeatures')}
                    />
                    <TabButton
                        active={activeTab === 'security'}
                        onClick={() => setActiveTab('security')}
                        icon={Shield}
                        label={t('tabSecurity')}
                    />
                </div>

                {/* Content */}
                <div className="flex-1 p-6">
                    {message.text && (
                        <div className={`mb-6 p-4 rounded-lg ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                            {message.text}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {activeTab === 'general' && (
                            <div className="space-y-6">
                                <h3 className="text-lg font-medium text-gray-900">{t('generalSettings')}</h3>
                                <div className="grid gap-6">
                                    <Input
                                        label={t('platformName')}
                                        value={settings.platformName}
                                        onChange={(v) => handleChange('platformName', v)}
                                    />
                                    <Input
                                        label={t('supportEmail')}
                                        value={settings.supportEmail}
                                        onChange={(v) => handleChange('supportEmail', v)}
                                    />
                                    <Toggle
                                        label={t('maintenanceMode')}
                                        description={t('maintenanceModeDesc')}
                                        checked={settings.maintenanceMode}
                                        onChange={(v) => handleChange('maintenanceMode', v)}
                                        danger
                                    />
                                </div>
                            </div>
                        )}

                        {activeTab === 'users' && (
                            <div className="space-y-6">
                                <h3 className="text-lg font-medium text-gray-900">{t('userRegistration')}</h3>
                                <div className="space-y-4">
                                    <Toggle
                                        label={t('allowPatientSignup')}
                                        description={t('allowPatientSignupDesc')}
                                        checked={settings.allowPatientSignup}
                                        onChange={(v) => handleChange('allowPatientSignup', v)}
                                    />
                                    <Toggle
                                        label={t('allowDoctorSignup')}
                                        description={t('allowDoctorSignupDesc')}
                                        checked={settings.allowDoctorSignup}
                                        onChange={(v) => handleChange('allowDoctorSignup', v)}
                                    />
                                    <Toggle
                                        label={t('requireDoctorApproval')}
                                        description={t('requireDoctorApprovalDesc')}
                                        checked={settings.requireDoctorApproval}
                                        onChange={(v) => handleChange('requireDoctorApproval', v)}
                                    />
                                </div>
                            </div>
                        )}

                        {activeTab === 'features' && (
                            <div className="space-y-6">
                                <h3 className="text-lg font-medium text-gray-900">{t('featureToggles')}</h3>
                                <div className="space-y-4">
                                    <Toggle
                                        label={t('enableChatbot')}
                                        description={t('enableChatbotDesc')}
                                        checked={settings.enableChatbot}
                                        onChange={(v) => handleChange('enableChatbot', v)}
                                    />
                                    <Toggle
                                        label={t('enableTelemedicine')}
                                        description={t('enableTelemedicineDesc')}
                                        checked={settings.enableTelemedicine}
                                        onChange={(v) => handleChange('enableTelemedicine', v)}
                                    />
                                    <Toggle
                                        label={t('enablePayments')}
                                        description={t('enablePaymentsDesc')}
                                        checked={settings.enablePayments}
                                        onChange={(v) => handleChange('enablePayments', v)}
                                    />
                                </div>
                            </div>
                        )}

                        {activeTab === 'security' && (
                            <div className="space-y-6">
                                <h3 className="text-lg font-medium text-gray-900">{t('securityPolicies')}</h3>
                                <div className="grid gap-6">
                                    <Input
                                        label={t('sessionTimeout')}
                                        type="number"
                                        value={settings.sessionTimeoutMinutes}
                                        onChange={(v) => handleChange('sessionTimeoutMinutes', parseInt(v))}
                                    />
                                    <Input
                                        label={t('maxLoginAttempts')}
                                        type="number"
                                        value={settings.maxLoginAttempts}
                                        onChange={(v) => handleChange('maxLoginAttempts', parseInt(v))}
                                    />
                                    <Toggle
                                        label={t('enforce2FA')}
                                        description={t('enforce2FADesc')}
                                        checked={settings.enforce2FA}
                                        onChange={(v) => handleChange('enforce2FA', v)}
                                    />
                                </div>
                            </div>
                        )}

                        <div className="pt-6 border-t border-gray-200 flex justify-end">
                            <button
                                type="submit"
                                disabled={saving}
                                className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium"
                            >
                                <Save size={18} />
                                {saving ? t('savingChanges') : t('saveConfiguration')}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

interface TabButtonProps {
    active: boolean;
    onClick: () => void;
    icon: React.ElementType;
    label: string;
}

function TabButton({ active, onClick, icon: Icon, label }: TabButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${active ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:bg-gray-100'
                }`}
        >
            <Icon size={18} />
            {label}
        </button>
    );
}

interface InputProps {
    label: string;
    value: string | number;
    onChange: (value: string) => void;
    type?: string;
}

function Input({ label, value, onChange, type = 'text' }: InputProps) {
    return (
        <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
            <input
                type={type}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
        </div>
    );
}

interface ToggleProps {
    label: string;
    description: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    danger?: boolean;
}

function Toggle({ label, description, checked, onChange, danger }: ToggleProps) {
    return (
        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
            <div>
                <p className={`font-medium ${danger ? 'text-red-700' : 'text-gray-900'}`}>{label}</p>
                <p className="text-sm text-gray-500">{description}</p>
            </div>
            <button
                type="button"
                onClick={() => onChange(!checked)}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${checked ? (danger ? 'bg-red-600' : 'bg-blue-600') : 'bg-gray-200'
                    }`}
            >
                <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${checked ? 'translate-x-5' : 'translate-x-0'
                        }`}
                />
            </button>
        </div>
    );
}
