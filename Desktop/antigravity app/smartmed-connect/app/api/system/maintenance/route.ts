import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyToken } from '@/lib/auth/jwt';

export async function GET(request: NextRequest) {
    try {
        const settings = await db.systemSettings.findFirst();

        // Check if maintenance mode is enabled
        if (!settings || !settings.maintenanceMode) {
            return NextResponse.json({ maintenanceMode: false });
        }

        // Check if user is admin
        const token = request.cookies.get('auth_token')?.value;

        if (!token) {
            return NextResponse.json({ maintenanceMode: true, shouldLogout: true });
        }

        try {
            const payload = await verifyToken(token);

            // Admins can bypass maintenance mode
            if (payload.role === 'ADMIN') {
                return NextResponse.json({ maintenanceMode: false, isAdmin: true });
            }

            // Non-admin users should be logged out
            return NextResponse.json({ maintenanceMode: true, shouldLogout: true });
        } catch (error) {
            // Invalid token
            return NextResponse.json({ maintenanceMode: true, shouldLogout: true });
        }
    } catch (error) {
        console.error('Maintenance check error:', error);
        return NextResponse.json({ maintenanceMode: false, error: true });
    }
}
