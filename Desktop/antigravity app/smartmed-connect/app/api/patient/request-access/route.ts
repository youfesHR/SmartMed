import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth/session';

// Create access request
export async function POST(request: NextRequest) {
    try {
        const session = await getSession();
        console.log('Debug Session:', session); // Server-side log

        if (!session) {
            return NextResponse.json({ error: 'Unauthorized: No session found (Cookie missing or invalid)' }, { status: 401 });
        }
        if (session.role !== 'PATIENT') {
            return NextResponse.json({
                error: `Unauthorized: Current Role is '${session.role}'. Expected 'PATIENT'. User ID: ${session.userId}`
            }, { status: 401 });
        }

        const { doctorId } = await request.json();

        if (!doctorId) {
            return NextResponse.json({ error: 'Doctor ID required' }, { status: 400 });
        }

        const patientProfile = await db.patientProfile.findUnique({
            where: { userId: session.userId },
        });

        if (!patientProfile) {
            return NextResponse.json({ error: 'Patient profile not found' }, { status: 404 });
        }

        // Check if request already exists
        const existing = await db.accessRequest.findUnique({
            where: {
                patientId_doctorId: {
                    patientId: patientProfile.id,
                    doctorId: doctorId
                }
            }
        });

        if (existing) {
            return NextResponse.json({
                error: 'Access request already exists',
                status: existing.status
            }, { status: 400 });
        }

        // Create new access request
        const accessRequest = await db.accessRequest.create({
            data: {
                patientId: patientProfile.id,
                doctorId: doctorId,
                status: 'PENDING'
            }
        });

        return NextResponse.json({ success: true, request: accessRequest });
    } catch (error) {
        console.error('Create access request error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
