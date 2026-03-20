import { NextRequest, NextResponse } from "next/server";
import { parseEmergencyIntent } from "@/lib/gemini";

/**
 * POST /api/analyze - Accepts raw transcript text and returns a structured EmergencyState JSON.
 */
export async function POST(req: NextRequest) {
  try {
    const { transcript } = await req.json();

    if (!transcript || typeof transcript !== "string" || transcript.trim().length < 3) {
      return NextResponse.json({ error: "A valid transcript is required." }, { status: 400 });
    }

    const emergencyState = await parseEmergencyIntent(transcript);
    return NextResponse.json(emergencyState, { status: 200 });
  } catch (error) {
    console.error("[API/analyze] Error:", error);
    return NextResponse.json({ error: "Internal server error. Please try again." }, { status: 500 });
  }
}
