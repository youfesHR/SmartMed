import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth/session';

export async function GET(request: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const query = searchParams.get('q') || '';

        const doctors = await db.doctorProfile.findMany({
            where: {
                OR: [
                    { firstName: { contains: query } }, // Case-insensitive in SQLite by default for ASCII? No, usually need raw query or specific collation. Prisma handles it reasonably well.
                    { lastName: { contains: query } },
                    { specialty: { contains: query } },
                ],
            },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                specialty: true,
                consultationFee: true,
                bio: true,
            },
            take: 10,
        });

        return NextResponse.json({ doctors });
    } catch (error) {
        console.error('Doctor search error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
