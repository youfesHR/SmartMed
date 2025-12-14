import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { hashPassword, generateUniqueId } from '@/lib/auth/password';
import { signToken } from '@/lib/auth/jwt';
import { cookies } from 'next/headers';

// Access the same OTP store (in production, use Redis)
declare global {
    var otpStore: Map<string, { otp: string; data: any; expiresAt: number }> | undefined;
}

if (!global.otpStore) {
    global.otpStore = new Map();
}

export async function POST(request: NextRequest) {
    try {
        const { email, otp } = await request.json();

        // Verify OTP
        const stored = global.otpStore!.get(email);
        if (!stored) {
            return NextResponse.json(
                { error: 'OTP not found or expired' },
                { status: 400 }
            );
        }

        if (Date.now() > stored.expiresAt) {
            global.otpStore!.delete(email);
            return NextResponse.json(
                { error: 'OTP expired' },
                { status: 400 }
            );
        }

        if (stored.otp !== otp) {
            return NextResponse.json(
                { error: 'Invalid OTP' },
                { status: 400 }
            );
        }

        // Create user
        const { data } = stored;
        const passwordHash = await hashPassword(data.password);

        const user = await db.user.create({
            data: {
                email: data.email,
                passwordHash,
                role: data.role,
                isVerified: true,
                languagePref: 'en',
            },
        });

        // Create profile based on role
        if (data.role === 'PATIENT') {
            await db.patientProfile.create({
                data: {
                    userId: user.id,
                    firstName: data.firstName,
                    lastName: data.lastName,
                },
            });
        } else if (data.role === 'DOCTOR') {
            // Check if doctor approval is required
            const settings = await db.systemSettings.findFirst();
            const requiresApproval = settings?.requireDoctorApproval ?? true;

            await db.doctorProfile.create({
                data: {
                    userId: user.id,
                    firstName: data.firstName,
                    lastName: data.lastName,
                    specialty: data.specialty || '',
                    licenseNumber: data.licenseNumber || '',
                    consultationFee: data.consultationFee || 0,
                    isApproved: !requiresApproval, // Auto-approve if setting is off
                },
            });
        }

        // Clean up OTP
        global.otpStore!.delete(email);

        // Create session
        const token = signToken({
            userId: user.id,
            email: user.email,
            role: user.role,
        });

        const cookieStore = await cookies();

        // Clean up legacy cookie if it exists
        cookieStore.delete('auth-token');

        cookieStore.set('auth_token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7, // 7 days
        });

        console.log(`Created user ${user.email} with role ${user.role}`);

        return NextResponse.json({
            message: 'Account created successfully',
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
            },
        });
    } catch (error) {
        console.error('Verify OTP error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
