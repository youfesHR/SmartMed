import { db } from '@/lib/db';

// --- Helper: Find User by Name ---
async function findUserByName(name: string, role: 'DOCTOR' | 'PATIENT', currentUserId: string) {
    if (!name) return null;

    // Normalize search term: remove "dr.", "dr ", "doctor " and extra spaces
    const cleanName = name.toLowerCase()
        .replace(/^dr\.?\s+/, '')
        .replace(/^doctor\s+/, '')
        .trim();

    if (role === 'PATIENT') {
        // Doctor looking for a patient
        const doctorProfile = await db.doctorProfile.findUnique({
            where: { userId: currentUserId },
            include: {
                accessRequests: {
                    where: { status: 'APPROVED' },
                    include: { patient: { include: { user: true } } }
                }
            }
        });

        if (!doctorProfile) return null;

        const patient = doctorProfile.accessRequests.find(req => {
            const fullName = `${req.patient.firstName} ${req.patient.lastName}`.toLowerCase();
            return fullName.includes(cleanName) || cleanName.includes(fullName);
        });

        return patient ? { id: patient.patient.id, userId: patient.patient.userId, name: `${patient.patient.firstName} ${patient.patient.lastName}` } : null;
    }

    if (role === 'DOCTOR') {
        // Patient looking for a doctor
        const doctors = await db.doctorProfile.findMany({ include: { user: true } });

        const doctor = doctors.find(d => {
            const fullName = `${d.firstName} ${d.lastName}`.toLowerCase();
            // Check if either string contains the other to handle partial matches
            return fullName.includes(cleanName) || cleanName.includes(fullName);
        });

        return doctor ? { id: doctor.id, userId: doctor.userId, name: `${doctor.firstName} ${doctor.lastName}` } : null;
    }

    return null;
}

// --- DOCTOR TOOLS ---

export async function createPrescriptionTool(doctorId: string, patientName: string, diagnosis: string, medications: any[]) {
    try {
        if (!patientName || !diagnosis || !medications) return { error: "Missing required arguments." };

        const doctor = await db.user.findUnique({ where: { id: doctorId }, include: { doctorProfile: true } });
        if (!doctor?.doctorProfile) return { error: "Doctor profile not found" };

        const patient = await findUserByName(patientName, 'PATIENT', doctorId);
        if (!patient) return { error: `Patient "${patientName}" not found in your approved list.` };

        const prescription = await db.prescription.create({
            data: {
                doctorId: doctor.doctorProfile.id,
                patientId: patient.id,
                diagnosis,
                medications: {
                    create: medications.map(m => ({
                        medicationName: m.name,
                        dosage: m.dosage,
                        frequency: m.frequency,
                        duration: m.duration,
                        instructions: m.instructions
                    }))
                }
            }
        });
        return { success: true, message: `Prescription created for ${patient.name}`, id: prescription.id };
    } catch (e) {
        console.error(e);
        return { error: "Failed to create prescription in database." };
    }
}

export async function sendMessageTool(senderId: string, recipientName: string, content: string, senderRole: 'DOCTOR' | 'PATIENT') {
    try {
        if (!recipientName || !content) return { error: "Missing required arguments." };

        const targetRole = senderRole === 'DOCTOR' ? 'PATIENT' : 'DOCTOR';
        const recipient = await findUserByName(recipientName, targetRole, senderId);

        if (!recipient) return { error: `User "${recipientName}" not found.` };

        // DIRECT MESSAGE CREATION (No Conversation model in schema)
        await db.message.create({
            data: {
                senderId: senderId,
                receiverId: recipient.userId,
                content: content
            }
        });

        return { success: true, message: `Message sent to ${recipient.name}` };
    } catch (e) {
        console.error(e);
        return { error: "Failed to send message." };
    }
}

export async function manageAccessRequestTool(doctorId: string, patientName: string, action: 'approve' | 'reject') {
    try {
        if (!patientName || !action) return { error: "Missing required arguments." };

        const doctor = await db.user.findUnique({ where: { id: doctorId }, include: { doctorProfile: true } });
        if (!doctor?.doctorProfile) return { error: "Doctor profile not found" };

        // We need to find pending requests, not approved users
        const requests = await db.accessRequest.findMany({
            where: { doctorId: doctor.doctorProfile.id, status: 'PENDING' },
            include: { patient: true }
        });

        const normalizedSearch = patientName.toLowerCase();
        const request = requests.find(req => {
            const fullName = `${req.patient.firstName} ${req.patient.lastName}`.toLowerCase();
            return fullName.includes(normalizedSearch);
        });

        if (!request) return { error: `No pending access request found for "${patientName}".` };

        await db.accessRequest.update({
            where: { id: request.id },
            data: { status: action === 'approve' ? 'APPROVED' : 'REJECTED' }
        });
        return { success: true, message: `Access request for ${request.patient.firstName} ${request.patient.lastName} was ${action}d.` };
    } catch (e) {
        return { error: "Failed to update access request." };
    }
}

