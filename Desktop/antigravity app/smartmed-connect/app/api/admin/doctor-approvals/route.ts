import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyToken } from '@/lib/auth/jwt';

// Get pending doctor approvals
export async function GET(request: NextRequest) {
    try {
        const token = request.cookies.get('auth_token')?.value;
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload || payload.role !== 'ADMIN') {
            return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
        }

        const pendingDoctors = await db.doctorProfile.findMany({
            where: { isApproved: false },
            include: {
                user: {
                    select: {
                        email: true,
                        createdAt: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        return NextResponse.json({ doctors: pendingDoctors });
    } catch (error: any) {
        console.error('Error fetching pending doctors:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// Approve or reject a doctor
export async function PATCH(request: NextRequest) {
    try {
        const token = request.cookies.get('auth_token')?.value;
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload || payload.role !== 'ADMIN') {
            return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
        }

        const { doctorId, approved } = await request.json();

        if (!doctorId || typeof approved !== 'boolean') {
            return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
        }

        const updatedDoctor = await db.doctorProfile.update({
            where: { id: doctorId },
            data: {
                isApproved: approved,
                approvedBy: approved ? payload.userId : null,
                approvedAt: approved ? new Date() : null,
            },
        });

        return NextResponse.json({ doctor: updatedDoctor });
    } catch (error: any) {
        console.error('Error updating doctor approval:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
