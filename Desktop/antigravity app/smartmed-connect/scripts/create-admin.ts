
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    const email = 'admin@smartmed.local';
    const password = 'SmartMed2025!Admin';
    const firstName = 'System';
    const lastName = 'Administrator';

    try {
        const existingUser = await prisma.user.findUnique({
            where: { email },
        });

        if (existingUser) {
            console.log(`User with email ${email} already exists.`);
            // Ensure AdminProfile exists
            const existingProfile = await prisma.adminProfile.findUnique({
                where: { userId: existingUser.id },
            });

            if (!existingProfile) {
                console.log('Creating missing AdminProfile...');
                await prisma.adminProfile.create({
                    data: {
                        userId: existingUser.id,
                        firstName,
                        lastName,
                        isSuperAdmin: true,
                    },
                });
                console.log('AdminProfile created.');
            }
            return;
        }

        console.log(`Creating admin user ${email}...`);
        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await prisma.user.create({
            data: {
                email,
                passwordHash: hashedPassword,
                role: 'ADMIN',
                isVerified: true,
                languagePref: 'en',
                adminProfile: {
                    create: {
                        firstName,
                        lastName,
                        isSuperAdmin: true,
                    },
                },
            },
        });

        console.log(`Admin user created successfully with ID: ${user.id}`);
    } catch (error) {
        console.error('Error creating admin user:', error);
    } finally {
        await prisma.$disconnect();
    }
}

main();
