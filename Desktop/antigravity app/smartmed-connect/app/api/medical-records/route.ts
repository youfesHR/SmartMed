import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth/session';

// Upload medical record
export async function POST(request: NextRequest) {
    try {
        const session = await getSession();
        if (!session || session.role !== 'PATIENT') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const formData = await request.formData();
        const file = formData.get('file') as File;
        const description = formData.get('description') as string;

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }

        const patientProfile = await db.patientProfile.findUnique({
            where: { userId: session.userId },
        });

        if (!patientProfile) {
            return NextResponse.json({ error: 'Patient profile not found' }, { status: 404 });
        }

        // Convert file to base64 for storage in DB (temporary solution)
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);
        const base64 = buffer.toString('base64');
        const fileUrl = `data:${file.type};base64,${base64}`;

        // Create medical record
        const record = await db.medicalRecord.create({
            data: {
                patientId: patientProfile.id,
                fileUrl: fileUrl,
                fileType: file.type,
                description: description || file.name,
            },
        });

        return NextResponse.json({ success: true, record });
    } catch (error) {
        console.error('Upload medical record error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// Get patient's medical records
export async function GET(request: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        let patientId: string;

        if (session.role === 'PATIENT') {
            const patientProfile = await db.patientProfile.findUnique({
                where: { userId: session.userId },
            });
            if (!patientProfile) {
                return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
            }
            patientId = patientProfile.id;
        } else if (session.role === 'DOCTOR') {
            // Doctor viewing a specific patient's records
            const { searchParams } = new URL(request.url);
            const requestedPatientId = searchParams.get('patientId');

            if (!requestedPatientId) {
                return NextResponse.json({ error: 'Patient ID required' }, { status: 400 });
            }

            // Verify doctor has access to this patient
            const doctorProfile = await db.doctorProfile.findUnique({
                where: { userId: session.userId },
            });

            if (!doctorProfile) {
                return NextResponse.json({ error: 'Doctor profile not found' }, { status: 404 });
            }

            // Check if access is approved
            const accessRequest = await db.accessRequest.findUnique({
                where: {
                    patientId_doctorId: {
                        patientId: requestedPatientId,
                        doctorId: doctorProfile.id
                    }
                }
            });

            if (!accessRequest || accessRequest.status !== 'APPROVED') {
                return NextResponse.json({ error: 'Access denied' }, { status: 403 });
            }

            patientId = requestedPatientId;
        } else {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const records = await db.medicalRecord.findMany({
            where: { patientId },
            orderBy: { createdAt: 'desc' },
            include: {
                doctor: {
                    select: {
                        firstName: true,
                        lastName: true,
                        specialty: true
                    }
                }
            }
        });

        return NextResponse.json({ records });
    } catch (error) {
        console.error('Get medical records error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
