// Test EmailJS configuration
import emailjs from '@emailjs/nodejs';

const config = {
    serviceId: process.env.EMAILJS_SERVICE_ID,
    templateId: process.env.EMAILJS_TEMPLATE_ID_RESET,
    publicKey: process.env.EMAILJS_PUBLIC_KEY,
    privateKey: process.env.EMAILJS_PRIVATE_KEY,
};

console.log('Testing EmailJS Configuration:');
console.log('Service ID:', config.serviceId || '❌ MISSING');
console.log('Template ID:', config.templateId || '❌ MISSING');
console.log('Public Key:', config.publicKey ? '✅ Set' : '❌ MISSING');
console.log('Private Key:', config.privateKey ? '✅ Set' : '❌ MISSING');

async function testEmail() {
    try {
        const response = await emailjs.send(
            config.serviceId!,
            config.templateId!,
            {
                to_email: 'harbiyoussef8@gmail.com',
                user_name: 'Youssef',
                subject: 'Test Email',
                otp_code: '123456',
            },
            {
                publicKey: config.publicKey!,
                privateKey: config.privateKey!,
            }
        );
        console.log('✅ Test email sent successfully!');
        console.log('Response:', response);
    } catch (error: any) {
        console.error('❌ Test email failed:');
        console.error('Error:', error.message || error);
        console.error('Full error:', error);
    }
}

testEmail();
