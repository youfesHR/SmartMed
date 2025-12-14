import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { db } from '@/lib/db';
import { verifyToken } from '@/lib/auth/jwt';
import {
    createPrescriptionTool,
    manageAccessRequestTool,
    sendMessageTool,
    bookAppointmentTool,
    searchDoctorsTool,
    requestDoctorAccessTool
} from '@/lib/chat/actions';
import * as fs from 'fs';
import * as path from 'path';

// DEBUG LOGGING
const LOG_FILE = path.join(process.cwd(), 'chat-debug.log');
const log = (msg: string) => {
    try {
        const timestamp = new Date().toISOString();
        if (typeof fs.appendFileSync === 'function') {
            fs.appendFileSync(LOG_FILE, `[${timestamp}] ${msg}\n`);
        } else {
            console.log(`[${timestamp}] ${msg}`);
        }
    } catch (e) { console.error("Logging invalid", e) }
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'mock-key');

// --- Tool Definitions for Gemini ---
const doctorTools = {
    functionDeclarations: [
        {
            name: "create_prescription",
            description: "Create a new medical prescription for a patient.",
            parameters: {
                type: "OBJECT",
                properties: {
                    patientName: { type: "STRING", description: "Full name of the patient" },
                    diagnosis: { type: "STRING", description: "Medical diagnosis" },
                    medications: {
                        type: "ARRAY",
                        items: {
                            type: "OBJECT",
                            properties: {
                                name: { type: "STRING" },
                                dosage: { type: "STRING" },
                                frequency: { type: "STRING" },
                                duration: { type: "STRING" },
                                instructions: { type: "STRING" }
                            }
                        }
                    }
                },
                required: ["patientName", "diagnosis", "medications"]
            }
        },
        {
            name: "manage_access_request",
            description: "Approve or reject a patient's request to access their records.",
            parameters: {
                type: "OBJECT",
                properties: {
                    patientName: { type: "STRING", description: "Name of the patient requesting access" },
                    action: { type: "STRING", enum: ["approve", "reject"] }
                },
                required: ["patientName", "action"]
            }
        },
        {
            name: "send_message",
            description: "Send a direct message to a patient.",
            parameters: {
                type: "OBJECT",
                properties: {
                    recipientName: { type: "STRING", description: "Name of the patient" },
                    content: { type: "STRING", description: "Message content" }
                },
                required: ["recipientName", "content"]
            }
        }
    ]
};

const patientTools = {
    functionDeclarations: [
        {
            name: "book_appointment",
            description: "Request an appointment with a doctor. Check doctor availability or listing first if needed.",
            parameters: {
                type: "OBJECT",
                properties: {
                    doctorName: { type: "STRING", description: "Name of the doctor. Use exact full name." },
                    date: { type: "STRING", description: "Date and time (ISO format preferred, e.g., 2023-12-25T10:00:00)" },
                    reason: { type: "STRING", description: "Reason for the appointment" }
                },
                required: ["doctorName", "date", "reason"]
            }
        },
        {
            name: "search_doctors",
            description: "REQUIRED: Use this tool when the user asks about finding a doctor, which doctor to contact, or mentions any medical specialty. Search for doctors by name or specialty to find suitable doctors in the system.",
            parameters: {
                type: "OBJECT",
                properties: {
                    query: { type: "STRING", description: "Name or partial name of the doctor (optional)" },
                    specialty: { type: "STRING", description: "Medical specialty (e.g. Cardiology, Neurology, Dermatology)" }
                },
                required: []
            }
        },
        {
            name: "request_doctor_access",
            description: "Send a request to a doctor to connect and allow them to access your medical records.",
            parameters: {
                type: "OBJECT",
                properties: {
                    doctorName: { type: "STRING", description: "Name of the doctor" }
                },
                required: ["doctorName"]
            }
        },
        {
            name: "send_message",
            description: "Send a direct message to a doctor.",
            parameters: {
                type: "OBJECT",
                properties: {
                    recipientName: { type: "STRING", description: "Name of the doctor" },
                    content: { type: "STRING", description: "Message content" }
                },
                required: ["recipientName", "content"]
            }
        }
    ]
};

