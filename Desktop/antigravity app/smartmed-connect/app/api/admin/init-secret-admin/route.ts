import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import bcrypt from 'bcryptjs';

/**
 * Hidden admin initialization endpoint
 * Access: GET /api/admin/init-secret-admin
 * This creates a default admin account if none exists
 */
export async function GET(request: NextRequest) {
    try {
        // Check if any admin exists
        const existingAdmin = await db.user.findFirst({
            where: { role: 'ADMIN' },
        });

        if (existingAdmin) {
            return NextResponse.json({
                message: 'Admin already exists',
                hint: 'Use existing admin credentials'
            }, { status: 200 });
        }

        // Create default admin account
        const email = 'admin@smartmed.local';
        const password = 'SmartMed2025!Admin';
        const passwordHash = await bcrypt.hash(password, 10);

        const admin = await db.user.create({
            data: {
                email,
                passwordHash,
                role: 'ADMIN',
                isVerified: true,
                adminProfile: {
                    create: {
                        firstName: 'System',
                        lastName: 'Administrator',
                        isSuperAdmin: true,
                    },
                },
            },
            include: {
                adminProfile: true,
            },
        });

        return NextResponse.json({
            success: true,
            message: 'Admin account created successfully',
            credentials: {
                email,
                password,
                note: 'Please change these credentials after first login'
            },
            admin: {
                id: admin.id,
                email: admin.email,
                role: admin.role,
                name: `${admin.adminProfile?.firstName} ${admin.adminProfile?.lastName}`,
                isSuperAdmin: admin.adminProfile?.isSuperAdmin,
            }
        });

    } catch (error: any) {
        console.error('Admin init error:', error);
        return NextResponse.json({
            error: 'Failed to initialize admin',
            details: error.message
        }, { status: 500 });
    }
}
