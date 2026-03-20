"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { EmergencyState, SeverityLevel } from "@/domain/EmergencyState";
import { EmergencyGuidancePanel } from "@/components/EmergencyGuidancePanel";
import { Mic, Send, AlertTriangle, Loader2, Camera, X } from "lucide-react";

/** The entry‑point page for SafePath. Handles microphone capture and orchestrates the AI Bridge flow. */
export default function HomePage() {
  const [isListening, setIsListening] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [emergency, setEmergency] = useState<EmergencyState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Request geolocation on mount
  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setUserLocation({ lat: 28.6139, lng: 77.209 }) // Delhi default
    );
  }, []);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImageBase64(reader.result as string);
    reader.readAsDataURL(file);
  };

  const analyzeContext = useCallback(async (text: string, image?: string | null) => {
    if (!text.trim() && !image) return;
    setIsAnalyzing(true);
    setError(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: text, imageBase64: image }),
      });
      if (!res.ok) throw new Error("API request failed");
      const data = await res.json();
      setEmergency(data as EmergencyState);
    } catch {
      setError("Failed to analyze emergency. Please check your connection and try again.");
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
      // Auto-submit after 2.5s of silence
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = setTimeout(() => {
        recognition.stop();
      }, 2500);
    };

    recognition.onend = () => {
      setIsListening(false);
      setTranscript((t) => {
        if (t.trim() || imageBase64) analyzeContext(t, imageBase64);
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
    
    // Haptic feedback
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(200);
  }, [analyzeContext, imageBase64]);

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
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(50);
  }, []);

  const handleReset = useCallback(() => {
    setEmergency(null);
    setTranscript("");
    setImageBase64(null);
    setError(null);
    setIsListening(false);
  }, []);

  return (
    <main
      className="min-h-screen bg-black transition-colors duration-1000 flex flex-col items-center justify-center relative"
      role="main"
      aria-label="SafePath Emergency Bridge"
    >
      {/* ARIA Live Region */}
      <div aria-live="assertive" aria-atomic="true" className="sr-only" id="live-announcer">
        {emergency ? `Emergency detected: ${emergency.primaryCondition}. Severity: ${emergency.severity}.` : ""}
        {isListening ? "Listening for emergency. Speak now." : ""}
        {isAnalyzing ? "Analyzing emergency situation..." : ""}
      </div>

      {!emergency && (
        <div className="flex-1 flex flex-col items-center justify-between px-4 py-8 max-w-lg w-full h-full min-h-[100svh]">
          
          {/* HEADER */}
          <header className="text-center w-full pt-4">
            <h1 className="text-2xl font-black tracking-tight text-white flex items-center justify-center gap-2">
              <AlertTriangle className="text-red-500 w-6 h-6" />
              Safe<span className="text-red-500">Path</span>
            </h1>
            <p className="text-gray-400 text-sm mt-1">Universal Emergency Bridge</p>
          </header>

          {/* MAIN STAGE */}
          <section className="flex flex-col items-center justify-center flex-1 w-full gap-8">
            
            {/* ANALYZING STATE */}
            {isAnalyzing ? (
              <div className="flex flex-col items-center gap-6 animate-in fade-in duration-500">
                <div className="relative">
                  <Loader2 className="w-24 h-24 text-blue-500 animate-spin" />
                  <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-2xl" />
                </div>
                <div className="text-center space-y-2">
                  <h2 className="text-white text-2xl font-bold tracking-tight">We've got you.</h2>
                  <p className="text-gray-400 text-lg">Analyzing situation...</p>
                </div>
                {imageBase64 && (
                  <img src={imageBase64} alt="Emergency capture" className="h-20 w-20 object-cover rounded-xl mt-2 border border-blue-500/50" />
                )}
                {transcript && (
                  <p className="text-gray-500 text-sm italic mt-2 max-w-xs text-center line-clamp-3">"{transcript}"</p>
                )}
              </div>
            ) : (
              /* IDLE / LISTENING STATE */
              <div className="flex flex-col items-center gap-10 w-full">
                <button
                  id="panic-button"
                  onClick={toggleListening}
                  aria-pressed={isListening}
                  aria-label={isListening ? "Stop recording emergency" : "Activate emergency listener"}
                  className={`
                    relative rounded-full flex flex-col items-center justify-center gap-2
                    transition-all duration-300 focus:outline-none select-none
                    ${isListening 
                      ? "w-40 h-40 bg-red-600/20 text-red-500 border border-red-500/50" 
                      : "w-48 h-48 bg-red-600 text-white shadow-[0_0_60px_rgba(220,38,38,0.4)] hover:bg-red-500 animate-sonar"}
                  `}
                >
                  {isListening ? (
                     <div className="flex flex-col items-center gap-3 animate-pulse">
                        <div className="flex items-end gap-1 h-8">
                          <div className="w-1.5 h-full bg-red-500 rounded-full animate-waveform" style={{ animationDelay: '0ms' }} />
                          <div className="w-1.5 h-2/3 bg-red-500 rounded-full animate-waveform" style={{ animationDelay: '150ms' }} />
                          <div className="w-1.5 h-full bg-red-500 rounded-full animate-waveform" style={{ animationDelay: '300ms' }} />
                          <div className="w-1.5 h-1/2 bg-red-500 rounded-full animate-waveform" style={{ animationDelay: '450ms' }} />
                        </div>
                        <span className="font-bold tracking-wide">Listening...</span>
                     </div>
                  ) : (
                    <>
                      <Mic className="w-12 h-12 mb-1" />
                      <span className="font-bold text-lg tracking-wide uppercase">Tap to Speak</span>
                    </>
                  )}
                </button>

                <div className="min-h-[3rem] text-center px-4">
                  {isListening && transcript ? (
                    <p className="text-white text-lg font-medium tracking-tight">"{transcript}"</p>
                  ) : isListening ? (
                    <p className="text-gray-400 text-lg">Describe the emergency clearly...</p>
                  ) : error ? (
                    <p className="text-red-400 text-sm font-medium bg-red-950/50 px-4 py-2 rounded-lg border border-red-900/50">⚠️ {error}</p>
                  ) : null}
                </div>
              </div>
            )}
          </section>

          {/* FALLBACK INPUT (Only show when idle) */}
          {!isAnalyzing && !isListening && (
            <section className="w-full pb-6 sticky bottom-0 bg-black/80 backdrop-blur-md pt-4 flex flex-col gap-2">
              
              {/* Image Preview */}
              {imageBase64 && (
                <div className="relative self-start ml-2">
                  <img src={imageBase64} alt="Upload preview" className="h-16 w-16 object-cover rounded-lg border border-gray-700" />
                  <button onClick={() => setImageBase64(null)} className="absolute -top-2 -right-2 bg-gray-800 rounded-full p-1 border border-gray-600">
                    <X className="w-3 h-3 text-gray-300" />
                  </button>
                </div>
              )}

              <div className="relative flex items-center bg-gray-900 rounded-[28px] border border-gray-800 focus-within:border-gray-600 focus-within:ring-1 focus-within:ring-gray-600 transition-all p-1.5 shadow-2xl">
                <input type="file" accept="image/*" ref={fileInputRef} className="hidden" aria-hidden="true" onChange={handleImageUpload} />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-10 h-10 rounded-full hover:bg-gray-800 flex items-center justify-center text-gray-400 hover:text-white transition-colors flex-shrink-0"
                  aria-label="Upload photo of emergency"
                >
                  <Camera className="w-5 h-5" />
                </button>
                
                <input
                  type="text"
                  id="manual-input"
                  className="flex-1 bg-transparent text-white placeholder-gray-500 px-2 h-12 outline-none text-base"
                  placeholder="Or type what happened..."
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (transcript.trim() || imageBase64)) {
                      e.preventDefault();
                      analyzeContext(transcript, imageBase64);
                    }
                  }}
                />
                <button
                  onClick={() => analyzeContext(transcript, imageBase64)}
                  disabled={!transcript.trim() && !imageBase64}
                  className="bg-blue-600 hover:bg-blue-500 disabled:bg-gray-800 disabled:text-gray-600 text-white w-12 h-12 rounded-full flex items-center justify-center transition-colors flex-shrink-0"
                  aria-label="Send emergency text"
                >
                  <Send className="w-5 h-5 ml-0.5" />
                </button>
              </div>
            </section>
          )}
        </div>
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
    </main>
  );
}
