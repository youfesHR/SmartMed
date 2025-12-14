const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkData() {
    try {
        const doctors = await prisma.doctorProfile.count();
        const patients = await prisma.patientProfile.count();
        const connections = await prisma.accessRequest.count();

        console.log('--- Database Stats ---');
        console.log(`Doctors: ${doctors}`);
        console.log(`Patients: ${patients}`);
        console.log(`Connections (AccessRequests): ${connections}`);

        if (connections === 0) {
            console.log('\nNo connections found. The table is empty.');
        } else {
            const list = await prisma.accessRequest.findMany();
            console.log('\nExisting Connections:', list);
        }

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await prisma.$disconnect();
    }
}

checkData();
