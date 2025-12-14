import { GoogleGenerativeAI } from '@google/generative-ai';
import * as fs from 'fs';
import * as path from 'path';
import dotenv from 'dotenv';
dotenv.config();

const models = [
    "gemini-flash-latest",
    "gemini-1.5-flash-latest",
    "gemini-1.0-pro",
    "gemini-pro"
];

async function test() {
    const logFile = path.join(process.cwd(), 'test-result-find.txt');
    const log = (msg: string) => {
        console.log(msg);
        fs.appendFileSync(logFile, msg + '\n');
    }
    fs.writeFileSync(logFile, 'STARTING FIND TEST\n');

    const key = process.env.GEMINI_API_KEY;
    if (!key) return;

    const genAI = new GoogleGenerativeAI(key);

    for (const modelName of models) {
        log(`Testing ${modelName}...`);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent("Hi");
            log(`SUCCESS with ${modelName}: ` + result.response.text());
            log(`!!! TERMINATING SUCCESS !!!`);
            return; // Found one!
        } catch (error: any) {
            log(`FAILED ${modelName}: ${error.message} (Status: ${error.status})`);
        }
    }
    log("All failed.");
}

test();
