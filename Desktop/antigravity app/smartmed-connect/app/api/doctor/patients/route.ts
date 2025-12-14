import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth/session';

// Get doctor's patients (approved access requests)
export async function GET(request: NextRequest) {
    try {
        const session = await getSession();
        if (!session || session.role !== 'DOCTOR') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const doctorProfile = await db.doctorProfile.findUnique({
            where: { userId: session.userId },
        });

        if (!doctorProfile) {
            return NextResponse.json({ error: 'Doctor profile not found' }, { status: 404 });
        }

        console.log('Doctor Profile ID:', doctorProfile.id);

        // Get all access requests for this doctor
        const accessRequests = await db.accessRequest.findMany({
            where: { doctorId: doctorProfile.id },
            include: {
                patient: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                email: true
                            }
                        }
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        console.log('Access Requests found:', accessRequests.length);
        console.log('Access Requests:', JSON.stringify(accessRequests, null, 2));

        // Separate pending and approved
        const pending = accessRequests.filter(req => req.status === 'PENDING');
        const approved = accessRequests.filter(req => req.status === 'APPROVED');

        console.log('Pending:', pending.length, 'Approved:', approved.length);

        return NextResponse.json({ pending, approved });
    } catch (error) {
        console.error('Get patients error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// Handle access request (approve/reject)
export async function POST(request: NextRequest) {
    try {
        const session = await getSession();
        if (!session || session.role !== 'DOCTOR') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { requestId, action } = await request.json();

        if (!requestId || !['approve', 'reject'].includes(action)) {
            return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
        }

        const doctorProfile = await db.doctorProfile.findUnique({
            where: { userId: session.userId },
        });

        if (!doctorProfile) {
            return NextResponse.json({ error: 'Doctor profile not found' }, { status: 404 });
        }

        // Update the access request
        const updated = await db.accessRequest.update({
            where: {
                id: requestId,
                doctorId: doctorProfile.id // Ensure doctor owns this request
            },
            data: {
                status: action === 'approve' ? 'APPROVED' : 'REJECTED'
            }
        });

        return NextResponse.json({ success: true, request: updated });
    } catch (error) {
        console.error('Handle access request error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
