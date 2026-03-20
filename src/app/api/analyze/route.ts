import { NextRequest, NextResponse } from "next/server";
import { parseEmergencyIntent } from "@/lib/gemini";

/**
 * POST /api/analyze - Accepts raw transcript text and returns a structured EmergencyState JSON.
 */
export async function POST(req: NextRequest) {
  try {
    const { transcript, imageBase64 } = await req.json();

    if ((!transcript || transcript.trim().length < 3) && !imageBase64) {
      return NextResponse.json({ error: "A valid transcript or image is required." }, { status: 400 });
    }

    const emergencyState = await parseEmergencyIntent(transcript || "", imageBase64);
    return NextResponse.json(emergencyState, { status: 200 });
  } catch (error) {
    console.error("[API/analyze] Error:", error);
    return NextResponse.json({ error: "Internal server error. Please try again." }, { status: 500 });
  }
}
