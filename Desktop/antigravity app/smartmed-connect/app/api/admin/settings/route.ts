// Admin Settings API
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyToken } from '@/lib/auth/jwt';
import { createAuditLog, AuditActions, getClientIP, getUserAgent } from '@/lib/auditLog';

export async function GET(request: NextRequest) {
    try {
        console.log('GET /api/admin/settings called');
        const token = request.cookies.get('auth_token')?.value;
        if (!token) {
            console.log('No token found');
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        console.log('Token verified, role:', payload?.role);

        if (!payload || payload.role !== 'ADMIN') {
            console.log('Role mismatch');
            return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
        }

        // Fetch settings or create default if not exists
        let settings = await db.systemSettings.findFirst();

        if (!settings) {
            console.log('No settings found, creating default');
            settings = await db.systemSettings.create({
                data: {
                    updatedBy: payload.userId,
                },
            });
        }

        console.log('Returning settings');
        return NextResponse.json({ settings });
    } catch (error: any) {
        console.error('Get settings error:', error);
        return NextResponse.json({ error: 'Internal server error', details: error.message }, { status: 500 });
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const token = request.cookies.get('auth_token')?.value;
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload || payload.role !== 'ADMIN') {
            return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
        }

        const body = await request.json();
        const settingsId = body.id;

        if (!settingsId) {
            return NextResponse.json({ error: 'Settings ID required' }, { status: 400 });
        }

        // Remove ID from body to prevent error
        const { id, ...updateData } = body;

        const updatedSettings = await db.systemSettings.update({
            where: { id: settingsId },
            data: {
                ...updateData,
                updatedBy: payload.userId,
            },
        });

        // Audit log the update
        await createAuditLog({
            action: AuditActions.SETTINGS_UPDATED,
            entityType: 'SystemSettings',
            entityId: settingsId,
            userId: payload.userId,
            userRole: payload.role,
            ipAddress: getClientIP(request),
            userAgent: getUserAgent(request),
            status: 'SUCCESS',
            metadata: { changes: Object.keys(updateData) },
        });

        return NextResponse.json({ settings: updatedSettings });
    } catch (error: any) {
        console.error('Update settings error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
