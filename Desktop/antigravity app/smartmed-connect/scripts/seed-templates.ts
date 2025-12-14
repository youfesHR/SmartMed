// Script to seed system prescription templates
import { db } from '../lib/db';

async function seedTemplates() {
    console.log('Seeding prescription templates...');

    const templates = [
        {
            name: 'Common Cold',
            description: 'Standard treatment for common cold symptoms',
            diagnosis: 'Upper Respiratory Tract Infection (Common Cold)',
            medications: [
                {
                    medicationName: 'Paracetamol',
                    dosage: '500mg',
                    frequency: 'Every 6 hours',
                    duration: '3-5 days',
                    instructions: 'Take with or without food. Do not exceed 4g per day',
                },
                {
                    medicationName: 'Vitamin C',
                    dosage: '1000mg',
                    frequency: 'Once daily',
                    duration: '7 days',
                    instructions: 'Take with food',
                },
            ],
        },
        {
            name: 'Hypertension Management',
            description: 'Standard medication for hypertension control',
            diagnosis: 'Essential Hypertension',
            medications: [
                {
                    medicationName: 'Amlodipine',
                    dosage: '5mg',
                    frequency: 'Once daily',
                    duration: '30 days',
                    instructions: 'Take in the morning with or without food',
                },
                {
                    medicationName: 'Aspirin',
                    dosage: '75mg',
                    frequency: 'Once daily',
                    duration: '30 days',
                    instructions: 'Take with food to avoid stomach upset',
                },
            ],
        },
        {
            name: 'Diabetes Management (Type 2)',
            description: 'Initial treatment for Type 2 Diabetes',
            diagnosis: 'Type 2 Diabetes Mellitus',
            medications: [
                {
                    medicationName: 'Metformin',
                    dosage: '500mg',
                    frequency: 'Twice daily',
                    duration: '30 days',
                    instructions: 'Take with meals to reduce GI side effects',
                },
            ],
        },
        {
            name: 'Acute Gastritis',
            description: 'Treatment for acute gastritis and acid reflux',
            diagnosis: 'Acute Gastritis',
            medications: [
                {
                    medicationName: 'Omeprazole',
                    dosage: '20mg',
                    frequency: 'Once daily',
                    duration: '14 days',
                    instructions: 'Take 30 minutes before breakfast',
                },
                {
                    medicationName: 'Antacid (Maalox)',
                    dosage: '10ml',
                    frequency: 'As needed',
                    duration: '14 days',
                    instructions: 'Take when experiencing heartburn, max 4 times daily',
                },
            ],
        },
        {
            name: 'Bacterial Infection (Respiratory)',
            description: 'Antibiotic treatment for bacterial respiratory infections',
            diagnosis: 'Acute Bacterial Bronchitis',
            medications: [
                {
                    medicationName: 'Amoxicillin',
                    dosage: '500mg',
                    frequency: 'Three times daily',
                    duration: '7 days',
                    instructions: 'Complete the full course even if symptoms improve',
                },
                {
                    medicationName: 'Paracetamol',
                    dosage: '500mg',
                    frequency: 'Every 6 hours as needed',
                    duration: '5 days',
                    instructions: 'For fever and pain relief',
                },
            ],
        },
    ];

    for (const template of templates) {
        const existing = await db.prescriptionTemplate.findFirst({
            where: { name: template.name, isSystem: true },
        });

        if (!existing) {
            await db.prescriptionTemplate.create({
                data: {
                    name: template.name,
                    description: template.description,
                    diagnosis: template.diagnosis,
                    isSystem: true,
                    medications: {
                        create: template.medications,
                    },
                },
            });
            console.log(`✓ Created template: ${template.name}`);
        } else {
            console.log(`- Template already exists: ${template.name}`);
        }
    }

    console.log('Template seeding complete!');
}

seedTemplates()
    .catch((e) => {
        console.error('Error seeding templates:', e);
        process.exit(1);
    })
    .finally(async () => {
        await db.$disconnect();
    });
