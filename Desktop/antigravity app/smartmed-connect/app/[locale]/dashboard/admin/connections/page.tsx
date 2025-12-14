'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Users, CheckCircle, XCircle, AlertTriangle, Trash2 } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

interface Connection {
    id: string;
    status: string;
    createdAt: string;
    updatedAt: string;
    doctor: {
        id: string;
        firstName: string;
        lastName: string;
        specialty: string;
        user: {
            email: string;
        };
    };
    patient: {
        id: string;
        firstName: string;
        lastName: string;
        user: {
            email: string;
        };
    };
}

export default function ConnectionsManagementPage() {
    const t = useTranslations('AdminConnections');
    const [connections, setConnections] = useState<Connection[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('ALL');
    const toast = useToast();

    useEffect(() => {
        fetchConnections();
    }, []);

    const fetchConnections = async () => {
        try {
            const res = await fetch('/api/admin/connections');
            if (res.ok) {
                const data = await res.json();
                setConnections(data.connections || []);
            }
        } catch (error) {
            console.error('Fetch connections error:', error);
            toast.error(t('failedToLoad'));
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (requestId: string) => {
        try {
            const res = await fetch('/api/admin/connections', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ requestId, status: 'APPROVED' }),
            });

            if (res.ok) {
                toast.success(t('connectionApproved'));
                fetchConnections();
            } else {
                toast.error(t('failedToApprove'));
            }
        } catch (error) {
            console.error('Approve error:', error);
            toast.error(t('networkError'));
        }
    };

    const handleReject = async (requestId: string) => {
        try {
            const res = await fetch('/api/admin/connections', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ requestId, status: 'REJECTED' }),
            });

            if (res.ok) {
                toast.success(t('connectionRejected'));
                fetchConnections();
            } else {
                toast.error(t('failedToReject'));
            }
        } catch (error) {
            console.error('Reject error:', error);
            toast.error(t('networkError'));
        }
    };

    const handleRevoke = async (requestId: string) => {
        // Removed confirm dialog to rule out browser blocking
        // if (!confirm('Are you sure you want to revoke this connection?')) return;

        try {
            const res = await fetch(`/api/admin/connections?id=${requestId}`, {
                method: 'DELETE',
            });

            if (res.ok) {
                toast.success(t('connectionRevoked'));
                fetchConnections();
            } else {
                const data = await res.json();
                console.error('Revoke failed:', data);
                toast.error(data.error || t('failedToRevoke'));
            }
        } catch (error) {
            console.error('Revoke error:', error);
            toast.error(t('networkError'));
        }
    };

    const filteredConnections = connections.filter((conn) => {
        if (filter === 'ALL') return true;
        return conn.status === filter;
    });

    const stats = {
        total: connections.length,
        pending: connections.filter((c) => c.status === 'PENDING').length,
        approved: connections.filter((c) => c.status === 'APPROVED').length,
        rejected: connections.filter((c) => c.status === 'REJECTED').length,
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-800">{t('title')}</h1>
                <p className="text-sm text-gray-500 mt-1">{t('subtitle')}</p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <StatCard title={t('totalConnections')} value={stats.total} color="blue" />
                <StatCard title={t('pending')} value={stats.pending} color="orange" />
                <StatCard title={t('approved')} value={stats.approved} color="green" />
                <StatCard title={t('rejected')} value={stats.rejected} color="red" />
            </div>

            {/* Filters */}
            <div className="flex gap-2">
                {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((status) => (
                    <button
                        key={status}
                        onClick={() => setFilter(status)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filter === status
                            ? 'bg-blue-600 text-white'
                            : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                            }`}
                    >
                        {status === 'ALL' ? t('all') : t(status.toLowerCase() as any)}
                    </button>
                ))}
            </div>

            {/* Connections Table */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                {loading ? (
                    <div className="flex justify-center py-12">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50 border-b border-gray-200">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('doctor')}</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('patient')}</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('status')}</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('requested')}</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('actions')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {filteredConnections.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                                            {t('noConnections')}
                                        </td>
                                    </tr>
                                ) : (
                                    filteredConnections.map((conn) => (
                                        <tr key={conn.id} className="hover:bg-gray-50">
                                            <td className="px-4 py-3">
                                                <div>
                                                    <p className="text-sm font-medium text-gray-900">
                                                        Dr. {conn.doctor.firstName} {conn.doctor.lastName}
                                                    </p>
                                                    <p className="text-xs text-gray-500">{conn.doctor.specialty}</p>
                                                    <p className="text-xs text-gray-400">{conn.doctor.user.email}</p>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div>
                                                    <p className="text-sm font-medium text-gray-900">
                                                        {conn.patient.firstName} {conn.patient.lastName}
                                                    </p>
                                                    <p className="text-xs text-gray-400">{conn.patient.user.email}</p>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <StatusBadge status={conn.status} />
                                            </td>
                                            <td className="px-4 py-3 text-sm text-gray-600">
                                                {new Date(conn.createdAt).toLocaleDateString()}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex gap-2">
                                                    {conn.status === 'PENDING' && (
                                                        <>
                                                            <button
                                                                onClick={() => handleApprove(conn.id)}
                                                                className="p-1 text-green-600 hover:bg-green-50 rounded"
                                                                title={t('approve')}
                                                            >
                                                                <CheckCircle size={18} />
                                                            </button>
                                                            <button
                                                                onClick={() => handleReject(conn.id)}
                                                                className="p-1 text-red-600 hover:bg-red-50 rounded"
                                                                title={t('reject')}
                                                            >
                                                                <XCircle size={18} />
                                                            </button>
                                                        </>
                                                    )}
                                                    {conn.status === 'APPROVED' && (
                                                        <button
                                                            onClick={() => handleRevoke(conn.id)}
                                                            className="p-1 text-red-600 hover:bg-red-50 rounded"
                                                            title={t('revoke')}
                                                        >
                                                            <Trash2 size={18} />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

function StatCard({ title, value, color }: { title: string; value: number; color: string }) {
    const colors = {
        blue: 'bg-blue-100 text-blue-600',
        orange: 'bg-orange-100 text-orange-600',
        green: 'bg-green-100 text-green-600',
        red: 'bg-red-100 text-red-600',
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <p className="text-sm text-gray-600 mb-1">{title}</p>
            <p className={`text-2xl font-bold ${colors[color as keyof typeof colors]}`}>{value}</p>
        </div>
    );
}

function StatusBadge({ status }: { status: string }) {
    const colors = {
        PENDING: 'bg-orange-100 text-orange-700',
        APPROVED: 'bg-green-100 text-green-700',
        REJECTED: 'bg-red-100 text-red-700',
    };

    return (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-700'}`}>
            {status}
        </span>
    );
}
