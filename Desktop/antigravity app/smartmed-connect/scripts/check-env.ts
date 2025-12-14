import dotenv from 'dotenv';
dotenv.config();

console.log('Checking GEMINI_API_KEY...');
const key = process.env.GEMINI_API_KEY || '';

console.log('Length:', key.length);
if (key.length > 10) {
    console.log('Chars 6-10:', key.substring(6, 10));
}
