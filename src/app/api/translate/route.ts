import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { text, targetLanguage } = await req.json();

    if (!text || typeof text !== "string") {
      return NextResponse.json({ error: "Text is required for translation." }, { status: 400 });
    }
    if (!targetLanguage || typeof targetLanguage !== "string") {
      return NextResponse.json({ error: "Target language code is required." }, { status: 400 });
    }

    const apiKey = process.env.GOOGLE_CLOUD_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Missing Google Cloud API Key for Translation." }, { status: 500 });
    }

    // Call Google Cloud Translation API (Basic REST, highly efficient)
    const response = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        q: text,
        target: targetLanguage,
      }),
    });

    if (!response.ok) {
      const err = await response.json();
      console.error("[Translation Error]", err);
      return NextResponse.json({ error: "Failed to translate text." }, { status: response.status });
    }

    const data = await response.json();
    const translatedText = data.data?.translations?.[0]?.translatedText || text;

    return NextResponse.json({ translatedText }, { status: 200 });
  } catch (error) {
    console.error("[API/translate] Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
