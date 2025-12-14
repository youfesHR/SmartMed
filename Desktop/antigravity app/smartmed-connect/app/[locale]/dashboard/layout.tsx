import { getSession } from '@/lib/auth/session';

import { redirect } from 'next/navigation';
import Sidebar from '@/components/dashboard/Sidebar';
import BackgroundVideo from '@/components/BackgroundVideo';
import Header from '@/components/dashboard/Header';
import ChatWidget from '@/components/ChatWidget';
import MaintenanceChecker from '@/components/MaintenanceChecker';
import { db } from '@/lib/db';

export default async function DashboardLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    const session = await getSession();

    if (!session) {
        redirect(`/${locale}/login`);
    }

    // Check if doctor is approved
    if (session.role === 'DOCTOR') {
        const doctorProfile = await db.doctorProfile.findUnique({
            where: { userId: session.userId },
            select: { isApproved: true, isProfileComplete: true },
        });

        if (doctorProfile && !doctorProfile.isApproved) {
            redirect(`/${locale}/pending-approval`);
        }

        // TODO: Create profile-setup page
        // if (doctorProfile && !doctorProfile.isProfileComplete) {
        //     redirect(`/${locale}/profile-setup`);
        // }
    }

    // Check if patient profile is complete
    if (session.role === 'PATIENT') {
        const patientProfile = await db.patientProfile.findUnique({
            where: { userId: session.userId },
            select: { isProfileComplete: true },
        });

        // TODO: Create profile-setup page
        // if (patientProfile && !patientProfile.isProfileComplete) {
        //     redirect(`/${locale}/profile-setup`);
        // }
    }

    return (
        <div className="min-h-screen bg-transparent relative">
            <BackgroundVideo />
            <MaintenanceChecker />
            <Sidebar role={session.role as 'PATIENT' | 'DOCTOR' | 'ADMIN'} />

            <div className="ml-64 flex min-h-screen flex-col">
                <Header userEmail={session.email} userRole={session.role} />
                <main className="flex-1 p-8">
                    {children}
                </main>
            </div>

            <ChatWidget />
        </div>
    );
}
