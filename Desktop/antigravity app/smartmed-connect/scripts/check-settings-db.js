
const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();

async function checkSettings() {
    try {
        console.log('Checking SystemSettings table...');
        const settings = await db.systemSettings.findFirst();
        console.log('Settings found:', settings);

        if (!settings) {
            console.log('No settings found, attempting to create default...');
            const newSettings = await db.systemSettings.create({
                data: {
                    platformName: 'Test Platform'
                }
            });
            console.log('Created settings:', newSettings);
        }
    } catch (error) {
        console.error('Error accessing SystemSettings:', error);
    } finally {
        await db.$disconnect();
    }
}

checkSettings();
