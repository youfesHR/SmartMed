import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkAccessRequests() {
    try {
        console.log('Checking Access Requests...');
        const requests = await prisma.accessRequest.findMany({
            include: {
                doctor: {
                    include: { user: true }
                },
                patient: {
                    include: { user: true }
                }
            }
        });

        console.log(`Found ${requests.length} access requests.`);
        requests.forEach(req => {
            console.log(`- ID: ${req.id}`);
            console.log(`  Doctor: ${req.doctor.user.firstName} ${req.doctor.user.lastName} (${req.doctor.user.email})`);
            console.log(`  Patient: ${req.patient.user.firstName} ${req.patient.user.lastName} (${req.patient.user.email})`);
            console.log(`  Status: ${req.status}`);
        });

        if (requests.length === 0) {
            console.log('No access requests found. This explains why the patient list is empty.');
            console.log('You need to log in as a patient and request access to a doctor, or seed some data.');
        }

    } catch (error) {
        console.error('Error checking access requests:', error);
    } finally {
        await prisma.$disconnect();
    }
}

checkAccessRequests();
