'use client';

import { Link } from '@/i18n/routing';
import { useTranslations } from 'next-intl';
import { useState, useEffect } from 'react';
import {
    Users, Activity, Calendar, FileText,
    AlertTriangle, Shield, Clock, Download,
    TrendingUp, CheckCircle, XCircle
} from 'lucide-react';

interface Metrics {
    activeUsers: number;
    activeDoctors: number;
    activePatients: number;
    pendingAccessRequests: number;
    todayAppointments: number;
    todayPrescriptions: number;
    errorCount: number;
    timestamp: string;
}

interface AuditLog {
    id: string;
    timestamp: string;
    action: string;
    entityType: string;
    userId: string;
    userName?: string;
    userRole: string;
    status: string;
    errorMessage?: string;
}

export default function AdminMonitoringPage() {
    const t = useTranslations('AdminMonitoring');
    const [metrics, setMetrics] = useState<Metrics | null>(null);
    const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('overview');

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 10000);
        return () => clearInterval(interval);
    }, []);

    const fetchData = async () => {
        try {
            const [metricsRes, logsRes] = await Promise.all([
                fetch('/api/admin/metrics', { credentials: 'include' }),
                fetch('/api/admin/audit-logs?limit=50', { credentials: 'include' }),
            ]);

            if (metricsRes.ok) {
                const data = await metricsRes.json();
                setMetrics(data.metrics);
            } else {
                console.error('Metrics fetch failed:', metricsRes.status, metricsRes.statusText);
            }

            if (logsRes.ok) {
                const data = await logsRes.json();
                setAuditLogs(data.logs || []);
            } else {
                console.error('Logs fetch failed:', logsRes.status, logsRes.statusText);
            }
        } catch (error) {
            console.error('Fetch error:', error);
        } finally {
            setLoading(false);
        }
    };

    const exportComplianceData = () => {
        window.location.href = '/api/admin/compliance/export';
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">{t('title')}</h1>
                    <p className="text-sm text-gray-500 mt-1">{t('subtitle')}</p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                        <Clock size={16} />
                        {metrics ? new Date(metrics.timestamp).toLocaleTimeString() : '-'}
                    </div>
                    <button
                        onClick={exportComplianceData}
                        className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium"
                    >
                        <Download size={16} />
                        {t('exportData')}
                    </button>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 border-b border-gray-200">
                <TabButton active={activeTab === 'overview'} onClick={() => setActiveTab('overview')}>
                    {t('overview')}
                </TabButton>
                <TabButton active={activeTab === 'audit'} onClick={() => setActiveTab('audit')}>
                    {t('auditLogs')}
                </TabButton>
                <TabButton active={activeTab === 'connections'} onClick={() => setActiveTab('connections')}>
                    {t('connections')}
                </TabButton>
            </div>

            {
                loading ? (
                    <div className="flex justify-center py-12">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    </div>
                ) : (
                    <>
                        {activeTab === 'overview' && <OverviewTab metrics={metrics} auditLogs={auditLogs.slice(0, 10)} />}
                        {activeTab === 'audit' && <AuditTab logs={auditLogs} />}
                        {activeTab === 'connections' && <ConnectionsTab />}
                    </>
                )
            }
        </div >
    );
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
    return (
        <button
            onClick={onClick}
            className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors ${active ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
        >
            {children}
        </button>
    );
}

