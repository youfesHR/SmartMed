import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth/session';
import { z } from 'zod';

const updateProfileSchema = z.object({
    firstName: z.string().min(1).optional(),
    lastName: z.string().min(1).optional(),
    phone: z.string().optional(),
    address: z.string().optional(),
    // Doctor specific
    bio: z.string().optional(),
    consultationFee: z.number().optional(),
    availability: z.string().optional(),
    // Patient specific
    medicalHistory: z.string().optional(),
});

export async function PUT(request: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const data = updateProfileSchema.parse(body);

        if (session.role === 'PATIENT') {
            await db.patientProfile.update({
                where: { userId: session.userId },
                data: {
                    firstName: data.firstName,
                    lastName: data.lastName,
                    phone: data.phone,
                    address: data.address,
                    medicalHistory: data.medicalHistory,
                    isProfileComplete: true, // Mark as complete
                },
            });
        } else if (session.role === 'DOCTOR') {
            await db.doctorProfile.update({
                where: { userId: session.userId },
                data: {
                    firstName: data.firstName,
                    lastName: data.lastName,
                    specialty: undefined, // Specialty cannot be changed easily
                    licenseNumber: undefined, // License number cannot be changed
                    bio: data.bio,
                    consultationFee: data.consultationFee,
                    availability: data.availability,
                    isProfileComplete: true, // Mark as complete
                },
            });
        } else if (session.role === 'ADMIN') {
            await db.adminProfile.update({
                where: { userId: session.userId },
                data: {
                    firstName: data.firstName,
                    lastName: data.lastName,
                },
            });
        }

        return NextResponse.json({ message: 'Profile updated successfully' });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: 'Invalid input', details: error.issues }, { status: 400 });
        }
        console.error('Profile update error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function GET(request: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        let profile;
        if (session.role === 'PATIENT') {
            profile = await db.patientProfile.findUnique({
                where: { userId: session.userId },
            });
        } else if (session.role === 'DOCTOR') {
            profile = await db.doctorProfile.findUnique({
                where: { userId: session.userId },
            });
        } else if (session.role === 'ADMIN') {
            profile = await db.adminProfile.findUnique({
                where: { userId: session.userId },
            });
        }

        if (!profile) {
            return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
        }

        return NextResponse.json({ profile });
    } catch (error) {
        console.error('Get profile error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
