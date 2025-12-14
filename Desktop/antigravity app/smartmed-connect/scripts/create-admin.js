/**
 * Script to create an admin user
 * Usage: node scripts/create-admin.js
 */

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const readline = require('readline');

const db = new PrismaClient();

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function question(query) {
    return new Promise(resolve => rl.question(query, resolve));
}

async function createAdmin() {
    try {
        console.log('\n🔐 Admin Account Creation\n');

        const email = await question('Email: ');
        const password = await question('Password: ');
        const firstName = await question('First Name: ');
        const lastName = await question('Last Name: ');
        const isSuperAdmin = (await question('Super Admin? (y/n): ')).toLowerCase() === 'y';

        console.log('\n⏳ Creating admin account...\n');

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        // Create user
        const user = await db.user.create({
            data: {
                email,
                passwordHash,
                role: 'ADMIN',
                isVerified: true,
                adminProfile: {
                    create: {
                        firstName,
                        lastName,
                        isSuperAdmin,
                    },
                },
            },
            include: {
                adminProfile: true,
            },
        });

        console.log('✅ Admin account created successfully!\n');
        console.log('📧 Email:', user.email);
        console.log('👤 Name:', `${user.adminProfile.firstName} ${user.adminProfile.lastName}`);
        console.log('🔑 Role:', user.role);
        console.log('⭐ Super Admin:', user.adminProfile.isSuperAdmin ? 'Yes' : 'No');
        console.log('\n✨ You can now login with these credentials!\n');

    } catch (error) {
        console.error('\n❌ Error creating admin:', error.message);

        if (error.code === 'P2002') {
            console.error('This email is already registered.');
        }
    } finally {
        rl.close();
        await db.$disconnect();
    }
}

createAdmin();
