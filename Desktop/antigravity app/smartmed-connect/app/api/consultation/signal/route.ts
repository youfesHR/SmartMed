import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyToken } from '@/lib/auth/jwt';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get('auth_token')?.value || cookieStore.get('auth-token')?.value;

        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const { appointmentId, peerId } = body;

        if (!appointmentId || !peerId) {
            return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
        }

        // Determine if user is doctor or patient for this appointment
        const appointment = await db.appointment.findUnique({
            where: { id: appointmentId },
            include: { doctor: true, patient: true }
        });

        if (!appointment) {
            return NextResponse.json({ error: 'Appointment not found' }, { status: 404 });
        }

        const isDoctor = appointment.doctor.userId === payload.userId;
        const isPatient = appointment.patient.userId === payload.userId;

        if (!isDoctor && !isPatient) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        // Update the appropriate field
        const updated = await db.appointment.update({
            where: { id: appointmentId },
            data: isDoctor ? { doctorPeerId: peerId } : { patientPeerId: peerId }
        });

        return NextResponse.json({ success: true, data: updated });

    } catch (error: any) {
        console.error('Signaling POST error:', error);
        return NextResponse.json({ error: 'Internal Server Error', details: error.message }, { status: 500 });
    }
}

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const appointmentId = searchParams.get('appointmentId');

        if (!appointmentId) {
            return NextResponse.json({ error: 'Missing appointmentId' }, { status: 400 });
        }

        const cookieStore = await cookies();
        const token = cookieStore.get('auth_token')?.value || cookieStore.get('auth-token')?.value;

        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const appointment = await db.appointment.findUnique({
            where: { id: appointmentId },
            select: { doctorPeerId: true, patientPeerId: true }
        });

        if (!appointment) {
            return NextResponse.json({ error: 'Not found' }, { status: 404 });
        }

        return NextResponse.json(appointment);

    } catch (error: any) {
        console.error('Signaling GET error:', error);
        return NextResponse.json({ error: 'Internal Server Error', details: error.message }, { status: 500 });
    }
}
