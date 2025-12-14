const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testDelete() {
    try {
        // 1. Create a dummy connection
        const doctor = await prisma.doctorProfile.findFirst();
        const patient = await prisma.patientProfile.findFirst();

        if (!doctor || !patient) {
            console.log('Need both a doctor and patient to test.');
            return;
        }

        console.log(`Creating test connection between Dr. ${doctor.lastName} and Patient ${patient.lastName}`);

        // Check if exists first
        const existing = await prisma.accessRequest.findUnique({
            where: {
                patientId_doctorId: {
                    patientId: patient.id,
                    doctorId: doctor.id
                }
            }
        });

        if (existing) {
            await prisma.accessRequest.delete({
                where: { id: existing.id }
            });
            console.log('Cleaned up existing connection.');
        }

        const created = await prisma.accessRequest.create({
            data: {
                patientId: patient.id,
                doctorId: doctor.id,
                status: 'APPROVED'
            }
        });
        console.log('Created connection ID:', created.id);

        // 2. Simulate DELETE API logic
        console.log('Attempting to delete...');
        const deleted = await prisma.accessRequest.delete({
            where: { id: created.id }
        });
        console.log('Successfully deleted connection:', deleted.id);

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await prisma.$disconnect();
    }
}

testDelete();
