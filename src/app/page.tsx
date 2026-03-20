"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { EmergencyState, GuidanceStep, SeverityLevel } from "@/domain/EmergencyState";
import { EmergencyGuidancePanel } from "@/components/EmergencyGuidancePanel";
import { MapView } from "@/components/MapView";

/** The entry‑point page for SafePath. Handles microphone capture and orchestrates the AI Bridge flow. */
export default function HomePage() {
  const [isListening, setIsListening] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [emergency, setEmergency] = useState<EmergencyState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Request geolocation on mount
  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setUserLocation({ lat: 28.6139, lng: 77.209 }) // Delhi default
    );
  }, []);

  const analyzeTranscript = useCallback(async (text: string) => {
    if (!text.trim()) return;
    setIsAnalyzing(true);
    setError(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: text }),
      });
      if (!res.ok) throw new Error("API request failed");
      const data = await res.json();
      setEmergency(data as EmergencyState);
    } catch {
      setError("Failed to analyze emergency. Please check API key and try again.");
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  const startListening = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Your browser does not support voice input. Please type below.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let fullTranscript = "";
      for (let i = 0; i < event.results.length; i++) {
        fullTranscript += event.results[i][0].transcript;
      }
      setTranscript(fullTranscript);
      // Auto-submit after 2s of silence
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = setTimeout(() => {
        recognition.stop();
      }, 2500);
    };

    recognition.onend = () => {
      setIsListening(false);
      setTranscript((t) => {
        if (t.trim()) analyzeTranscript(t);
        return t;
      });
    };

    recognition.onerror = () => {
      setIsListening(false);
      setError("Microphone access denied or not available.");
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
    setTranscript("");
    setEmergency(null);
    setError(null);
  }, [analyzeTranscript]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  const toggleListening = useCallback(() => {
    if (isListening) stopListening();
    else startListening();
  }, [isListening, startListening, stopListening]);

  const handleStepComplete = useCallback((stepId: string) => {
    setEmergency((prev) => {
      if (!prev) return prev;
      return { ...prev, guidanceSteps: prev.guidanceSteps.map((s) => s.id === stepId ? { ...s, isCompleted: true } : s) };
    });
  }, []);

  const handleReset = useCallback(() => {
    setEmergency(null);
    setTranscript("");
    setError(null);
    setIsListening(false);
  }, []);

  const severityGradient: Record<SeverityLevel, string> = {
    LOW: "from-emerald-900 via-gray-950 to-gray-950",
    MEDIUM: "from-amber-900 via-gray-950 to-gray-950",
    HIGH: "from-red-900 via-gray-950 to-gray-950",
    CRITICAL: "from-red-950 via-red-900 to-gray-950",
  };

  const bgClass = emergency ? severityGradient[emergency.severity as SeverityLevel] || "from-gray-950 to-gray-950" : "from-gray-950 to-gray-900";

  return (
    <main
      className={`min-h-screen bg-gradient-to-br ${bgClass} transition-all duration-1000 flex flex-col`}
      role="main"
      aria-label="SafePath Emergency Bridge"
    >
      {/* ARIA Live Region for Screen Readers */}
      <div aria-live="assertive" aria-atomic="true" className="sr-only" id="live-announcer">
        {emergency ? `Emergency detected: ${emergency.primaryCondition}. Severity: ${emergency.severity}. ${emergency.guidanceSteps[0]?.instruction ?? ""}` : ""}
        {isListening ? "Listening for emergency. Speak now." : ""}
        {isAnalyzing ? "Analyzing emergency situation..." : ""}
      </div>

      <div className="flex-1 flex flex-col items-center justify-start px-4 py-6 gap-6 max-w-5xl mx-auto w-full">
        {/* HEADER */}
        <header className="text-center w-full">
          <div className="flex items-center justify-center gap-3 mb-1">
            <span className="text-4xl" aria-hidden="true">🆘</span>
            <h1 className="text-4xl font-black tracking-tight text-white drop-shadow-lg">
              Safe<span className="text-red-400">Path</span>
            </h1>
          </div>
          <p className="text-gray-400 text-sm max-w-md mx-auto">
            Universal Emergency Bridge · Speak, describe, or type your emergency
          </p>
        </header>

        {/* MAIN PANIC BUTTON */}
        {!emergency && !isAnalyzing && (
          <section className="flex flex-col items-center gap-5 w-full">
            <button
              id="panic-button"
              onClick={toggleListening}
              aria-pressed={isListening}
              aria-label={isListening ? "Stop recording emergency" : "Activate emergency listener"}
              className={`
                relative w-48 h-48 rounded-full font-extrabold text-xl tracking-widest uppercase
                transition-all duration-300 shadow-2xl focus:outline-none focus-visible:ring-4 focus-visible:ring-red-400
                ${isListening
                  ? "bg-red-600 text-white scale-95 shadow-red-500/60 animate-pulse"
                  : "bg-red-700 hover:bg-red-600 text-white hover:scale-105 shadow-red-900/80"}
              `}
            >
              {isListening ? (
                <>
                  <span className="block text-5xl mb-1" aria-hidden="true">🎙️</span>
                  <span>Listening…</span>
                  <span className="absolute inset-0 rounded-full border-4 border-red-400 animate-ping opacity-60" aria-hidden="true" />
                </>
              ) : (
                <>
                  <span className="block text-5xl mb-1" aria-hidden="true">🆘</span>
                  <span>EMERGENCY</span>
                </>
              )}
            </button>

            {/* Transcript bubble */}
            {transcript && (
              <div className="bg-gray-800/80 border border-gray-600 rounded-2xl px-5 py-3 max-w-lg w-full backdrop-blur-sm">
                <p className="text-gray-300 text-sm italic">"{transcript}"</p>
              </div>
            )}

            {/* Manual text input fallback */}
            <div className="w-full max-w-lg flex flex-col gap-2">
              <label htmlFor="manual-input" className="text-gray-400 text-xs font-medium uppercase tracking-wider">
                Or type your emergency
              </label>
              <div className="flex gap-2">
                <textarea
                  id="manual-input"
                  className="flex-1 bg-gray-800 border border-gray-600 text-white rounded-xl p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-red-500 placeholder-gray-500"
                  rows={2}
                  placeholder="e.g. My friend is not breathing after falling…"
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      analyzeTranscript(transcript);
                    }
                  }}
                />
                <button
                  id="analyze-button"
                  onClick={() => analyzeTranscript(transcript)}
                  disabled={!transcript.trim()}
                  aria-label="Analyze emergency"
                  className="bg-red-600 hover:bg-red-500 disabled:opacity-40 text-white font-bold rounded-xl px-4 transition-colors"
                >
                  →
                </button>
              </div>
            </div>

            {error && (
              <div role="alert" className="bg-red-900/50 border border-red-600 text-red-300 rounded-xl px-4 py-3 text-sm max-w-lg w-full">
                ⚠️ {error}
              </div>
            )}
          </section>
        )}

        {/* ANALYZING STATE */}
        {isAnalyzing && (
          <section aria-label="Analyzing emergency" className="flex flex-col items-center gap-4 py-8">
            <div className="w-20 h-20 rounded-full border-4 border-red-500 border-t-transparent animate-spin" aria-hidden="true" />
            <p className="text-white text-xl font-bold animate-pulse tracking-wide">Analyzing Emergency…</p>
            <p className="text-gray-400 text-sm text-center max-w-sm">
              Gemini AI is parsing your input and preparing life-saving guidance.
            </p>
            {transcript && (
              <div className="bg-gray-800/70 border border-gray-700 rounded-xl px-4 py-2 text-gray-300 text-sm italic max-w-lg">
                "{transcript}"
              </div>
            )}
          </section>
        )}

        {/* EMERGENCY GUIDANCE */}
        {emergency && !isAnalyzing && (
          <EmergencyGuidancePanel
            emergency={emergency}
            userLocation={userLocation}
            onStepComplete={handleStepComplete}
            onReset={handleReset}
          />
        )}
      </div>

      <footer className="text-center text-gray-700 text-xs py-3">
        SafePath · Powered by Gemini AI · Press EMERGENCY to begin
      </footer>
    </main>
  );
}
