import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyToken } from '@/lib/auth/jwt';

// GET - Fetch appointments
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

        let appointments: any[] = [];

        if (payload.role === 'DOCTOR') {
            const doctorProfile = await db.doctorProfile.findUnique({
                where: { userId: payload.userId },
            });

            if (!doctorProfile) {
                return NextResponse.json({ error: 'Doctor profile not found' }, { status: 404 });
            }

            appointments = await db.appointment.findMany({
                where: { doctorId: doctorProfile.id },
                include: {
                    patient: {
                        select: {
                            firstName: true,
                            lastName: true,
                            gender: true,
                            dob: true,
                        }
                    }
                },
                orderBy: { date: 'asc' },
            });
        } else if (payload.role === 'PATIENT') {
            const patientProfile = await db.patientProfile.findUnique({
                where: { userId: payload.userId },
            });

            if (!patientProfile) {
                return NextResponse.json({ error: 'Patient profile not found' }, { status: 404 });
            }

            appointments = await db.appointment.findMany({
                where: { patientId: patientProfile.id },
                include: {
                    doctor: {
                        select: {
                            firstName: true,
                            lastName: true,
                            specialty: true,
                        }
                    }
                },
                orderBy: { date: 'asc' },
            });
        }

        return NextResponse.json({ appointments });
    } catch (error) {
        console.error('Fetch appointments error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// POST - Create appointment (Patient only)
export async function POST(req: NextRequest) {
    try {
        const token = req.cookies.get('auth_token')?.value || req.cookies.get('auth-token')?.value;
        if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const payload = await verifyToken(token);
        if (!payload || payload.role !== 'PATIENT') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await req.json();
        const { doctorId, date, type, notes } = body;

        if (!doctorId || !date) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        const patientProfile = await db.patientProfile.findUnique({
            where: { userId: payload.userId },
        });

        if (!patientProfile) {
            return NextResponse.json({ error: 'Patient profile not found' }, { status: 404 });
        }

        const appointment = await db.appointment.create({
            data: {
                patientId: patientProfile.id,
                doctorId,
                date: new Date(date),
                type: type || 'ONLINE',
                notes,
                status: 'PENDING',
            },
        });

        // Notify Doctor
        const doctorProfile = await db.doctorProfile.findUnique({
            where: { id: doctorId },
            select: { userId: true }
        });

        if (doctorProfile) {
            await db.notification.create({
                data: {
                    userId: doctorProfile.userId,
                    title: 'New Appointment Request',
                    message: `You have a new appointment request from ${patientProfile.firstName} ${patientProfile.lastName}.`,
                    type: 'APPOINTMENT',
                }
            });
        }

        return NextResponse.json({ message: 'Appointment created', appointment });
    } catch (error) {
        console.error('Create appointment error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// PUT - Update appointment status and date (Rescheduling)
export async function PUT(req: NextRequest) {
    try {
        const token = req.cookies.get('auth_token')?.value || req.cookies.get('auth-token')?.value;
        if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const payload = await verifyToken(token);
        if (!payload) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await req.json();
        const { id, status, date } = body;

        if (!id || !status) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        const appointment = await db.appointment.findUnique({
            where: { id },
            include: { doctor: true, patient: true }
        });

        if (!appointment) {
            return NextResponse.json({ error: 'Appointment not found' }, { status: 404 });
        }

        // Authorization check
        let isAuthorized = false;
        if (payload.role === 'DOCTOR' && appointment.doctor.userId === payload.userId) {
            isAuthorized = true;
        } else if (payload.role === 'PATIENT' && appointment.patient.userId === payload.userId) {
            isAuthorized = true;
        }

        if (!isAuthorized) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        }

        const updateData: any = { status };
        if (date) {
            // Check reschedule limit
            if (appointment.rescheduleCount >= 2) {
                return NextResponse.json({ error: 'Reschedule limit reached' }, { status: 400 });
            }
            updateData.date = new Date(date);
            updateData.rescheduleCount = { increment: 1 };
        }

        const updatedAppointment = await db.appointment.update({
            where: { id },
            data: updateData,
        });

        // Notify the other party
        let notifyUserId = null;
        let notifyMessage = '';

        if (payload.role === 'DOCTOR') {
            // Notify Patient
            const patientUser = await db.patientProfile.findUnique({
                where: { id: appointment.patientId },
                select: { userId: true }
            });
            notifyUserId = patientUser?.userId;
            notifyMessage = `Your appointment status has been updated to ${status}.`;
            if (date) notifyMessage += ` It has been rescheduled to ${new Date(date).toLocaleString()}.`;
        } else {
            // Notify Doctor
            const doctorUser = await db.doctorProfile.findUnique({
                where: { id: appointment.doctorId },
                select: { userId: true }
            });
            notifyUserId = doctorUser?.userId;
            notifyMessage = `Appointment with ${appointment.patient.firstName} ${appointment.patient.lastName} has been updated.`;
        }

        if (notifyUserId) {
            await db.notification.create({
                data: {
                    userId: notifyUserId,
                    title: 'Appointment Update',
                    message: notifyMessage,
                    type: 'APPOINTMENT',
                }
            });
        }

        return NextResponse.json({ message: 'Appointment updated', appointment: updatedAppointment });
    } catch (error) {
        console.error('Update appointment error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
