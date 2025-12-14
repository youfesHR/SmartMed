import emailjs from '@emailjs/nodejs';

// EmailJS configuration
const EMAILJS_SERVICE_ID = process.env.EMAILJS_SERVICE_ID || '';
const EMAILJS_TEMPLATE_ID_RESET = process.env.EMAILJS_TEMPLATE_ID_RESET || '';
const EMAILJS_TEMPLATE_ID_CONFIRM = process.env.EMAILJS_TEMPLATE_ID_CONFIRM || '';
const EMAILJS_PUBLIC_KEY = process.env.EMAILJS_PUBLIC_KEY || '';
const EMAILJS_PRIVATE_KEY = process.env.EMAILJS_PRIVATE_KEY || '';

interface SendEmailOptions {
    to: string;
    subject: string;
    otp?: string;
    userName?: string;
    type: 'reset' | 'confirm';
}

export async function sendEmail({ to, subject, otp, userName, type }: SendEmailOptions) {
    try {
        console.log('📧 EmailJS Configuration Check:');
        console.log('  Service ID:', EMAILJS_SERVICE_ID || '❌ MISSING');
        console.log('  Public Key:', EMAILJS_PUBLIC_KEY ? '✅ Set' : '❌ MISSING');
        console.log('  Private Key:', EMAILJS_PRIVATE_KEY ? '✅ Set' : '❌ MISSING');
        console.log('  Template Type:', type);

        const templateId = type === 'reset' ? EMAILJS_TEMPLATE_ID_RESET : EMAILJS_TEMPLATE_ID_CONFIRM;
        console.log('  Template ID:', templateId || '❌ MISSING');

        if (!EMAILJS_SERVICE_ID || !EMAILJS_PUBLIC_KEY || !EMAILJS_PRIVATE_KEY || !templateId) {
            throw new Error('EmailJS configuration incomplete. Check environment variables.');
        }

        const templateParams = {
            to_email: to,
            user_name: userName || to.split('@')[0],
            subject: subject,
            otp_code: otp || '',
        };

        console.log('📨 Sending email to:', to);
        console.log('📝 Template params:', { ...templateParams, otp_code: otp ? '******' : 'N/A' });

        const response = await emailjs.send(
            EMAILJS_SERVICE_ID,
            templateId,
            templateParams,
            {
                publicKey: EMAILJS_PUBLIC_KEY,
                privateKey: EMAILJS_PRIVATE_KEY,
            }
        );

        console.log('✅ Email sent successfully via EmailJS');
        console.log('   Response:', response);
        return { success: true, messageId: response.text };
    } catch (error: any) {
        console.error('❌ EmailJS error:');
        console.error('   Error message:', error.message || error);
        console.error('   Full error:', error);
        return { success: false, error };
    }
}

// Generate 6-digit OTP
export function generateOTP(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
}
