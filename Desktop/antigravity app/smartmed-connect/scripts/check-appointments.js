const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkAppointments() {
    try {
        const count = await prisma.appointment.count();
        console.log(`Total Appointments: ${count}`);

        if (count > 0) {
            const appointments = await prisma.appointment.findMany({
                include: {
                    doctor: { select: { lastName: true } },
                    patient: { select: { lastName: true } }
                },
                take: 5
            });
            console.log('Sample Appointments:', appointments.map(a =>
                `${a.doctor.lastName} <-> ${a.patient.lastName} (${a.status})`
            ));
        }
    } catch (error) {
        console.error('Error:', error);
    } finally {
        await prisma.$disconnect();
    }
}

checkAppointments();
