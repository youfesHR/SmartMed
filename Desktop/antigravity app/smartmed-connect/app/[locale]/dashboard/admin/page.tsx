import { getSession } from '@/lib/auth/session';
import db from '@/lib/db';
import { redirect } from 'next/navigation';
import { Users, Activity, AlertTriangle } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import RecentUsersTable from '@/components/dashboard/admin/RecentUsersTable';

interface AdminDashboardProps {
    params: Promise<{ locale: string }>;
}

export default async function AdminDashboard({ params }: AdminDashboardProps) {
    const { locale } = await params;
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
        redirect(`/${locale}/login`);
    }

    const t = await getTranslations('Admin');
    const tDash = await getTranslations('Dashboard');

    // Fetch users
    const users = await db.user.findMany({
        orderBy: { createdAt: 'desc' },
        take: 20,
        include: {
            patientProfile: true,
            doctorProfile: true,
        },
    });

    const totalUsers = await db.user.count();
    const totalDoctors = await db.user.count({ where: { role: 'DOCTOR' } });
    const totalPatients = await db.user.count({ where: { role: 'PATIENT' } });

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-gray-800">{tDash('overview')}</h1>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                <div className="rounded-xl bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500">{tDash('totalPatients')}</p>
                            <p className="mt-2 text-3xl font-bold text-gray-900">{totalUsers}</p>
                        </div>
                        <div className="rounded-lg bg-blue-100 p-3 text-blue-600">
                            <Users size={24} />
                        </div>
                    </div>
                </div>
                <div className="rounded-xl bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500">{t('doctors')}</p>
                            <p className="mt-2 text-3xl font-bold text-gray-900">{totalDoctors}</p>
                        </div>
                        <div className="rounded-lg bg-green-100 p-3 text-green-600">
                            <Activity size={24} />
                        </div>
                    </div>
                </div>
                <div className="rounded-xl bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500">{t('systemAlerts')}</p>
                            <p className="mt-2 text-3xl font-bold text-gray-900">0</p>
                        </div>
                        <div className="rounded-lg bg-red-100 p-3 text-red-600">
                            <AlertTriangle size={24} />
                        </div>
                    </div>
                </div>
            </div>

            <div className="rounded-xl bg-white shadow-sm">
                <div className="border-b border-gray-200 px-6 py-4">
                    <h2 className="text-lg font-semibold text-gray-800">{t('recentUsers')}</h2>
                </div>
                <RecentUsersTable users={users} />
            </div>
        </div>
    );
}
