import dotenv from 'dotenv';
dotenv.config();
import { GoogleGenerativeAI } from '@google/generative-ai';

async function testPro() {
    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
        const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
        console.log("Testing gemini-pro...");
        const result = await model.generateContent("Hello");
        console.log("Success:", result.response.text());
    } catch (e: any) {
        console.log("Error:", e.message);
    }
}
testPro();
