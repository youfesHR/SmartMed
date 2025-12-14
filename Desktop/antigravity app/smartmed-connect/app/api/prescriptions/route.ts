import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyToken } from '@/lib/auth/jwt';
import { createAuditLog, AuditActions, getClientIP, getUserAgent } from '@/lib/auditLog';

// GET - Fetch prescriptions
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
            include: {
                doctorProfile: true,
                patientProfile: true,
            },
        });

        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        let prescriptions;

        if (user.role === 'DOCTOR' && user.doctorProfile) {
            // Doctors see all prescriptions they created
            prescriptions = await db.prescription.findMany({
                where: { doctorId: user.doctorProfile.id },
                include: {
                    patient: {
                        select: {
                            firstName: true,
                            lastName: true,
                        },
                    },
                    medications: true,
                },
                orderBy: { createdAt: 'desc' },
            });
        } else if (user.role === 'PATIENT' && user.patientProfile) {
            // Patients see their own prescriptions
            prescriptions = await db.prescription.findMany({
                where: { patientId: user.patientProfile.id },
                include: {
                    doctor: {
                        select: {
                            firstName: true,
                            lastName: true,
                            specialty: true,
                            licenseNumber: true,
                        },
                    },
                    medications: true,
                },
                orderBy: { createdAt: 'desc' },
            });
        } else {
            return NextResponse.json({ error: 'Unauthorized role' }, { status: 403 });
        }

        return NextResponse.json({ prescriptions });
    } catch (error) {
        console.error('Fetch prescriptions error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// POST - Create new prescription (Doctor only)
export async function POST(req: NextRequest) {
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
            return NextResponse.json({ error: 'Only doctors can create prescriptions' }, { status: 403 });
        }

        const body = await req.json();
        const {
            patientId,
            diagnosis,
            allergies,
            labTests,
            followUpDate,
            validUntil,
            medications,
        } = body;

        if (!patientId || !diagnosis || !medications || medications.length === 0) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        // Verify patient exists and has approved access
        const accessRequest = await db.accessRequest.findUnique({
            where: {
                patientId_doctorId: {
                    patientId,
                    doctorId: user.doctorProfile.id,
                },
            },
        });

        if (!accessRequest || accessRequest.status !== 'APPROVED') {
            return NextResponse.json({ error: 'No approved access to this patient' }, { status: 403 });
        }

        // Create prescription with medications
        const prescription = await db.prescription.create({
            data: {
                patientId,
                doctorId: user.doctorProfile.id,
                diagnosis,
                allergies: allergies || null,
                labTests: labTests || null,
                followUpDate: followUpDate ? new Date(followUpDate) : null,
                validUntil: validUntil ? new Date(validUntil) : null,
                medications: {
                    create: medications.map((med: any) => ({
                        medicationName: med.medicationName,
                        dosage: med.dosage,
                        frequency: med.frequency,
                        duration: med.duration,
                        instructions: med.instructions || null,
                    })),
                },
            },
            include: {
                medications: true,
                patient: {
                    select: {
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        });

        // Fetch patient user ID for notification
        const patientProfile = await db.patientProfile.findUnique({
            where: { id: patientId },
            select: { userId: true }
        });

        if (patientProfile) {
            await db.notification.create({
                data: {
                    userId: patientProfile.userId,
                    title: 'New Prescription',
                    message: `Dr. ${user.doctorProfile.lastName} has sent you a new prescription.`,
                    type: 'PRESCRIPTION',
                }
            });
        }

        // Audit log
        await createAuditLog({
            action: AuditActions.PRESCRIPTION_CREATED,
            entityType: 'Prescription',
            entityId: prescription.id,
            userId: user.id,
            userRole: user.role,
            userName: `Dr. ${user.doctorProfile.firstName} ${user.doctorProfile.lastName}`,
            ipAddress: getClientIP(req),
            userAgent: getUserAgent(req),
            metadata: {
                patientId,
                diagnosis,
                medicationCount: medications.length,
            },
            status: 'SUCCESS',
        });

        return NextResponse.json({ prescription }, { status: 201 });
    } catch (error) {
        console.error('Create prescription error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
