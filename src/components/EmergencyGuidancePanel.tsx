"use client";

import React, { useState, useCallback, useMemo } from "react";
import { EmergencyState, GuidanceStep, SeverityLevel } from "@/domain/EmergencyState";
import { MapView } from "@/components/MapView";
import { Check, Phone, ArrowLeft, ShieldAlert, Volume2, Globe, Loader2 } from "lucide-react";

interface Props {
  emergency: EmergencyState;
  userLocation: { lat: number; lng: number } | null;
  onStepComplete: (stepId: string) => void;
  onReset: () => void;
}

const severityConfig: Record<SeverityLevel, { banner: string; text: string; label: string }> = {
  LOW: { banner: "bg-emerald-600", text: "text-emerald-50", label: "LOW PRIORITY" },
  MEDIUM: { banner: "bg-amber-500", text: "text-amber-950", label: "MEDIUM PRIORITY" },
  HIGH: { banner: "bg-red-600", text: "text-white", label: "URGENT" },
  CRITICAL: { banner: "bg-red-700 animate-pulse", text: "text-white", label: "🚨 CRITICAL EMERGENCY" },
};

const LANGUAGES = [
  { code: "en-US", label: "English" },
  { code: "es-ES", label: "Español" },
  { code: "fr-FR", label: "Français" },
  { code: "hi-IN", label: "हिंदी" },
];

/** Renders the structured emergency guidance returned by the AI Bridge. */
export const EmergencyGuidancePanel = React.memo(function EmergencyGuidancePanel({ emergency, userLocation, onStepComplete, onReset }: Props) {
  const [lang, setLang] = useState("en-US");
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [isTranslating, setIsTranslating] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);

  const sev = severityConfig[emergency.severity as SeverityLevel] ?? severityConfig.HIGH;
  const completedCount = emergency.guidanceSteps.filter((s) => s.isCompleted).length;
  const total = emergency.guidanceSteps.length;
  const progress = total > 0 ? Math.round((completedCount / total) * 100) : 0;

  // Handle Translations
  const handleLanguageChange = async (newLang: string) => {
    setLang(newLang);
    if (newLang === "en-US") return; // Default, no translation needed
    
    setIsTranslating(true);
    const newTrans: Record<string, string> = {};
    
    try {
      // Translate Primary Condition
      const condRes = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: emergency.primaryCondition, targetLanguage: newLang.split("-")[0] })
      });
      if (condRes.ok) {
        newTrans["primary"] = (await condRes.json()).translatedText;
      }

      // Translate Steps concurrently
      await Promise.all(emergency.guidanceSteps.map(async (step) => {
        const stepRes = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: step.instruction, targetLanguage: newLang.split("-")[0] })
        });
        if (stepRes.ok) {
          newTrans[step.id] = (await stepRes.json()).translatedText;
        }
      }));

      setTranslations(newTrans);
    } catch (err) {
      console.error("Translation failed", err);
    } finally {
      setIsTranslating(false);
    }
  };

  // Handle Text-to-Speech
  const playTTS = async (id: string, text: string) => {
    if (playingId) return; // Wait for current to finish
    setPlayingId(id);
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, languageCode: lang })
      });
      const { audioContent } = await res.json();
      if (audioContent) {
        const audio = new Audio(`data:audio/mp3;base64,${audioContent}`);
        audio.onended = () => setPlayingId(null);
        await audio.play();
      } else {
        setPlayingId(null);
      }
    } catch (err) {
      console.error("TTS failed", err);
      setPlayingId(null);
    }
  };

  return (
    <section aria-label="Emergency Guidance" className="w-full flex flex-col h-full min-h-[100svh] relative bg-[#0A0E17]">
      {/* STICKY TOP HEADER */}
      <header className={`sticky top-0 z-50 w-full ${sev.banner} ${sev.text} px-4 py-3 shadow-lg flex flex-col gap-1`}>
        <div className="flex items-center justify-between">
          <button onClick={onReset} className="flex items-center gap-1 text-sm font-medium opacity-80 hover:opacity-100 transition-opacity">
            <ArrowLeft className="w-4 h-4" /> Reset
          </button>
          
          {/* Language Selector */}
          <div className="flex items-center gap-2 bg-black/20 rounded-lg px-2 py-1">
            <Globe className="w-4 h-4 opacity-80" />
            <select 
              value={lang} 
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="bg-transparent text-sm font-bold outline-none cursor-pointer"
            >
              {LANGUAGES.map(l => <option key={l.code} value={l.code} className="text-black">{l.label}</option>)}
            </select>
          </div>
        </div>
        
        <h2 className="text-2xl sm:text-3xl font-black mt-1 leading-tight tracking-tight flex items-center gap-2">
          {isTranslating ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
          {translations["primary"] || emergency.primaryCondition}
        </h2>
        
        {/* Progress Bar inside Header */}
        <div className="mt-3 w-full bg-black/20 h-1.5 rounded-full overflow-hidden">
          <div className="h-full bg-white transition-all duration-500 rounded-full" style={{ width: `${progress}%` }} />
        </div>
      </header>

      {/* SCROLLABLE CONTENT (Cards and Map) */}
      <div className="flex-1 overflow-y-auto px-4 py-6 pb-32 max-w-2xl mx-auto w-full flex flex-col gap-6">
        
        {/* Dispatch Info */}
        <div className="flex items-center gap-3 bg-blue-900/20 border border-blue-900/50 rounded-2xl p-4">
          <ShieldAlert className="text-blue-500 w-8 h-8 flex-shrink-0" />
          <div>
            <p className="text-blue-400 text-xs font-bold uppercase tracking-wider">Suggested Dispatch</p>
            <p className="text-white font-medium text-lg">{emergency.suggestedDispatch}</p>
          </div>
        </div>

        {/* Guidance Steps */}
        <div className="flex flex-col gap-4">
          <h3 className="text-gray-400 text-sm font-bold uppercase tracking-widest">
            {isTranslating ? "Translating Action Checklist..." : "Action Checklist"}
          </h3>
          <div className="flex flex-col gap-3" role="list">
            {emergency.guidanceSteps.map((step, idx) => (
              <GuidanceStepCard 
                key={step.id} 
                step={step} 
                index={idx} 
                translatedText={translations[step.id]}
                isTranslating={isTranslating}
                onComplete={onStepComplete} 
                onPlayTTS={(text) => playTTS(step.id, text)}
                isPlaying={playingId === step.id}
              />
            ))}
          </div>
        </div>

        {/* Map Context */}
        <div className="flex flex-col gap-4 mt-2">
           <h3 className="text-gray-400 text-sm font-bold uppercase tracking-widest">Location Context</h3>
           <div className="rounded-2xl overflow-hidden border border-gray-800 shadow-2xl h-64">
              <MapView userLocation={userLocation} emergencyCondition={emergency.primaryCondition} />
           </div>
        </div>
      </div>

      {/* STICKY BOTTOM ACTION */}
      <div className="fixed bottom-0 left-0 w-full p-4 bg-gradient-to-t from-[#0A0E17] via-[#0A0E17]/90 to-transparent pt-12 z-50 pointer-events-none">
        <div className="max-w-xl mx-auto pointer-events-auto">
          <a
            href="tel:112"
            aria-label="Call emergency services 112"
            className="flex items-center justify-center gap-3 w-full bg-[#FF3B30] active:bg-red-700 text-white text-xl md:text-2xl font-black tracking-wide rounded-[32px] py-5 shadow-[0_10px_40px_rgba(255,59,48,0.4)] transition-transform active:scale-95"
          >
            <Phone className="w-7 h-7 fill-current" /> 
            CALL 112
          </a>
        </div>
      </div>
    </section>
  );
});