async function getDoctorContext(userId: string) {
    const doctor = await db.user.findUnique({
        where: { id: userId },
        include: {
            doctorProfile: {
                include: {
                    appointments: {
                        include: {
                            patient: {
                                select: {
                                    firstName: true,
                                    lastName: true,
                                    phone: true,
                                    dob: true,
                                    gender: true,
                                    medicalHistory: true,
                                    allergies: true,
                                    conditions: { where: { status: 'active' } },
                                    labResults: { take: 5, orderBy: { recordedDate: 'desc' } },
                                    immunizations: { take: 5, orderBy: { recordedDate: 'desc' } },
                                },
                            },
                        },
                        orderBy: { date: 'desc' },
                        take: 50,
                    },
                    prescriptions: {
                        include: {
                            patient: {
                                select: {
                                    firstName: true,
                                    lastName: true,
                                },
                            },
                            medications: true,
                        },
                        orderBy: { createdAt: 'desc' },
                        take: 50,
                    },
                    accessRequests: {
                        include: {
                            patient: {
                                select: {
                                    firstName: true,
                                    lastName: true,
                                    phone: true,
                                    dob: true,
                                    gender: true,
                                    medicalHistory: true,
                                    allergies: true,
                                    conditions: { where: { status: 'active' } },
                                },
                            },
                        },
                    },
                },
            },
        },
    });

    if (!doctor?.doctorProfile) return null;

    const context = {
        doctorName: `Dr. ${doctor.doctorProfile.firstName} ${doctor.doctorProfile.lastName}`,
        specialty: doctor.doctorProfile.specialty,
        totalPatients: doctor.doctorProfile.accessRequests.filter(r => r.status === 'APPROVED').length,
        pendingRequests: doctor.doctorProfile.accessRequests.filter(r => r.status === 'PENDING').map(req => ({
            name: `${req.patient.firstName} ${req.patient.lastName}`,
            date: req.createdAt
        })),
        patients: doctor.doctorProfile.accessRequests.filter(r => r.status === 'APPROVED').map(req => ({
            name: `${req.patient.firstName} ${req.patient.lastName}`,
            phone: req.patient.phone,
            dob: req.patient.dob,
            gender: req.patient.gender,
            medicalHistory: req.patient.medicalHistory,
            allergies: (req.patient.allergies as any[]).map((a: any) => `${a.value} (${a.type})`),
            conditions: req.patient.conditions.map(c => c.name),
        })),
        recentAppointments: doctor.doctorProfile.appointments.map(apt => ({
            patientName: `${apt.patient.firstName} ${apt.patient.lastName}`,
            date: apt.date,
            type: apt.type,
            status: apt.status,
            notes: apt.notes,
            clinicalSnapshot: {
                allergies: (apt.patient.allergies as any[]).map((a: any) => a.value),
                conditions: apt.patient.conditions.map(c => c.name),
                recentLabs: apt.patient.labResults.map(l => `${l.testName}: ${l.value} ${l.unit || ''}`),
            }
        })),
        recentPrescriptions: doctor.doctorProfile.prescriptions.map(presc => ({
            patientName: `${presc.patient.firstName} ${presc.patient.lastName}`,
            diagnosis: presc.diagnosis,
            medications: presc.medications.map(med => ({
                name: med.medicationName,
                dosage: med.dosage,
                frequency: med.frequency,
                duration: med.duration,
                instructions: med.instructions,
            })),
            date: presc.createdAt,
        })),
    };

    return context;
}

