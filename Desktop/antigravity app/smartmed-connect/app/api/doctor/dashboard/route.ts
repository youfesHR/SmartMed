import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyToken } from '@/lib/auth/jwt';

export async function GET(req: NextRequest) {
    try {
        const token = req.cookies.get('auth_token')?.value || req.cookies.get('auth-token')?.value;
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload) {
            return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
        }

        const user = await db.user.findUnique({
            where: { id: payload.userId },
            include: { doctorProfile: true },
        });

        if (!user || user.role !== 'DOCTOR' || !user.doctorProfile) {
            return NextResponse.json({ error: 'Only doctors can access this' }, { status: 403 });
        }

        const doctorId = user.doctorProfile.id;

        // 1. Get Upcoming Appointments
        const upcomingAppointments = await db.appointment.findMany({
            where: {
                doctorId,
                date: {
                    gte: new Date(), // Future dates
                },
                status: {
                    not: 'CANCELLED',
                },
            },
            include: {
                patient: {
                    select: {
                        firstName: true,
                        lastName: true,
                    },
                },
            },
            orderBy: {
                date: 'asc',
            },
            take: 5, // Limit to 5 for dashboard
        });

        // 2. Get Total Patients (Approved Access Requests)
        const totalPatients = await db.accessRequest.count({
            where: {
                doctorId,
                status: 'APPROVED',
            },
        });

        // 3. Get Pending Access Requests
        const pendingRequests = await db.accessRequest.findMany({
            where: {
                doctorId,
                status: 'PENDING',
            },
            include: {
                patient: {
                    select: {
                        firstName: true,
                        lastName: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
            take: 5,
        });

        // 4. Calculate Earnings (completed appointments * consultation fee)
        const completedAppointments = await db.appointment.count({
            where: {
                doctorId,
                status: 'COMPLETED',
            },
        });

        const earnings = completedAppointments * (user.doctorProfile.consultationFee || 0);

        return NextResponse.json({
            stats: {
                upcomingAppointmentsCount: upcomingAppointments.length,
                totalPatients,
                pendingRequestsCount: pendingRequests.length,
                earnings,
            },
            upcomingAppointments,
            pendingRequests,
        });
    } catch (error) {
        console.error('Doctor dashboard stats error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
