import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyToken } from '@/lib/auth/jwt';

export async function GET(request: NextRequest) {
    try {
        const token = request.cookies.get('auth_token')?.value || request.cookies.get('auth-token')?.value;
        console.log('Metrics API Cookies:', request.cookies.getAll().map(c => c.name));
        console.log('Token found:', !!token);
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        console.log('Token payload:', payload);
        if (!payload || payload.role !== 'ADMIN') {
            return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
        }

        // Calculate current system metrics
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        const [
            totalUsers,
            totalDoctors,
            totalPatients,
            pendingRequests,
            todayAppointments,
            todayPrescriptions,
        ] = await Promise.all([
            db.user.count(),
            db.doctorProfile.count(),
            db.patientProfile.count(),
            db.accessRequest.count({ where: { status: 'PENDING' } }),
            db.appointment.count({
                where: {
                    createdAt: { gte: todayStart },
                },
            }),
            db.prescription.count({
                where: {
                    createdAt: { gte: todayStart },
                },
            }),
        ]);

        // Get recent audit logs for error count
        const recentErrors = await db.auditLog.count({
            where: {
                timestamp: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
                status: 'FAILED',
            },
        });

        const metrics = {
            activeUsers: totalUsers,
            activeDoctors: totalDoctors,
            activePatients: totalPatients,
            pendingAccessRequests: pendingRequests,
            todayAppointments,
            todayPrescriptions,
            errorCount: recentErrors,
            timestamp: new Date().toISOString(),
        };

        // Save metrics to database
        await db.systemMetrics.create({
            data: {
                activeUsers: totalUsers,
                activeDoctors: totalDoctors,
                activePatients: totalPatients,
                pendingAccessRequests: pendingRequests,
                todayAppointments,
                todayPrescriptions,
                errorCount: recentErrors,
            },
        });

        return NextResponse.json({ metrics });
    } catch (error: any) {
        console.error('Get metrics error:', error);
        return NextResponse.json({ error: 'Internal server error', details: error.message }, { status: 500 });
    }
}