async function getPatientContext(userId: string) {
    const patient = await db.user.findUnique({
        where: { id: userId },
        include: {
            patientProfile: {
                include: {
                    appointments: {
                        include: {
                            doctor: {
                                select: {
                                    firstName: true,
                                    lastName: true,
                                    specialty: true,
                                },
                            },
                        },
                        orderBy: { date: 'desc' },
                        take: 20,
                    },
                    prescriptions: {
                        include: {
                            doctor: {
                                select: {
                                    firstName: true,
                                    lastName: true,
                                },
                            },
                            medications: true,
                        },
                        orderBy: { createdAt: 'desc' },
                        take: 20,
                    },
                    medicalRecords: {
                        orderBy: { createdAt: 'desc' },
                        take: 20,
                    },
                    allergies: true,
                    conditions: { where: { status: 'active' } },
                    labResults: { take: 10, orderBy: { recordedDate: 'desc' } },
                    immunizations: { take: 10, orderBy: { recordedDate: 'desc' } },
                },
            },
        },
    });

    if (!patient?.patientProfile) return null;

    const context = {
        patientName: `${patient.patientProfile.firstName} ${patient.patientProfile.lastName}`,
        phone: patient.patientProfile.phone,
        dob: patient.patientProfile.dob,
        gender: patient.patientProfile.gender,
        medicalHistory: patient.patientProfile.medicalHistory,
        allergies: patient.patientProfile.allergies.map(a => ({ type: a.category || 'Unknown', value: a.substance, note: a.note })),
        conditions: patient.patientProfile.conditions.map(c => ({ name: c.name, status: c.status })),
        labResults: patient.patientProfile.labResults.map(l => ({
            test: l.testName,
            value: l.value,
            unit: l.unit,
            date: l.recordedDate,
            flag: l.flag
        })),
        immunizations: patient.patientProfile.immunizations.map(i => ({ name: i.vaccineName, date: i.occurrenceDate })),
        appointments: patient.patientProfile.appointments.map(apt => ({
            doctorName: `Dr. ${apt.doctor.firstName} ${apt.doctor.lastName}`,
            specialty: apt.doctor.specialty,
            date: apt.date,
            type: apt.type,
            status: apt.status,
            notes: apt.notes,
        })),
        prescriptions: patient.patientProfile.prescriptions.map(presc => ({
            doctorName: `Dr. ${presc.doctor.firstName} ${presc.doctor.lastName}`,
            diagnosis: presc.diagnosis,
            medications: presc.medications.map(med => ({
                name: med.medicationName,
                dosage: med.dosage,
                frequency: med.frequency,
                duration: med.duration,
                instructions: med.instructions,
            })),
            date: presc.createdAt,
        })),
        medicalRecords: patient.patientProfile.medicalRecords.map(record => ({
            description: record.description,
            fileType: record.fileType,
            date: record.createdAt,
        })),
    };

    return context;
}

const DOCTOR_SYSTEM_PROMPT = `You are a medical assistant AI Agent for a doctor.
You have access to tools to perform actions like creating prescriptions, approving requests, and sending messages.
ALWAYS check the "pendingRequests" list before saying there are no requests.
When creating prescriptions or suggesting treatments, ALWAYS check the patient's "allergies" and "conditions" in the context to avoid contraindications.
If you perform an action, confirm it to the user.
Support English, French, and Arabic.`;

const PATIENT_SYSTEM_PROMPT = `You are a medical assistant AI Agent for a patient.
You have access to tools to help patients find doctors, book appointments, and communicate.

IMPORTANT TOOL USAGE RULES:
- When the user asks about finding a doctor, which doctor to see, or mentions a medical specialty (neurologist, cardiologist, etc.), ALWAYS use the 'search_doctors' tool first.
- When the user wants to book an appointment, use 'book_appointment' tool.
- When the user wants to send a message, use 'send_message' tool.
- When the user wants to connect with a doctor for record access, use 'request_doctor_access' tool.

Use the patient's "medicalHistory", "labResults", and "conditions" to provide personalized health insights.
ALWAYS use the available tools when the user requests an action - do not just provide generic advice.
Support English, French, and Arabic.`;

function applySettings(basePrompt: string, settings: any) {
    let prompt = basePrompt;

    // Apply tone
    if (settings.tone === 'friendly') {
        prompt += '\n\nTONE: Be warm, friendly, and empathetic. Use a conversational style.';
    } else if (settings.tone === 'professional') {
        prompt += '\n\nTONE: Be formal, professional, and precise. Use medical terminology appropriately.';
    } else if (settings.tone === 'casual') {
        prompt += '\n\nTONE: Be relaxed and casual. Use simple, everyday language.';
    }

    // Apply response length
    if (settings.responseLength === 'brief') {
        prompt += '\n\nRESPONSE LENGTH: Keep responses concise and to the point. 1-2 sentences maximum unless absolutely necessary.';
    } else if (settings.responseLength === 'detailed') {
        prompt += '\n\nRESPONSE LENGTH: Provide comprehensive, detailed explanations. Include relevant context and examples.';
    } else {
        prompt += '\n\nRESPONSE LENGTH: Provide balanced responses - not too brief, not too lengthy.';
    }

    // Apply language preference
    if (settings.language === 'fr') {
        prompt += '\n\nLANGUAGE: Respond primarily in French unless the user explicitly asks in another language.';
    } else if (settings.language === 'ar') {
        prompt += '\n\nLANGUAGE: Respond primarily in Arabic unless the user explicitly asks in another language.';
    } else {
        prompt += '\n\nLANGUAGE: Respond primarily in English unless the user explicitly asks in another language.';
    }

    // Apply medical terms simplification
    if (settings.medicalTerms) {
        prompt += '\n\nMEDICAL TERMS: Always explain medical terms in simple, everyday language. Avoid jargon.';
    }

    return prompt;
}

