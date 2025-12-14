import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function debugAllDoctors() {
    try {
        console.log('Fetching all doctors...');
        const doctors = await prisma.doctorProfile.findMany({
            include: {
                user: true,
                accessRequests: {
                    include: {
                        patient: true
                    }
                }
            }
        });

        console.log(`Found ${doctors.length} doctors.`);

        doctors.forEach(doc => {
            console.log(`\nDoctor: ${doc.firstName} ${doc.lastName} (${doc.user.email})`);
            console.log(`Total Access Requests: ${doc.accessRequests.length}`);

            const approved = doc.accessRequests.filter(req => req.status === 'APPROVED');
            console.log(`Approved Requests: ${approved.length}`);

            approved.forEach(req => {
                console.log(`  - Patient: ${req.patient.firstName} ${req.patient.lastName} (Status: ${req.status})`);
            });

            const pending = doc.accessRequests.filter(req => req.status === 'PENDING');
            console.log(`Pending Requests: ${pending.length}`);
        });

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await prisma.$disconnect();
    }
}

debugAllDoctors();
