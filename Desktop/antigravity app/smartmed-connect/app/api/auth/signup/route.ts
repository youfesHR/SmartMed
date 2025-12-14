import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { generateOTP } from '@/lib/auth/password';
import { z } from 'zod';

const signupSchema = z.object({
    email: z.string().email(),
    password: z.string().min(8),
    role: z.enum(['PATIENT', 'DOCTOR']),
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    // Doctor-specific fields
    specialty: z.string().optional(),
    licenseNumber: z.string().optional(),
    consultationFee: z.number().optional(),
});

// Declare global OTP store
declare global {
    var otpStore: Map<string, { otp: string; data: any; expiresAt: number }> | undefined;
}

if (!global.otpStore) {
    global.otpStore = new Map();
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        console.log('Received signup data:', JSON.stringify(body, null, 2));

        const data = signupSchema.parse(body);
        console.log('Validated data:', JSON.stringify(data, null, 2));

        // Check system settings
        const settings = await db.systemSettings.findFirst();

        if (data.role === 'PATIENT' && settings && !settings.allowPatientSignup) {
            return NextResponse.json(
                { error: 'Patient registration is currently disabled' },
                { status: 403 }
            );
        }

        if (data.role === 'DOCTOR' && settings && !settings.allowDoctorSignup) {
            return NextResponse.json(
                { error: 'Doctor registration is currently disabled' },
                { status: 403 }
            );
        }


        // Check if user exists
        let existingUser;
        try {
            existingUser = await db.user.findUnique({
                where: { email: data.email },
            });
        } catch (dbError) {
            console.error('Database error:', dbError);
            return NextResponse.json(
                { error: 'Database connection error', details: dbError instanceof Error ? dbError.message : 'Unknown error' },
                { status: 500 }
            );
        }

        if (existingUser) {
            return NextResponse.json(
                { error: 'User already exists' },
                { status: 400 }
            );
        }

        // Generate OTP
        const otp = generateOTP();
        const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

        // Store OTP and user data temporarily
        global.otpStore!.set(data.email, { otp, data, expiresAt });

        // TODO: Send OTP via email (using Nodemailer)
        console.log(`OTP for ${data.email}: ${otp}`);

        return NextResponse.json({
            message: 'OTP sent to email',
            email: data.email,
            // For development only - remove in production
            devOtp: process.env.NODE_ENV === 'development' ? otp : undefined,
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            console.error('Validation error:', error.issues);
            return NextResponse.json(
                { error: 'Invalid input', details: error.issues },
                { status: 400 }
            );
        }
        console.error('Signup error:', error);
        return NextResponse.json(
            { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
            { status: 500 }
        );
    }
}
