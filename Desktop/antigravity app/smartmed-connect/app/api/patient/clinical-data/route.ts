import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyToken } from '@/lib/auth/jwt';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        let patientId = searchParams.get('patientId');

        const cookieStore = await cookies();
        const token = cookieStore.get('auth_token')?.value || cookieStore.get('auth-token')?.value;

        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Check access permissions (Doctor can view their patients, Patient can view own)
        if (payload.role === 'PATIENT') {
            const patientProfile = await db.patientProfile.findUnique({ where: { userId: payload.userId } });
            if (!patientProfile) {
                return NextResponse.json({ error: 'Patient profile not found' }, { status: 404 });
            }

            // If patientId is provided, ensure it matches their own ID
            if (patientId && patientId !== patientProfile.id) {
                return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
            }

            // Default to their own ID
            patientId = patientProfile.id;
        } else if (payload.role === 'DOCTOR') {
            if (!patientId) {
                return NextResponse.json({ error: 'Missing patientId' }, { status: 400 });
            }
            // Verify doctor has access to this patient (e.g., has an appointment or access request)
            // For now, we'll assume if they have the ID they can view (or we can add a check)
        } else {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        }

        // Fetch all clinical data in parallel
        const [
            conditions,
            allergies,
            immunizations,
            vitalSigns,
            labResults,
            procedures,
            familyHistory
        ] = await Promise.all([
            db.condition.findMany({ where: { patientId }, orderBy: { recordedDate: 'desc' } }),
            db.allergy.findMany({ where: { patientId }, orderBy: { recordedDate: 'desc' } }),
            db.immunization.findMany({ where: { patientId }, orderBy: { occurrenceDate: 'desc' } }),
            db.vitalSign.findMany({ where: { patientId }, orderBy: { measuredAt: 'desc' } }),
            db.labResult.findMany({ where: { patientId }, orderBy: { collectedAt: 'desc' } }),
            db.procedure.findMany({ where: { patientId }, orderBy: { performedAt: 'desc' } }),
            db.familyHistory.findMany({ where: { patientId }, orderBy: { recordedDate: 'desc' } })
        ]);

        return NextResponse.json({
            conditions,
            allergies,
            immunizations,
            vitalSigns,
            labResults,
            procedures,
            familyHistory
        });

    } catch (error: any) {
        console.error('Fetch clinical data error:', error);
        return NextResponse.json({
            error: 'Failed to fetch clinical data',
            details: error.message
        }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get('auth_token')?.value || cookieStore.get('auth-token')?.value;

        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload || payload.role !== 'DOCTOR') {
            return NextResponse.json({ error: 'Only doctors can add clinical data' }, { status: 403 });
        }

        const doctorProfile = await db.doctorProfile.findUnique({ where: { userId: payload.userId } });
        if (!doctorProfile) {
            return NextResponse.json({ error: 'Doctor profile not found' }, { status: 404 });
        }

        const body = await request.json();
        const { type, patientId, data } = body;

        if (!type || !patientId || !data) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        let result;

        switch (type) {
            case 'condition':
                result = await db.condition.create({
                    data: { ...data, patientId, recorderId: doctorProfile.id }
                });
                break;
            case 'allergy':
                result = await db.allergy.create({
                    data: { ...data, patientId, recorderId: doctorProfile.id }
                });
                break;
            case 'immunization':
                result = await db.immunization.create({
                    data: { ...data, patientId, recorderId: doctorProfile.id }
                });
                break;
            case 'vitalSign':
                result = await db.vitalSign.create({
                    data: { ...data, patientId, recorderId: doctorProfile.id }
                });
                break;
            case 'labResult':
                result = await db.labResult.create({
                    data: { ...data, patientId, recorderId: doctorProfile.id }
                });
                break;
            case 'procedure':
                result = await db.procedure.create({
                    data: { ...data, patientId, recorderId: doctorProfile.id }
                });
                break;
            case 'familyHistory':
                result = await db.familyHistory.create({
                    data: { ...data, patientId }
                });
                break;
            default:
                return NextResponse.json({ error: 'Invalid data type' }, { status: 400 });
        }

        return NextResponse.json({ success: true, data: result });

    } catch (error: any) {
        console.error('Create clinical data error:', error);
        return NextResponse.json({
            error: 'Failed to create record',
            details: error.message
        }, { status: 500 });
    }
}
