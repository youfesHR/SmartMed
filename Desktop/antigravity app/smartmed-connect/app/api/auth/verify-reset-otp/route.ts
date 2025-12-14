import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
    try {
        const { email, code } = await request.json();

        if (!email || !code) {
            return NextResponse.json({ error: 'Email and code are required' }, { status: 400 });
        }

        // Find the OTP
        const otp = await db.otp.findFirst({
            where: {
                email,
                code,
                type: 'password-reset',
                used: false,
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        if (!otp) {
            return NextResponse.json({ error: 'Invalid verification code' }, { status: 400 });
        }

        // Check if expired
        if (new Date() > otp.expiresAt) {
            return NextResponse.json({ error: 'Verification code has expired' }, { status: 400 });
        }

        // Mark as used
        await db.otp.update({
            where: { id: otp.id },
            data: { used: true },
        });

        // Generate a reset token (valid for 15 minutes)
        const resetToken = Buffer.from(`${email}:${Date.now()}`).toString('base64');

        return NextResponse.json({
            message: 'Code verified successfully',
            resetToken,
        });
    } catch (error: any) {
        console.error('Verify OTP error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
