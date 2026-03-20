import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";
import type { Schema } from "@google/generative-ai";
import { EmergencyState } from "@/domain/EmergencyState";

// Initialize the API securely on the server
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

const emergencySchema: Schema = {
  type: SchemaType.OBJECT,
  properties: {
    severity: {
      type: SchemaType.STRING,
      description: "Severity of the emergency: LOW, MEDIUM, HIGH, or CRITICAL",
    },
    primaryCondition: {
      type: SchemaType.STRING,
      description: "The main identified emergency, e.g., 'Cardiac Arrest' or 'Fire'",
    },
    suggestedDispatch: {
      type: SchemaType.STRING,
      description: "Which services need to be dispatched e.g., 'Ambulance', 'Police, Fire'",
    },
    guidanceSteps: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          id: { type: SchemaType.STRING },
          instruction: { type: SchemaType.STRING, description: "Short, actionable step for the user to perform" },
          isCompleted: { type: SchemaType.BOOLEAN },
        },
      },
      description: "Step by step instructions for the user to survive/help",
    },
  },
  required: ["severity", "primaryCondition", "suggestedDispatch", "guidanceSteps"],
};

/**
 * Parses unstructured input (audio transcript, text) and converts it to a structured EmergencyState payload.
 * @param input The raw chaotic text or audio transcription
 * @returns The structured JSON representing the emergency
 */
export async function parseEmergencyIntent(input: string): Promise<Partial<EmergencyState>> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Missing GEMINI_API_KEY in environment");
  }

  const prompt = `
    You are an expert 911 dispatcher AI. Your job is to listen to chaotic or panicked human input and instantly output a structured JSON response.
    Input: "${input}"
    Analyze the situation and provide the structured triage JSON. Make sure guidanceSteps have unique string IDs.
  `;

  const result = await model.generateContent({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.1,
      responseMimeType: "application/json",
      responseSchema: emergencySchema,
    },
  });

  const responseText = result.response.text();
  const parsed = JSON.parse(responseText);

  return {
    id: crypto.randomUUID(),
    timestamp: new Date(),
    isActive: true,
    transcriptionLog: [input],
    ...parsed,
  };
}