function OverviewTab({ metrics, auditLogs }: { metrics: Metrics | null; auditLogs: AuditLog[] }) {
    const t = useTranslations('AdminMonitoring');
    return (
        <div className="space-y-6">
            {/* Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricCard title={t('totalUsers')} value={metrics?.activeUsers || 0} icon={Users} color="blue" trend="+12%" />
                <MetricCard title={t('activeDoctors')} value={metrics?.activeDoctors || 0} icon={Activity} color="green" trend="+5%" />
                <MetricCard title={t('activePatients')} value={metrics?.activePatients || 0} icon={Users} color="purple" trend="+18%" />
                <MetricCard title={t('pendingRequests')} value={metrics?.pendingAccessRequests || 0} icon={AlertTriangle} color="orange" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <MetricCard title={t('todayAppointments')} value={metrics?.todayAppointments || 0} icon={Calendar} color="indigo" />
                <MetricCard title={t('todayPrescriptions')} value={metrics?.todayPrescriptions || 0} icon={FileText} color="teal" />
                <MetricCard title={t('errors24h')} value={metrics?.errorCount || 0} icon={AlertTriangle} color="red" />
            </div>

            {/* Recent Activity */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <Activity size={20} className="text-blue-600" />
                    {t('liveActivity')}
                </h2>
                <div className="space-y-3">
                    {auditLogs.length === 0 ? (
                        <p className="text-gray-500 text-center py-8">{t('noActivity')}</p>
                    ) : (
                        auditLogs.map((log) => <ActivityItem key={log.id} log={log} />)
                    )}
                </div>
            </div>
        </div>
    );
}

function AuditTab({ logs }: { logs: AuditLog[] }) {
    const t = useTranslations('AdminMonitoring');
    const [filter, setFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');

    const filteredLogs = logs.filter((log) => {
        const matchesSearch = log.action.toLowerCase().includes(filter.toLowerCase()) ||
            log.userName?.toLowerCase().includes(filter.toLowerCase());
        const matchesStatus = statusFilter === 'ALL' || log.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    return (
        <div className="space-y-4">
            {/* Filters */}
            <div className="flex gap-4">
                <input
                    type="text"
                    placeholder={t('searchLogs')}
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                    <option value="ALL">{t('allStatus')}</option>
                    <option value="SUCCESS">{t('success')}</option>
                    <option value="FAILED">{t('failed')}</option>
                    <option value="WARNING">{t('warning')}</option>
                </select>
            </div>

            {/* Audit Log Table */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50 border-b border-gray-200">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('time')}</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('action')}</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('user')}</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('role')}</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('status')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {filteredLogs.map((log) => (
                                <tr key={log.id} className="hover:bg-gray-50">
                                    <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">
                                        {new Date(log.timestamp).toLocaleString()}
                                    </td>
                                    <td className="px-4 py-3 text-sm font-medium text-gray-900">
                                        {log.action.replace(/_/g, ' ')}
                                    </td>
                                    <td className="px-4 py-3 text-sm text-gray-600">
                                        {log.userName || log.userId.substring(0, 8)}
                                    </td>
                                    <td className="px-4 py-3 text-sm">
                                        <span className="px-2 py-1 rounded-full bg-gray-100 text-xs">
                                            {log.userRole}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-sm">
                                        <StatusBadge status={log.status} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}



function MetricCard({ title, value, icon: Icon, color, trend }: {
    title: string;
    value: number;
    icon: React.ElementType;
    color: 'blue' | 'green' | 'purple' | 'orange' | 'indigo' | 'teal' | 'red';
    trend?: string;
}) {
    const colorClasses: Record<string, string> = {
        blue: 'bg-blue-100 text-blue-600',
        green: 'bg-green-100 text-green-600',
        purple: 'bg-purple-100 text-purple-600',
        orange: 'bg-orange-100 text-orange-600',
        indigo: 'bg-indigo-100 text-indigo-600',
        teal: 'bg-teal-100 text-teal-600',
        red: 'bg-red-100 text-red-600',
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-gray-600">{title}</p>
                <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
                    <Icon size={20} />
                </div>
            </div>
            <p className="text-3xl font-bold text-gray-900">{value}</p>
            {trend && (
                <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                    <TrendingUp size={12} />
                    {trend}
                </p>
            )}
        </div>
    );
}

function ConnectionsTab() {
    const t = useTranslations('AdminMonitoring');
    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-bold text-gray-800 mb-4">{t('doctorPatientConnections')}</h2>
            <p className="text-gray-600 mb-4">{t('connectionsDescription')}</p>
            <Link
                href="/dashboard/admin/connections"
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
            >
                {t('goToConnections')}
            </Link>
        </div>
    );
}

function ActivityItem({ log }: { log: AuditLog }) {
    return (
        <div className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50">
            <div className="flex-shrink-0 mt-1">
                {log.status === 'SUCCESS' ? (
                    <CheckCircle size={16} className="text-green-600" />
                ) : (
                    <XCircle size={16} className="text-red-600" />
                )}
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900">
                    {log.action.replace(/_/g, ' ')}
                </p>
                <p className="text-xs text-gray-500">
                    {log.userName || 'User'} • {new Date(log.timestamp).toLocaleTimeString()}
                </p>
            </div>
            <StatusBadge status={log.status} />
        </div>
    );
}

function StatusBadge({ status }: { status: string }) {
    const colors: Record<string, string> = {
        SUCCESS: 'bg-green-100 text-green-700',
        FAILED: 'bg-red-100 text-red-700',
        WARNING: 'bg-yellow-100 text-yellow-700',
    };

    return (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[status] || 'bg-gray-100 text-gray-700'}`}>
            {status}
        </span>
    );
}
