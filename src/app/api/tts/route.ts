import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { text, languageCode = "en-US" } = await req.json();

    if (!text || typeof text !== "string") {
      return NextResponse.json({ error: "Text is required for TTS." }, { status: 400 });
    }

    const apiKey = process.env.GOOGLE_CLOUD_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Missing Google Cloud API Key for TTS." }, { status: 500 });
    }

    // Call Google Cloud Text-to-Speech REST API (Efficiency: directly fetch, no bloated SDK)
    const response = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        input: { text },
        voice: {
          languageCode,
          name: languageCode === "en-US" ? "en-US-Journey-F" : `${languageCode}-Standard-A`, 
        },
        audioConfig: {
          audioEncoding: "MP3",
          speakingRate: 1.05, // Slightly faster for emergencies
        },
      }),
    });

    if (!response.ok) {
      const err = await response.json();
      console.error("[TTS Error]", err);
      return NextResponse.json({ error: "Failed to synthesize speech." }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json({ audioContent: data.audioContent }, { status: 200 });
  } catch (error) {
    console.error("[API/tts] Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