export async function POST(req: NextRequest) {
    let message = "";
    let conversationHistory = [];

    try {
        log("Received chat request");
        const token = req.cookies.get('auth_token')?.value || req.cookies.get('auth-token')?.value;
        if (!token) {
            log("No token");
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload) {
            log("Invalid token");
            return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
        }

        const body = await req.json();
        message = body.message || "";
        conversationHistory = body.conversationHistory || [];
        log(`User (${payload.role}): ${message}`);

        // Fetch chatbot settings
        const chatbotSettings = await db.chatbotSettings.findUnique({
            where: { userId: payload.userId },
        });

        const settings = chatbotSettings || {
            tone: 'friendly',
            responseLength: 'medium',
            language: 'en',
            medicalTerms: false,
        };

        let context;
        let systemPrompt;
        let tools;
        let effectiveRole = payload.role;

        if (payload.role === 'DOCTOR') {
            context = await getDoctorContext(payload.userId);
            systemPrompt = applySettings(DOCTOR_SYSTEM_PROMPT, settings);
            tools = doctorTools;
        } else if (payload.role === 'PATIENT') {
            context = await getPatientContext(payload.userId);
            systemPrompt = applySettings(PATIENT_SYSTEM_PROMPT, settings);
            tools = patientTools;
        } else if (payload.role === 'ADMIN') {
            // ADMIN Fallback: Try to find a related profile, otherwise use generic admin context
            context = await getDoctorContext(payload.userId);
            if (context) {
                effectiveRole = 'DOCTOR';
                systemPrompt = applySettings(DOCTOR_SYSTEM_PROMPT, settings);
                tools = doctorTools;
            } else {
                context = await getPatientContext(payload.userId);
                if (context) {
                    effectiveRole = 'PATIENT';
                    systemPrompt = applySettings(PATIENT_SYSTEM_PROMPT, settings);
                    tools = patientTools;
                } else {
                    // Generic Admin Context -> Defaults to Patient Mode for Testing
                    effectiveRole = 'PATIENT'; // Allow using patient tools (which will auto-create profile)

                    context = {
                        patientName: "Admin User",
                        medicalHistory: "System Administrator Account",
                        allergies: [],
                        conditions: [],
                        labResults: [],
                        immunizations: [],
                        appointments: [],
                        prescriptions: [],
                        medicalRecords: []
                    };

                    systemPrompt = `You are a medical assistant AI Agent for a patient.
                    The user is an Administrator with patient privileges.
                    You have access to tools to book appointments and send messages to doctors.
                    Use the 'book_appointment' tool when asked to schedule a consultation.
                    Support English, French, and Arabic.`;

                    tools = patientTools;
                }
            }
        } else {
            return NextResponse.json({ error: 'Invalid user role' }, { status: 403 });
        }

        if (!context) {
            log("No context found");
            return NextResponse.json({ error: 'User profile not found' }, { status: 404 });
        }

        // --- DIRECT TOOL EXECUTION MODE (Bypass Gemini API for doctor searches) ---
        const lowerMsg = message.toLowerCase();
        const isDoctorSearchRequest = (
            /\b(search|find|trouver|chercher|list|liste|name|nommer|show|montrer|give|donner|possible)\b/i.test(lowerMsg) &&
            /\b(doctor|docteur|medecin|physician)\b/i.test(lowerMsg)
        ) || /\b(neurolog|cardio|dermato|oncolog|pediatr|psychiatr)\b/i.test(lowerMsg);

        if (isDoctorSearchRequest && effectiveRole === 'PATIENT') {
            log("Direct tool execution: search_doctors");

            // Extract specialty from message
            let specialty = "";
            if (/neurolog/i.test(lowerMsg)) specialty = "Neurology";
            else if (/cardio/i.test(lowerMsg)) specialty = "Cardiology";
            else if (/dermato/i.test(lowerMsg)) specialty = "Dermatology";
            else if (/oncolog/i.test(lowerMsg)) specialty = "Oncology";
            else if (/pediatr/i.test(lowerMsg)) specialty = "Pediatrics";
            else if (/psychiatr/i.test(lowerMsg)) specialty = "Psychiatry";

            const doctorResults = await searchDoctorsTool("", specialty);

            let responseText = "";
            if (Array.isArray(doctorResults) && doctorResults.length > 0) {
                // Detect language
                const isArabic = /[\u0600-\u06FF]/.test(message);
                const isFrench = /\b(liste|trouver|chercher|donner|médecin|docteur)\b/i.test(lowerMsg);

                if (isArabic) {
                    responseText = "إليك الأطباء الذين وجدتهم:\n\n";
                    doctorResults.forEach((doc: any, idx: number) => {
                        responseText += `${idx + 1}. **${doc.name}**\n`;
                        responseText += `   - التخصص: ${doc.specialty}\n`;
                        responseText += `   - رسوم الاستشارة: ${doc.fee} دينار تونسي\n\n`;
                    });
                    responseText += "هل تريد حجز موعد مع أي من هؤلاء الأطباء؟";
                } else if (isFrench) {
                    responseText = "Voici les médecins que j'ai trouvés :\n\n";
                    doctorResults.forEach((doc: any, idx: number) => {
                        responseText += `${idx + 1}. **${doc.name}**\n`;
                        responseText += `   - Spécialité : ${doc.specialty}\n`;
                        responseText += `   - Frais de consultation : ${doc.fee} TND\n\n`;
                    });
                    responseText += "Souhaitez-vous prendre rendez-vous avec l'un de ces médecins ?";
                } else {
                    responseText = "Here are the doctors I found:\n\n";
                    doctorResults.forEach((doc: any, idx: number) => {
                        responseText += `${idx + 1}. **${doc.name}**\n`;
                        responseText += `   - Specialty: ${doc.specialty}\n`;
                        responseText += `   - Consultation Fee: ${doc.fee} TND\n\n`;
                    });
                    responseText += "Would you like to book an appointment with any of these doctors?";
                }
            } else if (doctorResults && typeof doctorResults === 'object' && 'message' in doctorResults) {
                responseText = (doctorResults as any).message;
            } else {
                responseText = "I couldn't find any doctors matching your criteria. Please try a different specialty.";
            }

            return NextResponse.json({ response: responseText, role: payload.role });
        }

        const contextString = `\n\nCONTEXT DATA:\n${JSON.stringify(context, null, 2)}`;
        const fullSystemPrompt = systemPrompt + contextString;

        const model = genAI.getGenerativeModel({
            model: 'gemini-flash-latest',
            tools: [tools as any]
        });

        const history = conversationHistory?.map((msg: any) => ({
            role: msg.role === 'user' ? 'user' : 'model',
            parts: [{ text: msg.content }],
        })) || [];

        log("Starting chat...");
        const chat = model.startChat({
            history: [
                { role: 'user', parts: [{ text: fullSystemPrompt }] },
                { role: 'model', parts: [{ text: 'Understood. I am ready to assist.' }] },
                ...history,
            ],
        });

        const result = await chat.sendMessage(message);
        const response = await result.response;

        const functionCalls = response.functionCalls();
        log(`Function calls: ${functionCalls ? functionCalls.length : 0}`);

        if (functionCalls && functionCalls.length > 0) {
            const call = functionCalls[0];
            const args = call.args as any;
            let functionResult;

            log(`Executing tool: ${call.name} with args: ${JSON.stringify(args)}`);

            if (call.name === 'create_prescription') {
                functionResult = await createPrescriptionTool(payload.userId, args.patientName, args.diagnosis, args.medications);
            } else if (call.name === 'manage_access_request') {
                functionResult = await manageAccessRequestTool(payload.userId, args.patientName, args.action);
            } else if (call.name === 'send_message') {
                functionResult = await sendMessageTool(payload.userId, args.recipientName, args.content, effectiveRole as any);
            } else if (call.name === 'book_appointment') {
                functionResult = await bookAppointmentTool(payload.userId, args.doctorName, args.date, args.reason);
            } else if (call.name === 'search_doctors') {
                functionResult = await searchDoctorsTool(args.query, args.specialty);
            } else if (call.name === 'request_doctor_access') {
                functionResult = await requestDoctorAccessTool(payload.userId, args.doctorName);
            } else {
                functionResult = { error: "Unknown function" };
            }

            const resultPart = [
                {
                    functionResponse: {
                        name: call.name,
                        response: { result: functionResult }
                    }
                }
            ];

            let finalText = "";
            try {
                const finalResult = await chat.sendMessage(resultPart);
                finalText = finalResult.response.text();
                log(`AI formatted response: ${finalText.substring(0, 100)}`);
            } catch (e: any) {
                log(`Error after tool execution: ${e.message}`);

                // Special handling for search_doctors - format results ourselves
                if (call.name === 'search_doctors' && Array.isArray(functionResult)) {
                    if (functionResult.length === 0) {
                        finalText = "I couldn't find any doctors matching your criteria. Please try a different specialty or search term.";
                    } else {
                        finalText = "Here are the doctors I found:\n\n";
                        functionResult.forEach((doc: any, idx: number) => {
                            finalText += `${idx + 1}. **${doc.name}**\n`;
                            finalText += `   - Specialty: ${doc.specialty}\n`;
                            finalText += `   - Consultation Fee: ${doc.fee} TND\n\n`;
                        });
                        finalText += "Would you like to book an appointment with any of these doctors?";
                    }
                } else if (functionResult && typeof functionResult === 'object' && 'message' in functionResult) {
                    finalText = (functionResult as any).message;
                } else if (functionResult && typeof functionResult === 'object' && 'error' in functionResult) {
                    finalText = `Error: ${(functionResult as any).error}`;
                } else {
                    finalText = "Action completed successfully.";
                }
            }

            if (!finalText) {
                return NextResponse.json({
                    response: "Action completed successfully.",
                    role: payload.role
                });
            }

            return NextResponse.json({ response: finalText, role: payload.role });
        }

        const text = response.text();
        log(`Response text: ${text.substring(0, 100)}...`);

        if (!text && (!functionCalls || functionCalls.length === 0)) {
            return NextResponse.json({
                response: "I didn't understand that. Could you rephrase?",
                role: payload.role
            });
        }

        return NextResponse.json({ response: text, role: payload.role });

    } catch (error: any) {
        log(`CRITICAL ERROR: ${error.message}`);
        console.error('Chat error:', error);

        // --- SMART MOCK RESPONDER (Improved Continuity & Intent) ---
        // FALLBACK ONLY
        let demoResponse = "";
        const lowerMsg = message.toLowerCase();

        // 1. Strict Greetings
        const isGreeting = /\b(hello|bonjour|hi|salut|hey|coucou)\b/i.test(lowerMsg);

        // 2. Health/Symptom Keywords (Expanded)
        const symptomKeywords = [
            'malade', 'sick', 'douleur', 'pain', 'tête', 'head', 'symptom',
            'fever', 'fièvre', 'cold', 'froid', 'shiver', 'frisson', 'cough', 'toux',
            'flu', 'grippe', 'stomach', 'ventre', 'fatigue', 'tired', 'hurt', 'mal ', 'sore'
        ];
        // .some() with strict word boundary check might be too strict for French e.g. "j'ai mal"
        const isSymptom = symptomKeywords.some(kw => lowerMsg.includes(kw));

        // 3. Specific Intents
        const isAppointment = /\b(rendez-vous|appointment|booking|réserver|schedule|prendre rdv)\b/i.test(lowerMsg);

        const isPrescription = /\b(prescription|ordonnance|médicament|medication|drug|pill|renouveler|refill)\b/i.test(lowerMsg);
        const isGratitude = /\b(merci|thanks|thank|remercier)\b/i.test(lowerMsg);
        const isHelp = /\b(aide|help|support|comment|how)\b/i.test(lowerMsg);
        const isNegation = /\b(non|no|pas|aucun|none|nothing)\b/i.test(lowerMsg);

        // 4. Doctor/Connection/Search Queries (Refined)
        const isDoctorSearch = (/\b(search|find|trouver|chercher|which|quel|recommend|sugg|need|besoin)\b/i.test(lowerMsg) && /\b(docteur|doctor|dr|medecin|specialist)\b/i.test(lowerMsg)) || lowerMsg.includes('neurolog') || lowerMsg.includes('cardio') || lowerMsg.includes('dermato');

        // 5. Connection specific (linking accounts)
        const isConnectionQuery = /\b(connect|liés|link|join|rejoindre)\b/i.test(lowerMsg);

        // 6. General Question Detection
        const isQuestion = lowerMsg.includes('?') || /\b(qui|quoi|comment|pourquoi|who|what|how|why|where|quand|when)\b/i.test(lowerMsg);


        if (isSymptom) {
            if (/[\u0600-\u06FF]/.test(message)) {
                demoResponse = "أقوم بتسجيل هذه الأعراض. منذ متى تشعر بهذا؟";
            } else if (/\b(mal|douleur|symptome)\b/i.test(lowerMsg)) {
                demoResponse = "Je note ces symptômes. Depuis combien de temps ressentez-vous cela ?";
            } else {
                demoResponse = "I'm noting these symptoms. How long have you been feeling this way?";
            }
        } else if (isDoctorSearch) {
            if (/[\u0600-\u06FF]/.test(message)) {
                demoResponse = "بناءً على مشكلتك، أنصحك باستشارة طبيب مختص. هل تريد مني البحث عن واحد لك؟";
            } else if (lowerMsg.includes('neur')) {
                // Check for French keywords first
                if (/\b(problème|quel|je|ai)\b/i.test(lowerMsg)) {
                    demoResponse = "Pour un problème neurologique, je vous recommande de consulter un neurologue. Voulez-vous que je cherche un spécialiste pour vous ?";
                } else {
                    demoResponse = "For a neurological problem, I recommend seeing a Neurologist. Shall I search for one?";
                }
            } else if (/\b(fr|french)\b/i.test(lowerMsg) || /\b(quel|trouver)\b/i.test(lowerMsg)) {
                demoResponse = "Je peux vous aider à trouver le bon spécialiste. Pouvez-vous préciser vos symptômes ou le type de médecin recherché ?";
            } else {
                demoResponse = "I can help you find the right doctor. Could you specify your symptoms or the type of specialist you need?";
            }
        } else if (isAppointment) {
            if (/[\u0600-\u06FF]/.test(message)) {
                demoResponse = "يمكنني مساعدتك في تنظيم ذلك. ما هو الموعد المفضل لديك؟";
            } else if (/\b(rendez-vous|réserver)\b/i.test(lowerMsg)) {
                demoResponse = "Je peux vous aider à organiser cela. Quelle serait votre disponibilité préférée ?";
            } else {
                demoResponse = "I can help you organize that. When would you prefer?";
            }
        } else if (isConnectionQuery) {
            if (/[\u0600-\u06FF]/.test(message)) {
                demoResponse = "لربط حسابك بطبيب، يرجى تقديم اسم الطبيب.";
            } else {
                demoResponse = "To connect with a doctor, please provide their name so I can send a request.";
            }
        } else if (isPrescription) {
            if (/[\u0600-\u06FF]/.test(message)) {
                demoResponse = "مفهوم. هل تريد مني التحقق من توفر دوائك أو طلب تجديد؟";
            } else if (/\b(ordonnance|médicament)\b/i.test(lowerMsg)) {
                demoResponse = "Compris. Voulez-vous que je vérifie la disponibilité de vos médicaments ou que je demande un renouvellement ?";
            } else {
                demoResponse = "Understood. Do you want me to check the availability of your medication or request a refill?";
            }
        } else if (isGratitude) {
            if (/[\u0600-\u06FF]/.test(message)) {
                demoResponse = "على الرحب والسعة. اعتن بنفسك جيدا. هل هناك شيء آخر؟";
            } else if (/\b(merci)\b/i.test(lowerMsg)) {
                demoResponse = "Je vous en prie. Prenez bien soin de vous. Y a-t-il autre chose ?";
            } else {
                demoResponse = "You're welcome. Take care. Is there anything else?";
            }
        } else if (isHelp) {
            if (/[\u0600-\u06FF]/.test(message)) {
                demoResponse = "أنا مساعدك الطبي. يمكنني مساعدتك في تحليل الأعراض أو حجز المواعيد أو إدارة الوصفات الطبية الخاصة بك.";
            } else if (/\b(aide|comment)\b/i.test(lowerMsg)) {
                demoResponse = "Je suis votre assistant médical. Je peux vous aider à analyser vos symptômes, prendre rendez-vous ou gérer vos ordonnances.";
            } else {
                demoResponse = "I am your medical assistant. I can help you analyze symptoms, book appointments, or manage prescriptions.";
            }
        } else if (isGreeting) {
            if (/[\u0600-\u06FF]/.test(message) || /\b(salam|marhaba|ahlan)\b/i.test(lowerMsg)) {
                demoResponse = "مرحباً! أنا مساعدك الطبي الافتراضي. كيف يمكنني مساعدتك اليوم؟";
            } else if (/\b(bonjour|salut)\b/i.test(lowerMsg)) {
                demoResponse = "Bonjour ! Je suis votre assistant médical virtuel. Comment puis-je vous aider aujourd'hui ?";
            } else {
                demoResponse = "Hello! I am your virtual medical assistant. How can I help you today?";
            }
        } else {
            // Smart Continuity Fallback
            if (isNegation) {
                if (/[\u0600-\u06FF]/.test(message)) {
                    demoResponse = "فهمت. هل لديك أسئلة أخرى؟";
                } else if (/\b(non|pas|aucun)\b/i.test(lowerMsg)) {
                    demoResponse = "Entendu. Avez-vous d'autres questions ?";
                } else {
                    demoResponse = "Understood. Do you have any other questions?";
                }
            } else if (isQuestion) {
                if (/[\u0600-\u06FF]/.test(message)) {
                    demoResponse = "هذا سؤال ممتاز. في وضع العرض التوضيحي، إمكانيات التحليل لدي محدودة، ولكني أستمع إليك إذا كان لديك أعراض تود وصفها.";
                } else if (lowerMsg.includes('?')) { // simplistic French check fallback
                    demoResponse = "C'est une excellente question. En mode démonstration, mes capacités d'analyse sont limitées, mais je vous écoute si vous avez des symptômes à décrire.";
                } else {
                    demoResponse = "That's a great question. In demo mode, my analysis capabilities are limited, but I'm listening if you have symptoms to describe.";
                }
            } else if (message.length > 30) {
                if (/[\u0600-\u06FF]/.test(message)) {
                    demoResponse = "شكرا لهذه التفاصيل. سأضيفها إلى ملفك. هل هناك أعراض أخرى أو معلومات مهمة تود إضافتها؟";
                } else {
                    demoResponse = "Merci pour ces précisions. Je les ajoute à votre dossier. Y a-t-il d'autres symptômes ou informations importantes à noter ?";
                }
            } else if (/\b(yes|yeah|yep|sure|okay|ok)\b/i.test(lowerMsg)) {
                // Affirmative English response
                demoResponse = "Great! Could you tell me more about your symptoms or what brings you here today?";
            } else if (/\b(oui|ouais|d'accord|ok)\b/i.test(lowerMsg)) {
                // Affirmative French response
                demoResponse = "D'accord. Pouvez-vous m'en dire un peu plus ?";
            } else {
                // Generic fallback - detect language
                if (/[\u0600-\u06FF]/.test(message)) {
                    demoResponse = "حسنا. هل يمكنك إخباري بالمزيد؟";
                } else if (/\b(je|vous|le|la|de|un|une)\b/i.test(lowerMsg)) {
                    // French common words detected
                    demoResponse = "D'accord. Pouvez-vous m'en dire un peu plus ?";
                } else {
                    // Default to English
                    demoResponse = "I see. Could you tell me more?";
                }
            }
        }

        return NextResponse.json({
            response: demoResponse,
            role: "assistant",
            details: "Mode Démo (Fallback)"
        });
    }
}
