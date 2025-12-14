import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyToken } from '@/lib/auth/jwt';
import { cookies } from 'next/headers';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
    try {
        console.log('Upload recording endpoint hit');

        const cookieStore = await cookies();
        const token = cookieStore.get('auth_token')?.value || cookieStore.get('auth-token')?.value;

        if (!token) {
            console.error('No token found');
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload || payload.role !== 'DOCTOR') {
            console.error('Invalid token or not a doctor');
            return NextResponse.json({ error: 'Only doctors can upload recordings' }, { status: 403 });
        }

        console.log('Parsing form data...');
        const formData = await request.formData();
        const videoFile = formData.get('video') as File;
        const appointmentId = formData.get('appointmentId') as string;
        const duration = formData.get('duration') as string;
        const consentGiven = formData.get('consentGiven') === 'true';

        console.log('Form data:', {
            hasVideo: !!videoFile,
            appointmentId,
            duration,
            consentGiven,
            videoSize: videoFile?.size
        });

        if (!videoFile || !appointmentId) {
            console.error('Missing required fields');
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        // Verify appointment and doctor authorization
        console.log('Verifying appointment...');
        const appointment = await db.appointment.findUnique({
            where: { id: appointmentId },
            include: { doctor: true, patient: true }
        });

        if (!appointment) {
            console.error('Appointment not found');
            return NextResponse.json({ error: 'Appointment not found' }, { status: 404 });
        }

        if (appointment.doctor.userId !== payload.userId) {
            console.error('Unauthorized doctor');
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        }

        // Ensure recordings directory exists
        const recordingsDir = join(process.cwd(), 'public', 'recordings');
        if (!existsSync(recordingsDir)) {
            console.log('Creating recordings directory...');
            await mkdir(recordingsDir, { recursive: true });
        }

        // Generate unique filename
        const timestamp = Date.now();
        const fileName = `consultation-${appointmentId}-${timestamp}.webm`;
        const filePath = join(recordingsDir, fileName);

        console.log('Saving file to:', filePath);

        // Convert File to Buffer and save
        const bytes = await videoFile.arrayBuffer();
        const buffer = Buffer.from(bytes);
        await writeFile(filePath, buffer);

        console.log('File saved successfully, size:', buffer.length);

        // Create database record
        console.log('Creating database record...');
        const recording = await db.consultationRecording.create({
            data: {
                appointmentId,
                patientId: appointment.patientId,
                doctorId: appointment.doctorId,
                filePath: `/recordings/${fileName}`,
                fileName,
                fileSize: buffer.length,
                duration: duration ? parseInt(duration) : null,
                mimeType: videoFile.type || 'video/webm',
                consentGiven
            }
        });

        console.log('Recording saved to database:', recording.id);

        // Update appointment status to COMPLETED
        await db.appointment.update({
            where: { id: appointmentId },
            data: { status: 'COMPLETED' }
        });

        console.log('Upload complete!');

        return NextResponse.json({
            success: true,
            recording: {
                id: recording.id,
                filePath: recording.filePath,
                fileName: recording.fileName,
                fileSize: recording.fileSize
            }
        });

    } catch (error: any) {
        console.error('Recording upload error:', error);
        console.error('Error stack:', error.stack);
        return NextResponse.json({
            error: 'Upload failed',
            details: error.message
        }, { status: 500 });
    }
}
