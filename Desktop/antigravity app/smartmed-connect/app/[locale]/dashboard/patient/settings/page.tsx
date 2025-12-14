'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import ProfileSettings from '@/components/dashboard/ProfileSettings';
import { Loader2 } from 'lucide-react';

export default function PatientSettingsPage() {
    const t = useTranslations('Profile');
    const [loading, setLoading] = useState(true);
    const [userData, setUserData] = useState<any>(null);

    useEffect(() => {
        fetchUserProfile();
    }, []);

    const fetchUserProfile = async () => {
        try {
            const res = await fetch('/api/user/profile');
            if (res.ok) {
                const data = await res.json();
                setUserData({
                    firstName: data.profile.firstName,
                    lastName: data.profile.lastName,
                    email: data.email,
                    phone: data.profile.phone,
                    profilePicture: data.profilePicture,
                });
            }
        } catch (error) {
            console.error('Fetch profile error:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex h-96 items-center justify-center">
                <Loader2 className="animate-spin text-blue-600" size={40} />
            </div>
        );
    }

    return (
        <div className="p-6 max-w-4xl mx-auto">
            <h1 className="text-2xl font-bold text-gray-900 mb-8">{t('accountSettings')}</h1>

            {userData && (
                <ProfileSettings
                    initialData={userData}
                    userRole="PATIENT"
                />
            )}
        </div>
    );
}
