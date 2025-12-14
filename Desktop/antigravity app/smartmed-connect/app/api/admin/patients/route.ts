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

        const patients = await db.patientProfile.findMany({
            include: {
                user: {
                    select: {
                        email: true,
                        createdAt: true,
                    },
                },
                _count: {
                    select: {
                        appointments: true,
                        medicalRecords: true,
                    },
                },
            },
            orderBy: {
                user: {
                    createdAt: 'desc',
                },
            },
        });

        console.log(`[AdminPatients] Found ${patients.length} patients`);
        return NextResponse.json({ patients });
    } catch (error: any) {
        console.error('Error fetching patients:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
