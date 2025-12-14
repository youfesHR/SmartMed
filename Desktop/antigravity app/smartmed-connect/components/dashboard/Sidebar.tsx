'use client';

import { Link, usePathname } from '@/i18n/routing';
import { useTranslations } from 'next-intl';
import {
    Home, Calendar, Users, FileText, MessageSquare,
    Settings, LogOut, Shield, UserCheck
} from 'lucide-react';
import { clsx } from 'clsx';
import { Stethoscope } from 'lucide-react';

interface SidebarProps {
    role: 'PATIENT' | 'DOCTOR' | 'ADMIN';
}

export default function Sidebar({ role }: SidebarProps) {
    const t = useTranslations('Dashboard');
    const pathname = usePathname();

    const links = [
        {
            href: `/dashboard/${role.toLowerCase()}`,
            label: t('overview'),
            icon: Home,
            roles: ['PATIENT', 'DOCTOR', 'ADMIN'],
        },
        {
            href: `/dashboard/${role.toLowerCase()}/appointments`,
            label: t('appointments'),
            icon: Calendar,
            roles: ['PATIENT', 'DOCTOR'],
        },
        {
            href: `/dashboard/${role.toLowerCase()}/prescriptions`,
            label: t('prescriptions'),
            icon: FileText,
            roles: ['PATIENT', 'DOCTOR'],
        },
        {
            href: `/dashboard/doctor/patients`,
            label: t('patients'),
            icon: Users,
            roles: ['DOCTOR'],
        },
        {
            href: `/dashboard/patient/records`,
            label: t('records'),
            icon: FileText,
            roles: ['PATIENT'],
        },
        {
            href: `/dashboard/messages`,
            label: t('messages'),
            icon: MessageSquare,
            roles: ['PATIENT', 'DOCTOR'],
        },
        {
            href: `/dashboard/admin/monitoring`,
            label: t('monitoring'),
            icon: Shield,
            roles: ['ADMIN'],
        },
        {
            href: `/dashboard/admin/patients`,
            label: t('adminPatients'),
            icon: Users,
            roles: ['ADMIN'],
        },
        {
            href: `/dashboard/admin/connections`,
            label: t('connections'),
            icon: Shield,
            roles: ['ADMIN'],
        },
        {
            href: `/dashboard/admin/doctor-approvals`,
            label: t('doctorApprovals'),
            icon: UserCheck,
            roles: ['ADMIN'],
        },
        {
            href: `/dashboard/settings`,
            label: t('settings'),
            icon: Settings,
            roles: ['PATIENT', 'DOCTOR', 'ADMIN'],
        },
    ];

    const filteredLinks = links.filter(link => link.roles.includes(role));

    const handleLogout = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.href = '/login';
    };

    return (
        <aside className="fixed left-0 top-0 z-40 h-screen w-64 border-r border-white/20 bg-white/80 backdrop-blur-md shadow-xl transition-all">
            <div className="flex h-full flex-col px-3 py-4">
                <div className="mb-8 flex items-center pl-2.5">
                    <div className="mr-3 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-500/30">
                        <Stethoscope size={24} />
                    </div>
                    <span className="self-center whitespace-nowrap text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-700 to-blue-500">
                        SmartMed
                    </span>
                </div>

                <ul className="space-y-2 font-medium">
                    {filteredLinks.map((link) => {
                        const isActive = pathname === link.href;
                        const Icon = link.icon;

                        return (
                            <li key={link.href}>
                                <Link
                                    href={link.href}
                                    className={clsx(
                                        'group flex items-center rounded-xl p-3 transition-all duration-200 ease-in-out',
                                        isActive
                                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30 scale-[1.02]'
                                            : 'text-gray-600 hover:bg-white/60 hover:text-blue-600 hover:shadow-md hover:scale-[1.02]'
                                    )}
                                >
                                    <Icon
                                        size={22}
                                        className={clsx(
                                            'transition-colors duration-200',
                                            isActive ? 'text-white' : 'text-gray-400 group-hover:text-blue-600'
                                        )}
                                    />
                                    <span className="ml-3 font-semibold">{link.label}</span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>

                <div className="mt-auto border-t border-gray-200/50 pt-4">
                    <button
                        onClick={handleLogout}
                        className="group flex w-full items-center rounded-xl p-3 text-gray-600 transition-all duration-200 hover:bg-red-50 hover:text-red-600 hover:shadow-md hover:scale-[1.02]"
                    >
                        <LogOut
                            size={22}
                            className="text-gray-400 transition-colors duration-200 group-hover:text-red-600"
                        />
                        <span className="ml-3 font-semibold">{t('logout')}</span>
                    </button>
                </div>
            </div>
        </aside>
    );
}
