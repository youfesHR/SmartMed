import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashPassword } from '@/lib/auth/password';
import { sendEmail } from '@/lib/email';

export async function POST(request: NextRequest) {
    try {
        const { resetToken, newPassword } = await request.json();

        if (!resetToken || !newPassword) {
            return NextResponse.json({ error: 'Reset token and new password are required' }, { status: 400 });
        }

        // Validate password strength
        if (newPassword.length < 8) {
            return NextResponse.json({ error: 'Password must be at least 8 characters long' }, { status: 400 });
        }

        // Decode reset token
        let email: string;
        let timestamp: number;
        try {
            const decoded = Buffer.from(resetToken, 'base64').toString('utf-8');
            [email, timestamp] = decoded.split(':');
            timestamp = parseInt(timestamp);
        } catch {
            return NextResponse.json({ error: 'Invalid reset token' }, { status: 400 });
        }

        // Check if token is expired (15 minutes)
        if (Date.now() - timestamp > 15 * 60 * 1000) {
            return NextResponse.json({ error: 'Reset token has expired' }, { status: 400 });
        }

        // Find user
        const user = await db.user.findUnique({
            where: { email },
            include: {
                patientProfile: true,
                doctorProfile: true,
            },
        });

        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        // Hash new password
        const passwordHash = await hashPassword(newPassword);

        // Update password
        await db.user.update({
            where: { id: user.id },
            data: { passwordHash },
        });

        // Get user name
        const userName = user.patientProfile?.firstName || user.doctorProfile?.firstName || email.split('@')[0];

        // Send confirmation email via EmailJS
        await sendEmail({
            to: email,
            subject: 'Password Changed Successfully - SmartMed Connect',
            userName,
            type: 'confirm',
        });

        return NextResponse.json({ message: 'Password reset successfully' });
    } catch (error: any) {
        console.error('Reset password error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
