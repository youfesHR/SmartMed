import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const settings = await db.chatbotSettings.findUnique({
            where: { userId: session.userId },
        });

        if (!settings) {
            // Return default settings
            return NextResponse.json({
                tone: 'friendly',
                responseLength: 'medium',
                language: 'en',
                voiceEnabled: true,
                autoGreeting: true,
                medicalTerms: false,
            });
        }

        return NextResponse.json(settings);
    } catch (error) {
        console.error('Get chatbot settings error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();

        const settings = await db.chatbotSettings.upsert({
            where: { userId: session.userId },
            create: {
                userId: session.userId,
                ...body,
            },
            update: body,
        });

        return NextResponse.json({ success: true, settings });
    } catch (error) {
        console.error('Update chatbot settings error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
