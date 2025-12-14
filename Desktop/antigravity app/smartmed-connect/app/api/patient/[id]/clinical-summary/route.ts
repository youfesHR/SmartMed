import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyToken } from '@/lib/auth/jwt';

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const token = req.cookies.get('auth_token')?.value || req.cookies.get('auth-token')?.value;
        if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const payload = await verifyToken(token);
        if (!payload || payload.role !== 'DOCTOR') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { id } = await params;

        // Verify doctor has access to this patient
        const accessRequest = await db.accessRequest.findFirst({
            where: {
                doctorId: payload.userId,
                patientId: id,
                status: 'APPROVED',
            },
        });

        if (!accessRequest) {
            return NextResponse.json({ error: 'Access denied' }, { status: 403 });
        }

        const patientProfile = await db.patientProfile.findUnique({
            where: { userId: id },
            include: {
                allergies: {
                    orderBy: { recordedDate: 'desc' },
                },
                conditions: {
                    where: { status: 'active' },
                    orderBy: { recordedDate: 'desc' },
                },
                labResults: {
                    orderBy: { recordedDate: 'desc' },
                    take: 5,
                },
                prescriptions: {
                    where: {
                        validUntil: {
                            gte: new Date(),
                        },
                    },
                    include: {
                        medications: true,
                    },
                    orderBy: { createdAt: 'desc' },
                },
            },
        });

        if (!patientProfile) {
            return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
        }

        return NextResponse.json({
            allergies: patientProfile.allergies,
            conditions: patientProfile.conditions,
            labResults: patientProfile.labResults,
            activeMedications: patientProfile.prescriptions.flatMap(p => p.medications),
        });

    } catch (error) {
        console.error('Fetch clinical summary error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
