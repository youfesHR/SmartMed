'use client';

import { useState, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { Camera, Save, Lock, User, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

export default function ProfileSettingsForm({ profile, onSave }: { profile: any; onSave: () => void }) {
    const t = useTranslations('Profile');
    const toast = useToast();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [changingPassword, setChangingPassword] = useState(false);

    // Password Change State
    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
    });

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            toast.error('Please upload an image file');
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            toast.error('Image size should be less than 5MB');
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
                toast.success('Profile picture updated!');
                onSave(); // Refresh profile to show new picture
                window.location.reload(); // Force reload to update header immediately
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

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setSaving(true);

        const formData = new FormData(e.currentTarget);
        const data: any = {
            firstName: formData.get('firstName'),
            lastName: formData.get('lastName'),
            phone: formData.get('phone'),
            address: formData.get('address'),
        };

        if (profile.specialty) { // Is Doctor
            data.bio = formData.get('bio');
            data.consultationFee = parseFloat(formData.get('consultationFee') as string);
        } else { // Is Patient
            data.medicalHistory = formData.get('medicalHistory');
        }

        try {
            const res = await fetch('/api/user/profile', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });

            if (res.ok) {
                toast.success(t('saved'));
                onSave();
                window.location.reload(); // Force reload to update header and remove completion banner
            } else {
                toast.error(t('error'));
            }
        } catch (error) {
            toast.error(t('error'));
        } finally {
            setSaving(false);
        }
    };

    const handlePasswordChange = async (e: React.FormEvent) => {
        e.preventDefault();

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            toast.error('New passwords do not match');
            return;
        }

        if (passwordData.newPassword.length < 6) {
            toast.error('Password must be at least 6 characters');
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
                toast.success('Password changed successfully');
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

    const isDoctor = !!profile.specialty;

    return (
        <div className="mx-auto max-w-3xl space-y-8">
            {/* Profile Picture Section */}
            <div className="rounded-xl bg-white p-6 shadow-sm">
                <h2 className="mb-6 text-xl font-semibold text-gray-900">Profile Picture</h2>
                <div className="flex items-center gap-6">
                    <div className="relative">
                        {profile.profilePicture ? (
                            <img
                                src={profile.profilePicture}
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
                            className="absolute bottom-0 right-0 rounded-full bg-blue-600 p-2 text-white shadow-lg hover:bg-blue-700 transition-colors"
                            disabled={uploading}
                            type="button"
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
                        <p className="text-sm font-medium text-gray-900">Upload new picture</p>
                        <p className="text-sm text-gray-500">JPG, GIF or PNG. Max size of 5MB.</p>
                    </div>
                </div>
            </div>

            {/* Personal Details Section */}
            <div className="rounded-xl bg-white p-6 shadow-sm">
                <h2 className="mb-6 text-xl font-semibold text-gray-900">{t('title')}</h2>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-4">
                        <h2 className="text-lg font-semibold text-gray-700">{t('personalInfo')}</h2>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">{t('firstName')}</label>
                                <input
                                    type="text"
                                    name="firstName"
                                    defaultValue={profile.firstName}
                                    className="mt-1 w-full rounded-md border border-gray-300 p-2 focus:border-blue-500 focus:ring-blue-500"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">{t('lastName')}</label>
                                <input
                                    type="text"
                                    name="lastName"
                                    defaultValue={profile.lastName}
                                    className="mt-1 w-full rounded-md border border-gray-300 p-2 focus:border-blue-500 focus:ring-blue-500"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700">{t('phone')}</label>
                            <input
                                type="tel"
                                name="phone"
                                defaultValue={profile.phone || ''}
                                className="mt-1 w-full rounded-md border border-gray-300 p-2 focus:border-blue-500 focus:ring-blue-500"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700">{t('address')}</label>
                            <textarea
                                name="address"
                                defaultValue={profile.address || ''}
                                rows={2}
                                className="mt-1 w-full rounded-md border border-gray-300 p-2 focus:border-blue-500 focus:ring-blue-500"
                            />
                        </div>
                    </div>

                    {isDoctor ? (
                        <div className="space-y-4">
                            <h2 className="text-lg font-semibold text-gray-700">{t('professionalInfo')}</h2>

                            <div>
                                <label className="block text-sm font-medium text-gray-700">{t('bio')}</label>
                                <textarea
                                    name="bio"
                                    defaultValue={profile.bio || ''}
                                    rows={3}
                                    className="mt-1 w-full rounded-md border border-gray-300 p-2 focus:border-blue-500 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700">{t('consultationFee')} (TND)</label>
                                <input
                                    type="number"
                                    name="consultationFee"
                                    defaultValue={profile.consultationFee}
                                    step="0.01"
                                    className="mt-1 w-full rounded-md border border-gray-300 p-2 focus:border-blue-500 focus:ring-blue-500"
                                />
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <h2 className="text-lg font-semibold text-gray-700">Medical Information</h2>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">{t('medicalHistory')}</label>
                                <textarea
                                    name="medicalHistory"
                                    defaultValue={profile.medicalHistory || ''}
                                    rows={4}
                                    className="mt-1 w-full rounded-md border border-gray-300 p-2 focus:border-blue-500 focus:ring-blue-500"
                                    placeholder="Allergies, chronic conditions, past surgeries..."
                                />
                            </div>
                        </div>
                    )}

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={saving}
                            className="flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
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
                    <h2 className="text-xl font-semibold text-gray-900">Change Password</h2>
                </div>

                <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">Current Password</label>
                        <input
                            type="password"
                            required
                            value={passwordData.currentPassword}
                            onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                            className="w-full rounded-lg border border-gray-300 p-2.5 focus:border-blue-500 focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">New Password</label>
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
                        <label className="mb-2 block text-sm font-medium text-gray-700">Confirm New Password</label>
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
                            className="flex items-center gap-2 rounded-lg bg-gray-900 px-5 py-2.5 text-white hover:bg-gray-800 disabled:opacity-50"
                        >
                            {changingPassword ? <Loader2 size={18} className="animate-spin" /> : 'Update Password'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
