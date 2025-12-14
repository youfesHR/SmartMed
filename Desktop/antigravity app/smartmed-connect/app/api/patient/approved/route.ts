import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyToken } from '@/lib/auth/jwt';

// GET - Fetch approved patients for doctor
export async function GET(req: NextRequest) {
    try {
        const token = req.cookies.get('auth_token')?.value || req.cookies.get('auth-token')?.value;
        if (!token) {
            console.log('API /api/patient/approved: No token found in cookies');
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload) {
            console.log('API /api/patient/approved: Token verification failed');
            return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
        }

        // Fetch doctor profile directly
        const doctorProfile = await db.doctorProfile.findUnique({
            where: { userId: payload.userId },
        });

        if (!doctorProfile) {
            console.log('Doctor profile not found for user:', payload.userId);
            return NextResponse.json({ error: 'Doctor profile not found' }, { status: 404 });
        }

        console.log('Fetching approved patients for doctor:', doctorProfile.id);

        // Fetch all approved access requests
        const approvedRequests = await db.accessRequest.findMany({
            where: {
                doctorId: doctorProfile.id,
                status: 'APPROVED',
            },
            include: {
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        });

        console.log(`Found ${approvedRequests.length} approved patients`);

        const patients = approvedRequests.map(req => req.patient);

        return NextResponse.json({ patients });
    } catch (error) {
        console.error('Fetch approved patients error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
