import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

async function main() {
    console.log('--- Checking Users ---');
    const users = await db.user.findMany({
        include: {
            patientProfile: true,
            doctorProfile: true,
            adminProfile: true,
        }
    });

    console.log(`Total Users: ${users.length}`);
    users.forEach(u => {
        console.log(`User: ${u.email} | Role: ${u.role} | Verified: ${u.isVerified}`);
        if (u.patientProfile) console.log(`  -> Patient Profile: ${u.patientProfile.firstName} ${u.patientProfile.lastName}`);
        if (u.doctorProfile) console.log(`  -> Doctor Profile: ${u.doctorProfile.firstName} ${u.doctorProfile.lastName}`);
        if (u.adminProfile) console.log(`  -> Admin Profile: ${u.adminProfile.firstName} ${u.adminProfile.lastName}`);
        if (!u.patientProfile && !u.doctorProfile && !u.adminProfile) console.log('  -> NO PROFILE FOUND');
    });

    console.log('\n--- Checking PatientProfiles Direct Query ---');
    const patients = await db.patientProfile.findMany();
    console.log(`Total PatientProfiles: ${patients.length}`);
    patients.forEach(p => {
        console.log(`Patient: ${p.firstName} ${p.lastName} (User ID: ${p.userId})`);
    });
}

main()
    .catch(e => console.error(e))
    .finally(async () => {
        await db.$disconnect();
    });
