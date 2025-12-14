import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyToken } from '@/lib/auth/jwt';

// GET - Fetch templates (system + doctor's custom)
export async function GET(req: NextRequest) {
    try {
        const token = req.cookies.get('auth_token')?.value || req.cookies.get('auth-token')?.value;
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload) {
            return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
        }

        const user = await db.user.findUnique({
            where: { id: payload.userId },
            include: { doctorProfile: true },
        });

        if (!user || user.role !== 'DOCTOR' || !user.doctorProfile) {
            return NextResponse.json({ error: 'Only doctors can access templates' }, { status: 403 });
        }

        // Fetch system templates and doctor's custom templates
        const templates = await db.prescriptionTemplate.findMany({
            where: {
                OR: [
                    { isSystem: true },
                    { doctorId: user.doctorProfile.id },
                ],
            },
            include: {
                medications: true,
            },
            orderBy: [
                { isSystem: 'desc' }, // System templates first
                { createdAt: 'desc' },
            ],
        });

        return NextResponse.json({ templates });
    } catch (error) {
        console.error('Fetch templates error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// POST - Create custom template (Doctor only)
export async function POST(req: NextRequest) {
    try {
        const token = req.cookies.get('auth_token')?.value || req.cookies.get('auth-token')?.value;
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload) {
            return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
        }

        const user = await db.user.findUnique({
            where: { id: payload.userId },
            include: { doctorProfile: true },
        });

        if (!user || user.role !== 'DOCTOR' || !user.doctorProfile) {
            return NextResponse.json({ error: 'Only doctors can create templates' }, { status: 403 });
        }

        const body = await req.json();
        const { name, description, diagnosis, medications } = body;

        if (!name || !medications || medications.length === 0) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        const template = await db.prescriptionTemplate.create({
            data: {
                name,
                description: description || null,
                diagnosis: diagnosis || null,
                doctorId: user.doctorProfile.id,
                isSystem: false,
                medications: {
                    create: medications.map((med: any) => ({
                        medicationName: med.medicationName,
                        dosage: med.dosage,
                        frequency: med.frequency,
                        duration: med.duration,
                        instructions: med.instructions || null,
                    })),
                },
            },
            include: {
                medications: true,
            },
        });

        return NextResponse.json({ template }, { status: 201 });
    } catch (error) {
        console.error('Create template error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// DELETE - Delete custom template (Doctor only)
export async function DELETE(req: NextRequest) {
    try {
        const token = req.cookies.get('auth_token')?.value || req.cookies.get('auth-token')?.value;
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload) {
            return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
        }

        const user = await db.user.findUnique({
            where: { id: payload.userId },
            include: { doctorProfile: true },
        });

        if (!user || user.role !== 'DOCTOR' || !user.doctorProfile) {
            return NextResponse.json({ error: 'Only doctors can delete templates' }, { status: 403 });
        }

        const { searchParams } = new URL(req.url);
        const templateId = searchParams.get('id');

        if (!templateId) {
            return NextResponse.json({ error: 'Template ID required' }, { status: 400 });
        }

        // Verify template belongs to doctor and is not a system template
        const template = await db.prescriptionTemplate.findUnique({
            where: { id: templateId },
        });

        if (!template) {
            return NextResponse.json({ error: 'Template not found' }, { status: 404 });
        }

        if (template.isSystem) {
            return NextResponse.json({ error: 'Cannot delete system templates' }, { status: 403 });
        }

        if (template.doctorId !== user.doctorProfile.id) {
            return NextResponse.json({ error: 'Unauthorized to delete this template' }, { status: 403 });
        }

        await db.prescriptionTemplate.delete({
            where: { id: templateId },
        });

        return NextResponse.json({ message: 'Template deleted successfully' });
    } catch (error) {
        console.error('Delete template error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
