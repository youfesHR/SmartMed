import { GoogleGenerativeAI } from '@google/generative-ai';
import * as fs from 'fs';
import * as path from 'path';
import dotenv from 'dotenv';
dotenv.config();

async function test() {
    const logFile = path.join(process.cwd(), 'test-result-list.txt');
    const log = (msg: string) => fs.appendFileSync(logFile, msg + '\n');
    fs.writeFileSync(logFile, 'STARTING MODEL LIST TEST\n');

    const key = process.env.GEMINI_API_KEY;
    if (!key) { log("No key"); return; }

    try {
        // We have to use the REST API directly to list models easily without complex SDK setup sometimes,
        // but let's try a direct fetch to the endpoint which the SDK wraps.
        const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`;
        const response = await fetch(url);
        const data = await response.json();

        log("API RESPONSE STATUS: " + response.status);
        log("API RESPONSE BODY:");
        log(JSON.stringify(data, null, 2));

    } catch (error: any) {
        log("ERROR:");
        log(error.message);
    }
}

test();
