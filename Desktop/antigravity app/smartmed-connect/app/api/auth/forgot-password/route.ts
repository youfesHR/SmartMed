import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { sendEmail, generateOTP } from '@/lib/email';

export async function POST(request: NextRequest) {
    try {
        const { email } = await request.json();

        if (!email) {
            return NextResponse.json({ error: 'Email is required' }, { status: 400 });
        }

        // Check if user exists
        const user = await db.user.findUnique({
            where: { email },
            include: {
                patientProfile: true,
                doctorProfile: true,
            },
        });

        if (!user) {
            // Don't reveal if user exists or not for security
            return NextResponse.json({ message: 'If the email exists, a verification code has been sent' });
        }

        // Generate OTP
        const otp = generateOTP();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        // Delete any existing unused password-reset OTPs for this email
        await db.otp.deleteMany({
            where: {
                email,
                type: 'password-reset',
                used: false,
            },
        });

        // Create new OTP
        await db.otp.create({
            data: {
                email,
                code: otp,
                type: 'password-reset',
                expiresAt,
            },
        });

        // Get user name
        const userName = user.patientProfile?.firstName || user.doctorProfile?.firstName || email.split('@')[0];

        // Send email via EmailJS
        const emailResult = await sendEmail({
            to: email,
            subject: 'Password Reset - SmartMed Connect',
            otp,
            userName,
            type: 'reset',
        });

        // Log OTP for development/testing
        console.log('='.repeat(60));
        console.log('🔐 PASSWORD RESET OTP');
        console.log('='.repeat(60));
        console.log(`Email: ${email}`);
        console.log(`OTP Code: ${otp}`);
        console.log(`Expires: ${expiresAt.toLocaleString()}`);
        console.log(`Email sent: ${emailResult.success}`);
        if (!emailResult.success) {
            console.error('Email error:', emailResult.error);
        }
        console.log('='.repeat(60));

        return NextResponse.json({
            message: 'If the email exists, a verification code has been sent',
            // Show OTP in development mode for testing
            otp: process.env.NODE_ENV === 'development' ? otp : undefined
        });
    } catch (error: any) {
        console.error('Forgot password error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
