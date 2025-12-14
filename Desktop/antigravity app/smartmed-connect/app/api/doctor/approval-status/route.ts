import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyToken } from '@/lib/auth/jwt';

export async function GET(request: NextRequest) {
    try {
        const token = request.cookies.get('auth_token')?.value;
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);

        if (payload.role !== 'DOCTOR') {
            return NextResponse.json({ error: 'Not a doctor account' }, { status: 403 });
        }

        const doctorProfile = await db.doctorProfile.findUnique({
            where: { userId: payload.userId },
            select: { isApproved: true },
        });

        if (!doctorProfile) {
            return NextResponse.json({ error: 'Doctor profile not found' }, { status: 404 });
        }

        return NextResponse.json({ isApproved: doctorProfile.isApproved });
    } catch (error: any) {
        console.error('Approval status check error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
