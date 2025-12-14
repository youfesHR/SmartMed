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
            include: { patientProfile: true },
        });

        if (!user || user.role !== 'PATIENT' || !user.patientProfile) {
            return NextResponse.json({ error: 'Only patients can access this' }, { status: 403 });
        }

        const patientId = user.patientProfile.id;

        // 1. Get Upcoming Appointments
        const upcomingAppointments = await db.appointment.findMany({
            where: {
                patientId,
                date: {
                    gte: new Date(), // Future dates
                },
                status: {
                    not: 'CANCELLED',
                },
            },
            include: {
                doctor: {
                    select: {
                        firstName: true,
                        lastName: true,
                        specialty: true,
                    },
                },
            },
            orderBy: {
                date: 'asc',
            },
            take: 5, // Limit to 5 for dashboard
        });

        // 2. Get Medical Records Count
        const recordsCount = await db.medicalRecord.count({
            where: { patientId },
        });

        // 3. Get Prescriptions Count (Optional, but good for stats)
        const prescriptionsCount = await db.prescription.count({
            where: { patientId },
        });

        return NextResponse.json({
            stats: {
                upcomingAppointmentsCount: upcomingAppointments.length,
                medicalRecordsCount: recordsCount,
                prescriptionsCount: prescriptionsCount,
                healthScore: 98, // Static for now, logic undefined
            },
            upcomingAppointments,
        });
    } catch (error) {
        console.error('Dashboard stats error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
