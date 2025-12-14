'use client';

import { useState, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { Camera, Save, Lock, User, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

interface ProfileSettingsProps {
    initialData: {
        firstName: string;
        lastName: string;
        email: string;
        phone: string;
        profilePicture?: string;
    };
    userRole: 'DOCTOR' | 'PATIENT';
}

export default function ProfileSettings({ initialData, userRole }: ProfileSettingsProps) {
    const t = useTranslations('Profile');
    const toast = useToast();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [formData, setFormData] = useState(initialData);
    const [profilePicture, setProfilePicture] = useState(initialData.profilePicture);
    const [uploading, setUploading] = useState(false);
    const [saving, setSaving] = useState(false);

    // Password Change State
    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
    });
    const [changingPassword, setChangingPassword] = useState(false);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validate file type and size
        if (!file.type.startsWith('image/')) {
            toast.error(t('uploadError'));
            return;
        }
        if (file.size > 5 * 1024 * 1024) { // 5MB
            toast.error(t('uploadHint'));
            return;
        }

        setUploading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await fetch('/api/upload/profile-picture', {
                method: 'POST',
                body: formData,
            });

            if (res.ok) {
                const data = await res.json();
                setProfilePicture(data.path);
                toast.success(t('uploadSuccess'));
                // Refresh page to update header
                window.location.reload();
            } else {
                toast.error('Failed to upload image');
            }
        } catch (error) {
            console.error('Upload error:', error);
            toast.error('Upload failed');
        } finally {
            setUploading(false);
        }
    };

    const handleProfileUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);

        try {
            // Reuse profile completion endpoint for updates as it handles the same fields
            const res = await fetch('/api/profile/complete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    firstName: formData.firstName,
                    lastName: formData.lastName,
                    phone: formData.phone,
                    // We don't update email here usually
                }),
            });

            if (res.ok) {
                toast.success(t('saved'));
            } else {
                toast.error(t('error'));
            }
        } catch (error) {
            console.error('Update error:', error);
            toast.error('Network error');
        } finally {
            setSaving(false);
        }
    };

    const handlePasswordChange = async (e: React.FormEvent) => {
        e.preventDefault();

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            toast.error(t('passwordMismatch'));
            return;
        }

        if (passwordData.newPassword.length < 6) {
            toast.error(t('passwordLength'));
            return;
        }

        setChangingPassword(true);
        try {
            const res = await fetch('/api/user/change-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    currentPassword: passwordData.currentPassword,
                    newPassword: passwordData.newPassword,
                }),
            });

            const data = await res.json();

            if (res.ok) {
                toast.success(t('passwordSuccess'));
                setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
            } else {
                toast.error(data.error || 'Failed to change password');
            }
        } catch (error) {
            console.error('Password change error:', error);
            toast.error('Network error');
        } finally {
            setChangingPassword(false);
        }
    };

    return (
        <div className="space-y-8">
            {/* Profile Picture Section */}
            <div className="rounded-xl bg-white p-6 shadow-sm">
                <h2 className="mb-6 text-xl font-semibold text-gray-900">{t('profilePicture')}</h2>
                <div className="flex items-center gap-6">
                    <div className="relative">
                        {profilePicture ? (
                            <img
                                src={profilePicture}
                                alt="Profile"
                                className="h-24 w-24 rounded-full object-cover border-4 border-gray-100"
                            />
                        ) : (
                            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                                <User size={40} />
                            </div>
                        )}
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            className="absolute bottom-0 right-0 rounded-full bg-blue-600 p-2 text-white shadow-lg hover:bg-blue-700 transition-colors btn-shadow"
                            disabled={uploading}
                        >
                            {uploading ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}
                        </button>
                        <input
                            type="file"
                            ref={fileInputRef}
                            className="hidden"
                            accept="image/*"
                            onChange={handleFileChange}
                        />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-gray-900">{t('uploadNew')}</p>
                        <p className="text-sm text-gray-500">{t('uploadHint')}</p>
                    </div>
                </div>
            </div>

            {/* Personal Details Section */}
            <div className="rounded-xl bg-white p-6 shadow-sm">
                <h2 className="mb-6 text-xl font-semibold text-gray-900">{t('personalInfo')}</h2>
                <form onSubmit={handleProfileUpdate} className="grid gap-6 md:grid-cols-2">
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">{t('firstName')}</label>
                        <input
                            type="text"
                            value={formData.firstName}
                            onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                            className="w-full rounded-lg border border-gray-300 p-2.5 focus:border-blue-500 focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">{t('lastName')}</label>
                        <input
                            type="text"
                            value={formData.lastName}
                            onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                            className="w-full rounded-lg border border-gray-300 p-2.5 focus:border-blue-500 focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">{t('address')}</label>
                        <input
                            type="email"
                            value={formData.email}
                            disabled
                            className="w-full rounded-lg border border-gray-300 bg-gray-50 p-2.5 text-gray-500"
                        />
                    </div>
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">{t('phone')}</label>
                        <input
                            type="tel"
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            className="w-full rounded-lg border border-gray-300 p-2.5 focus:border-blue-500 focus:outline-none"
                        />
                    </div>
                    <div className="md:col-span-2 flex justify-end">
                        <button
                            type="submit"
                            disabled={saving}
                            className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-white hover:bg-blue-700 disabled:opacity-50 btn-shadow"
                        >
                            {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                            {t('saveChanges')}
                        </button>
                    </div>
                </form>
            </div>

            {/* Password Change Section */}
            <div className="rounded-xl bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-6">
                    <Lock className="text-gray-400" size={24} />
                    <h2 className="text-xl font-semibold text-gray-900">{t('changePassword')}</h2>
                </div>

                <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">{t('currentPassword')}</label>
                        <input
                            type="password"
                            required
                            value={passwordData.currentPassword}
                            onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                            className="w-full rounded-lg border border-gray-300 p-2.5 focus:border-blue-500 focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">{t('newPassword')}</label>
                        <input
                            type="password"
                            required
                            minLength={6}
                            value={passwordData.newPassword}
                            onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                            className="w-full rounded-lg border border-gray-300 p-2.5 focus:border-blue-500 focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">{t('confirmPassword')}</label>
                        <input
                            type="password"
                            required
                            minLength={6}
                            value={passwordData.confirmPassword}
                            onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                            className="w-full rounded-lg border border-gray-300 p-2.5 focus:border-blue-500 focus:outline-none"
                        />
                    </div>
                    <div className="pt-2">
                        <button
                            type="submit"
                            disabled={changingPassword}
                            className="flex items-center gap-2 rounded-lg bg-gray-900 px-5 py-2.5 text-white hover:bg-gray-800 disabled:opacity-50 btn-shadow"
                        >
                            {changingPassword ? <Loader2 size={18} className="animate-spin" /> : t('updatePassword')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
