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
 * Parses unstructured input (audio transcript, text, or image) and converts it to a structured EmergencyState payload.
 * @param input The raw chaotic text or audio transcription
 * @param imageBase64 Optional base64 encoded image for multimodal analysis
 * @returns The structured JSON representing the emergency
 */
export async function parseEmergencyIntent(input: string, imageBase64?: string): Promise<Partial<EmergencyState>> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Missing GEMINI_API_KEY in environment");
  }

  const prompt = `
    You are an expert 911 dispatcher AI. Your job is to listen to chaotic or panicked human input and instantly output a structured JSON response.
    Input Analysis context: "${input || "User uploaded an image of their emergency."}"
    If an image is provided, analyze the visual scene (e.g., injuries, fire, danger) and provide the structured triage JSON. Make sure guidanceSteps have unique string IDs.
  `;

  const parts: any[] = [{ text: prompt }];

  if (imageBase64) {
    // Determine mime type from base64 string prefix or default to jpeg
    let mimeType = "image/jpeg";
    let base64Data = imageBase64;
    
    if (imageBase64.includes("data:image")) {
      const match = imageBase64.match(/^data:(image\/[a-zA-Z+]+);base64,(.*)$/);
      if (match) {
        mimeType = match[1];
        base64Data = match[2];
      }
    }

    parts.push({
      inlineData: {
        data: base64Data,
        mimeType: mimeType,
      },
    });
  }

  const result = await model.generateContent({
    contents: [{ role: "user", parts }],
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
    transcriptionLog: [input || "Image Uploaded"],
    ...parsed,
  };
}
