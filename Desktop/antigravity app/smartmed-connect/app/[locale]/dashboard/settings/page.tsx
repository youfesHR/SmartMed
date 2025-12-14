'use client';

import { useState, useEffect } from 'react';
import { useRouter } from '@/i18n/routing';
import { useTranslations } from 'next-intl';
import AdminSystemSettings from '@/components/dashboard/settings/AdminSystemSettings';
import ProfileSettingsForm from '@/components/dashboard/settings/ProfileSettingsForm';

export default function SettingsPage() {
    const t = useTranslations('Dashboard');
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [profile, setProfile] = useState<any>(null);
    const [role, setRole] = useState<string>('');

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const res = await fetch('/api/user/profile');
            if (res.ok) {
                const data = await res.json();
                setProfile(data.profile);

                // Determine role based on profile structure or fetch from session if available
                // Here we infer it, but ideally the API should return the role
                if (data.profile.isSuperAdmin !== undefined) {
                    setRole('ADMIN');
                } else if (data.profile.specialty) {
                    setRole('DOCTOR');
                } else {
                    setRole('PATIENT');
                }
            } else {
                router.push('/login');
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="p-8 text-center">{t('loading')}</div>;
    if (!profile) return null;

    return (
        <div className="min-h-screen bg-gray-50 p-8">
            {role === 'ADMIN' ? (
                <AdminSystemSettings />
            ) : (
                <ProfileSettingsForm profile={profile} onSave={fetchProfile} />
            )}
        </div>
    );
}
