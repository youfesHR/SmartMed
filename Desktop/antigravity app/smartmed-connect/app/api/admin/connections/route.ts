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
        if (!payload || payload.role !== 'ADMIN') {
            return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
        }

        // Fetch all access requests with doctor and patient details
        const connections = await db.accessRequest.findMany({
            include: {
                doctor: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        specialty: true,
                        user: {
                            select: {
                                email: true,
                            },
                        },
                    },
                },
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        user: {
                            select: {
                                email: true,
                            },
                        },
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        return NextResponse.json({ connections });
    } catch (error: any) {
        console.error('Get connections error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// Admin override - approve or reject access request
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

        const { requestId, status } = await request.json();

        if (!requestId || !status || !['APPROVED', 'REJECTED'].includes(status)) {
            return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
        }

        const updated = await db.accessRequest.update({
            where: { id: requestId },
            data: { status },
        });

        return NextResponse.json({ success: true, request: updated });
    } catch (error: any) {
        console.error('Update connection error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// Admin revoke - delete access request
export async function DELETE(request: NextRequest) {
    try {
        const token = request.cookies.get('auth_token')?.value;
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload || payload.role !== 'ADMIN') {
            return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
        }

        const { searchParams } = new URL(request.url);
        const requestId = searchParams.get('id');

        if (!requestId) {
            return NextResponse.json({ error: 'Missing request ID' }, { status: 400 });
        }

        await db.accessRequest.delete({
            where: { id: requestId },
        });

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error('Delete connection error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
