import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET(request: NextRequest) {
    try {
        // Get all access requests
        const allRequests = await db.accessRequest.findMany();

        // Get all doctor profiles
        const allDoctors = await db.doctorProfile.findMany({
            select: {
                id: true,
                firstName: true,
                lastName: true,
                userId: true
            }
        });

        // Get all patient profiles
        const allPatients = await db.patientProfile.findMany({
            select: {
                id: true,
                firstName: true,
                lastName: true,
                userId: true
            }
        });

        return NextResponse.json({
            accessRequests: allRequests,
            doctors: allDoctors,
            patients: allPatients,
            summary: {
                totalRequests: allRequests.length,
                totalDoctors: allDoctors.length,
                totalPatients: allPatients.length
            }
        });
    } catch (error) {
        console.error('Debug error:', error);
        return NextResponse.json({ error: String(error) }, { status: 500 });
    }
}