/** Atomic actionable triage step card. */
const GuidanceStepCard = React.memo(function GuidanceStepCard({ 
  step, index, translatedText, isTranslating, onComplete, onPlayTTS, isPlaying 
}: { 
  step: GuidanceStep; index: number; translatedText?: string; isTranslating: boolean; onComplete: (id: string) => void; onPlayTTS: (text: string) => void; isPlaying: boolean;
}) {
  const displayText = translatedText || step.instruction;

  return (
    <div
      onClick={() => !step.isCompleted && onComplete(step.id)}
      role="listitem"
      tabIndex={0}
      aria-label={`Step ${index + 1}: ${displayText}. ${step.isCompleted ? "Completed." : "Tap to complete."}`}
      className={`relative overflow-hidden flex items-center gap-4 p-4 pr-14 rounded-2xl border transition-all duration-300 cursor-pointer select-none
        ${step.isCompleted 
          ? "bg-[#1A2235] border-transparent opacity-50" 
          : "bg-[#1f2937] border-gray-700 hover:border-gray-500 shadow-lg"}
      `}
    >
      {/* Left status strip */}
      <div className={`absolute left-0 top-0 bottom-0 w-1.5 transition-colors ${step.isCompleted ? "bg-[#30D158]" : "bg-amber-500"}`} />
      
      {/* Checkbox / Index indicator */}
      <div className={`flex-shrink-0 w-8 h-8 rounded-full border-2 flex items-center justify-center transition-colors
        ${step.isCompleted ? "bg-[#30D158] border-[#30D158] text-[#0A0E17]" : "border-gray-500 text-gray-400"}
      `}>
        {step.isCompleted ? <Check className="w-5 h-5 stroke-[3]" /> : <span className="text-sm font-bold">{index + 1}</span>}
      </div>

      {/* Instruction text */}
      <p className={`flex-1 text-lg md:text-xl font-medium leading-snug transition-colors ${step.isCompleted ? "text-gray-500 line-through" : "text-white"}`}>
        {isTranslating && !translatedText ? "..." : displayText}
      </p>

      {/* TTS Read Aloud Button */}
      <button 
        onClick={(e) => { e.stopPropagation(); onPlayTTS(displayText); }}
        disabled={isPlaying}
        aria-label="Read step aloud"
        className={`absolute right-4 p-2 rounded-full transition-colors ${isPlaying ? "bg-blue-600/30 text-blue-400 animate-pulse" : "bg-gray-800 text-gray-400 hover:text-white"}`}
      >
        <Volume2 className="w-5 h-5" />
      </button>
    </div>
  );
});