// --- PATIENT TOOLS ---

export async function bookAppointmentTool(patientId: string, doctorName: string, date: string, reason: string) {
    try {
        if (!doctorName || !date || !reason) return { error: "Missing required arguments." };

        const patient = await db.user.findUnique({ where: { id: patientId }, include: { patientProfile: true } });

        // Auto-create profile for ADMINs to allow testing
        if (!patient?.patientProfile) {
            if (patient?.role === 'ADMIN') {
                await db.patientProfile.create({
                    data: {
                        userId: patientId,
                        firstName: "Admin",
                        lastName: "User",
                        isProfileComplete: true
                    }
                });
                // Re-fetch to get the profile
                const updatedPatient = await db.user.findUnique({ where: { id: patientId }, include: { patientProfile: true } });
                if (!updatedPatient?.patientProfile) return { error: "Failed to auto-create Admin profile." };
                // Use the updated patient object
                Object.assign(patient, updatedPatient);
            } else {
                return { error: "Patient profile not found" };
            }
        }

        const doctor = await findUserByName(doctorName, 'DOCTOR', patientId);
        if (!doctor) return { error: `Doctor "${doctorName}" not found.` };

        if (!patient.patientProfile) return { error: "Patient profile is missing." };

        await db.appointment.create({
            data: {
                patientId: patient.patientProfile.id,
                doctorId: doctor.id, // This is the profile ID from findUserByName
                date: new Date(date),
                status: 'PENDING',
                type: 'ONLINE', // Default to online for now
                notes: reason
            }
        });
        return { success: true, message: `Appointment request sent to Dr. ${doctorName} for ${date}.` };
    } catch (e) {
        console.error("Booking error:", e);
        return { error: "Failed to book appointment. Please check the date format." };
    }
}

export async function searchDoctorsTool(query?: string, specialty?: string) {
    try {
        const whereClause: any = { isApproved: true };

        if (specialty) {
            whereClause.specialty = { contains: specialty };
        }

        let doctors = await db.doctorProfile.findMany({
            where: whereClause,
            take: 10,
            select: {
                id: true,
                firstName: true,
                lastName: true,
                specialty: true,
                consultationFee: true
            }
        });

        if (query) {
            const lowerQuery = query.toLowerCase();
            doctors = doctors.filter(d =>
                `${d.firstName} ${d.lastName}`.toLowerCase().includes(lowerQuery) ||
                d.specialty.toLowerCase().includes(lowerQuery)
            );
        }

        if (doctors.length === 0) return { message: "No doctors found matching criteria." };

        return doctors.map(d => ({
            name: `Dr. ${d.firstName} ${d.lastName}`,
            specialty: d.specialty,
            fee: d.consultationFee
        }));
    } catch (e) {
        console.error(e);
        return { error: "Failed to search doctors." };
    }
}

export async function requestDoctorAccessTool(patientId: string, doctorName: string) {
    try {
        if (!doctorName) return { error: "Doctor name is required." };

        const patient = await db.user.findUnique({ where: { id: patientId }, include: { patientProfile: true } });

        // Auto-create profile handling for ADMIN (copied from bookAppointment)
        if (!patient?.patientProfile) {
            if (patient?.role === 'ADMIN') {
                // Create dummy profile just for the action context
                // In a real scenario we'd reuse the logic, but here assume if they are asking access they imply they want to be a patient
                await db.patientProfile.create({
                    data: {
                        userId: patientId,
                        firstName: "Admin",
                        lastName: "User",
                        isProfileComplete: true
                    }
                });
                const updated = await db.user.findUnique({ where: { id: patientId }, include: { patientProfile: true } });
                if (updated?.patientProfile) Object.assign(patient, updated);
            } else {
                return { error: "Patient profile not found." };
            }
        }

        if (!patient!.patientProfile) return { error: "Patient profile missing." };

        // For `requestDoctorAccessTool`, we need to find ANY doctor, not just connected ones.
        // `findUserByName` with 'DOCTOR' role searches ALL doctors.
        const doctor = await findUserByName(doctorName, 'DOCTOR', patientId);

        if (!doctor) return { error: `Doctor "${doctorName}" not found.` };

        const existing = await db.accessRequest.findUnique({
            where: {
                patientId_doctorId: {
                    patientId: patient!.patientProfile!.id,
                    doctorId: doctor.id
                }
            }
        });

        if (existing) {
            return { message: `You already have a connection request with Dr. ${doctorName} (Status: ${existing.status}).` };
        }

        await db.accessRequest.create({
            data: {
                patientId: patient!.patientProfile!.id,
                doctorId: doctor.id
            }
        });

        return { success: true, message: `Access request sent to Dr. ${doctorName}.` };
    } catch (e) {
        console.error(e);
        return { error: "Failed to send access request." };
    }
}
