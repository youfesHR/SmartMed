import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyToken } from '@/lib/auth/jwt';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const patientId = searchParams.get('patientId');

        if (!patientId) {
            return NextResponse.json({ error: 'Missing patientId' }, { status: 400 });
        }

        const cookieStore = await cookies();
        const token = cookieStore.get('auth_token')?.value || cookieStore.get('auth-token')?.value;

        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Fetch consultation recordings for this patient
        const recordings = await db.consultationRecording.findMany({
            where: { patientId },
            include: {
                doctor: {
                    select: {
                        firstName: true,
                        lastName: true,
                        specialty: true
                    }
                },
                appointment: {
                    select: {
                        date: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        return NextResponse.json({ recordings });

    } catch (error: any) {
        console.error('Fetch recordings error:', error);
        return NextResponse.json({
            error: 'Failed to fetch recordings',
            details: error.message
        }, { status: 500 });
    }
}
