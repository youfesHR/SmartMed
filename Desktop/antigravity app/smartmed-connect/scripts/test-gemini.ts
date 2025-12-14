import dotenv from 'dotenv';
dotenv.config();
import { GoogleGenerativeAI } from '@google/generative-ai';

async function testGemini() {
    try {
        console.log("Initializing Gemini...");
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
        const tools = {
            function_declarations: [
                {
                    name: "test_tool",
                    description: "A test tool",
                    parameters: {
                        type: "OBJECT",
                        properties: {
                            param: { type: "STRING" }
                        }
                    }
                }
            ]
        };

        const model = genAI.getGenerativeModel({
            model: 'gemini-1.5-flash',
            tools: [tools as any]
        });

        console.log("Starting chat...");
        const chat = model.startChat({
            history: []
        });

        console.log("Sending message...");
        const result = await chat.sendMessage("Hello");
        console.log("Response:", result.response.text());
        console.log("Success!");

    } catch (e: any) {
        console.error("Gemini Error:", e);
        console.error("Error Message:", e.message);
        if (e.response) {
            console.error("Error Response:", JSON.stringify(e.response, null, 2));
        }
    }
}

testGemini();
