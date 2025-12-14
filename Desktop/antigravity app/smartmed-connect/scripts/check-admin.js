const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function checkAdmin() {
    try {
        const email = 'admin@smartmed.local';
        const user = await prisma.user.findUnique({
            where: { email },
        });

        if (!user) {
            console.log('Admin user NOT found.');

            // Create admin user
            const hashedPassword = await bcrypt.hash('SmartMed2025!Admin', 10);
            const newUser = await prisma.user.create({
                data: {
                    email,
                    passwordHash: hashedPassword,
                    role: 'ADMIN',
                    isVerified: true,
                },
            });
            console.log('Created new admin user:', newUser.email);

            // Create admin profile
            await prisma.adminProfile.create({
                data: {
                    userId: newUser.id,
                    firstName: 'System',
                    lastName: 'Administrator',
                },
            });
            console.log('Created admin profile.');

        } else {
            console.log('Admin user found:', user.email);
            console.log('Role:', user.role);

            // Reset password to be sure
            const hashedPassword = await bcrypt.hash('SmartMed2025!Admin', 10);
            await prisma.user.update({
                where: { email },
                data: { passwordHash: hashedPassword },
            });
            console.log('Password reset to: SmartMed2025!Admin');
        }
    } catch (error) {
        console.error('Error:', error);
    } finally {
        await prisma.$disconnect();
    }
}

checkAdmin();
