const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();

async function checkDoctors() {
    const doctors = await db.doctorProfile.findMany({
        where: { isApproved: true },
        select: {
            firstName: true,
            lastName: true,
            specialty: true,
            consultationFee: true
        }
    });

    console.log('Approved Doctors:', doctors.length);
    doctors.forEach(doc => {
        console.log(`- Dr. ${doc.firstName} ${doc.lastName} (${doc.specialty}) - ${doc.consultationFee} TND`);
    });

    await db.$disconnect();
}

checkDoctors();
