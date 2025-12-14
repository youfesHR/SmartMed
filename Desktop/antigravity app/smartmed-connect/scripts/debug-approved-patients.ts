import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function debugApprovedPatients() {
    try {
        console.log('Finding a doctor...');
        const doctorUser = await prisma.user.findFirst({
            where: { role: 'DOCTOR' },
            include: { doctorProfile: true }
        });

        if (!doctorUser || !doctorUser.doctorProfile) {
            console.log('No doctor found.');
            return;
        }

        console.log(`Found doctor: ${doctorUser.email} (Profile ID: ${doctorUser.doctorProfile.id})`);

        console.log('Fetching approved access requests...');
        const approvedRequests = await prisma.accessRequest.findMany({
            where: {
                doctorId: doctorUser.doctorProfile.id,
                status: 'APPROVED',
            },
            include: {
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        });

        console.log(`Found ${approvedRequests.length} approved requests.`);
        approvedRequests.forEach(req => {
            console.log(`- Patient: ${req.patient.firstName} ${req.patient.lastName} (ID: ${req.patient.id})`);
        });

        const patients = approvedRequests.map(req => req.patient);
        console.log('Mapped patients:', JSON.stringify(patients, null, 2));

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await prisma.$disconnect();
    }
}

debugApprovedPatients();
