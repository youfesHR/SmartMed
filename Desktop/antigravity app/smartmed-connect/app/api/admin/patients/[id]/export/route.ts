import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyToken } from '@/lib/auth/jwt';
import { createAuditLog, AuditActions, getClientIP, getUserAgent } from '@/lib/auditLog';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const token = request.cookies.get('auth_token')?.value;
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload || payload.role !== 'ADMIN') {
            return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
        }

        const { id: patientId } = await params;

        // Fetch comprehensive patient data
        const patient = await db.patientProfile.findUnique({
            where: { id: patientId },
            include: {
                user: {
                    select: {
                        email: true,
                        createdAt: true,
                    },
                },
                medicalRecords: {
                    include: {
                        doctor: true
                    }
                },
                prescriptions: {
                    include: {
                        medications: true,
                        doctor: true
                    },
                },
                appointments: {
                    include: {
                        doctor: true
                    }
                },
            },
        });

        if (!patient) {
            return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
        }

        // Collect unique doctors for Practitioner resources
        const doctorsMap = new Map<string, any>();
        patient.medicalRecords.forEach(r => {
            if (r.doctor) doctorsMap.set(r.doctor.id, r.doctor);
        });
        patient.prescriptions.forEach(p => {
            if (p.doctor) doctorsMap.set(p.doctor.id, p.doctor);
        });
        patient.appointments.forEach(a => {
            if (a.doctor) doctorsMap.set(a.doctor.id, a.doctor);
        });

        // Construct FHIR Bundle
        const bundle = {
            resourceType: 'Bundle',
            type: 'collection',
            timestamp: new Date().toISOString(),
            entry: [
                // Practitioner Resources (Doctors)
                ...Array.from(doctorsMap.values()).map(doctor => ({
                    resource: {
                        resourceType: 'Practitioner',
                        id: doctor.id,
                        identifier: [
                            {
                                system: 'http://smartmed.local/license',
                                value: doctor.licenseNumber
                            }
                        ],
                        name: [
                            {
                                family: doctor.lastName,
                                given: [doctor.firstName],
                                prefix: ['Dr.']
                            },
                        ],
                        qualification: [
                            {
                                code: {
                                    text: doctor.specialty
                                }
                            }
                        ]
                    },
                })),
                // Patient Resource
                {
                    resource: {
                        resourceType: 'Patient',
                        id: patient.id,
                        name: [
                            {
                                family: patient.lastName,
                                given: [patient.firstName],
                            },
                        ],
                        telecom: [
                            {
                                system: 'email',
                                value: patient.user.email,
                            },
                            {
                                system: 'phone',
                                value: patient.phone,
                            },
                        ],
                        gender: patient.gender,
                        birthDate: patient.dob ? patient.dob.toISOString().split('T')[0] : null,
                        address: [
                            {
                                text: patient.address,
                            },
                        ],
                    },
                },
                // Medical Records (as DocumentReference or Observation)
                ...patient.medicalRecords.map(record => ({
                    resource: {
                        resourceType: 'DocumentReference',
                        id: record.id,
                        subject: { reference: `Patient/${patient.id}` },
                        author: record.doctor ? [{ reference: `Practitioner/${record.doctor.id}` }] : [],
                        description: record.description,
                        status: 'current',
                        content: [
                            {
                                attachment: {
                                    url: record.fileUrl,
                                    title: record.description
                                }
                            }
                        ],
                        date: record.createdAt.toISOString(),
                    }
                })),
                // Prescriptions (MedicationRequest)
                ...patient.prescriptions.map(prescription => ({
                    resource: {
                        resourceType: 'MedicationRequest',
                        id: prescription.id,
                        status: 'active',
                        intent: 'order',
                        subject: { reference: `Patient/${patient.id}` },
                        requester: { reference: `Practitioner/${prescription.doctor.id}` },
                        medicationCodeableConcept: {
                            text: prescription.medications.map(m => m.medicationName).join(', ')
                        },
                        authoredOn: prescription.createdAt.toISOString(),
                        dosageInstruction: prescription.medications.map(m => ({
                            text: `${m.dosage} - ${m.frequency} for ${m.duration}`
                        }))
                    }
                })),
                // Appointments
                ...patient.appointments.map(appointment => ({
                    resource: {
                        resourceType: 'Appointment',
                        id: appointment.id,
                        status: mapAppointmentStatus(appointment.status),
                        description: appointment.notes || 'Consultation',
                        start: appointment.date.toISOString(),
                        end: new Date(appointment.date.getTime() + 30 * 60000).toISOString(),
                        participant: [
                            {
                                actor: { reference: `Patient/${patient.id}` },
                                status: 'accepted'
                            },
                            {
                                actor: { reference: `Practitioner/${appointment.doctor.id}` },
                                status: 'accepted'
                            }
                        ]
                    }
                }))
            ],
        };

        // Audit log the export
        await createAuditLog({
            action: AuditActions.COMPLIANCE_EXPORT,
            entityType: 'Patient',
            entityId: patient.id,
            userId: payload.userId,
            userRole: payload.role,
            ipAddress: getClientIP(request),
            userAgent: getUserAgent(request),
            status: 'SUCCESS',
            metadata: { patientName: `${patient.firstName} ${patient.lastName}` },
        });

        const filename = `patient-export-${patient.lastName.toLowerCase()}-${new Date().toISOString().split('T')[0]}.json`;

        return NextResponse.json(bundle, {
            headers: {
                'Content-Type': 'application/json',
                'Content-Disposition': `attachment; filename="${filename}"`,
            },
        });

    } catch (error: any) {
        console.error('Patient export error:', error);
        return NextResponse.json({ error: 'Internal server error', details: error.message }, { status: 500 });
    }
}

function mapAppointmentStatus(status: string): string {
    const statusMap: Record<string, string> = {
        'SCHEDULED': 'booked',
        'COMPLETED': 'fulfilled',
        'CANCELLED': 'cancelled',
        'PENDING': 'proposed'
    };
    return statusMap[status] || 'booked';
}
