import dotenv from 'dotenv';
dotenv.config();
import { GoogleGenerativeAI } from '@google/generative-ai';

async function testModels() {
    const modelsToTry = ['gemini-1.5-flash', 'gemini-pro', 'gemini-1.0-pro'];
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

    for (const modelName of modelsToTry) {
        console.log(`\nTesting model: ${modelName}...`);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent("Hi");
            console.log(`SUCCESS with ${modelName}! Response: ${result.response.text()}`);
            return; // Exit on first success
        } catch (e: any) {
            console.log(`FAILED with ${modelName}:`);
            // Parse error to print roughly what went wrong (without full stack trace clutter)
            const msg = e.response?.data?.error?.message || e.message;
            console.log(msg.substring(0, 200)); // Print first 200 chars of error
        }
    }
}

testModels();
