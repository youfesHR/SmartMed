import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const {
            nationality,
            phone,
            dob,
            gender,
            profilePicture,
            chatbotSettings,
        } = body;

        // Update profile based on role
        if (session.role === 'PATIENT') {
            await db.patientProfile.update({
                where: { userId: session.userId },
                data: {
                    nationality,
                    phone,
                    dob: dob ? new Date(dob) : undefined,
                    gender,
                    profilePicture,
                    isProfileComplete: true,
                },
            });
        } else if (session.role === 'DOCTOR') {
            await db.doctorProfile.update({
                where: { userId: session.userId },
                data: {
                    nationality,
                    profilePicture,
                    isProfileComplete: true,
                },
            });
        }

        // Create or update chatbot settings
        await db.chatbotSettings.upsert({
            where: { userId: session.userId },
            create: {
                userId: session.userId,
                tone: chatbotSettings.tone,
                responseLength: chatbotSettings.responseLength,
                language: chatbotSettings.language,
                voiceEnabled: chatbotSettings.voiceEnabled,
                medicalTerms: chatbotSettings.medicalTerms,
            },
            update: {
                tone: chatbotSettings.tone,
                responseLength: chatbotSettings.responseLength,
                language: chatbotSettings.language,
                voiceEnabled: chatbotSettings.voiceEnabled,
                medicalTerms: chatbotSettings.medicalTerms,
            },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Profile completion error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
