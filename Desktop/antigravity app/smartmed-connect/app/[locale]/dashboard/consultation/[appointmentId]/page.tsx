import { notFound, redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { verifyToken } from '@/lib/auth/jwt';
import { cookies } from 'next/headers';
import PeerVideoRoom from '@/components/PeerVideoRoom';

interface PageProps {
    params: Promise<{
        appointmentId: string;
        locale: string;
    }>;
}

export default async function ConsultationPage({ params }: PageProps) {
    const { appointmentId } = await params;

    const cookieStore = await cookies();
    const token = cookieStore.get('auth_token')?.value || cookieStore.get('auth-token')?.value;

    if (!token) {
        redirect('/login');
    }

    const payload = await verifyToken(token);
    if (!payload) {
        redirect('/login');
    }

    const appointment = await db.appointment.findUnique({
        where: { id: appointmentId },
        include: {
            doctor: { include: { user: true } },
            patient: { include: { user: true } }
        }
    });

    if (!appointment) {
        notFound();
    }

    // Verify participant
    const isDoctor = payload.role === 'DOCTOR' && appointment.doctor.userId === payload.userId;
    const isPatient = payload.role === 'PATIENT' && appointment.patient.userId === payload.userId;

    if (!isDoctor && !isPatient) {
        redirect('/dashboard'); // Unauthorized access to this appointment
    }

    // Determine user display name for the call
    let displayName = "User";

    if (isDoctor) {
        displayName = `Dr. ${appointment.doctor.firstName} ${appointment.doctor.lastName}`;
    } else {
        displayName = `${appointment.patient.firstName} ${appointment.patient.lastName}`;
    }

    return (
        <div className="flex min-h-screen flex-col bg-gray-50 p-4 md:p-8">
            <div className="mb-6 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Online Consultation</h1>
                    <p className="text-gray-600">
                        {isDoctor
                            ? `Patient: ${appointment.patient.firstName} ${appointment.patient.lastName}`
                            : `Dr. ${appointment.doctor.firstName} ${appointment.doctor.lastName}`}
                    </p>
                </div>
                <div className="flex items-center gap-2 rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-700">
                    <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse"></div>
                    P2P Encrypted Connection
                </div>
            </div>

            <PeerVideoRoom
                appointmentId={appointment.id}
                isDoctor={isDoctor}
                userName={displayName}
            />
        </div>
    );
}
