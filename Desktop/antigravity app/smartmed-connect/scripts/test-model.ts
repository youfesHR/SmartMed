import { GoogleGenerativeAI } from '@google/generative-ai';
import * as fs from 'fs';
import * as path from 'path';
import dotenv from 'dotenv';
dotenv.config();

async function test() {
    const logFile = path.join(process.cwd(), 'test-result.txt');
    const log = (msg: string) => fs.appendFileSync(logFile, msg + '\n');
    fs.writeFileSync(logFile, 'STARTING TEST\n');

    const key = process.env.GEMINI_API_KEY;
    log(`Key present: ${!!key}`);

    if (!key) {
        log("No key found in environment");
        return;
    }

    try {
        const genAI = new GoogleGenerativeAI(key);
        const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
        log("Attempting generateContent...");
        const result = await model.generateContent("Hello");
        log("SUCCESS: " + result.response.text());
    } catch (error: any) {
        log("ERROR OCCURRED:");
        log(error.message || "Unknown error");
        if (error.status) log(`Status: ${error.status}`);
    }
}

test();
