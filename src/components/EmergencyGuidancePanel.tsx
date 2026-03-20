"use client";

import { EmergencyState, GuidanceStep, SeverityLevel } from "@/domain/EmergencyState";
import { MapView } from "@/components/MapView";

interface Props {
  emergency: EmergencyState;
  userLocation: { lat: number; lng: number } | null;
  onStepComplete: (stepId: string) => void;
  onReset: () => void;
}

const severityColors: Record<SeverityLevel, { badge: string; border: string; label: string }> = {
  LOW: { badge: "bg-emerald-700 text-emerald-100", border: "border-emerald-500", label: "LOW" },
  MEDIUM: { badge: "bg-amber-600 text-amber-100", border: "border-amber-500", label: "MEDIUM" },
  HIGH: { badge: "bg-red-700 text-red-100", border: "border-red-500", label: "HIGH" },
  CRITICAL: { badge: "bg-red-950 text-red-200 animate-pulse", border: "border-red-400", label: "🚨 CRITICAL" },
};

/** Renders the structured emergency guidance returned by the AI Bridge. */
export function EmergencyGuidancePanel({ emergency, userLocation, onStepComplete, onReset }: Props) {
  const sev = severityColors[emergency.severity as SeverityLevel] ?? severityColors.HIGH;
  const completedCount = emergency.guidanceSteps.filter((s) => s.isCompleted).length;
  const total = emergency.guidanceSteps.length;
  const progress = total > 0 ? Math.round((completedCount / total) * 100) : 0;

  return (
    <section aria-label="Emergency Guidance" className="w-full flex flex-col gap-5">
      {/* Alert header */}
      <div className={`rounded-2xl border-2 ${sev.border} bg-gray-900/80 backdrop-blur p-5 flex flex-col gap-3`}>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest ${sev.badge}`}>
              {sev.label}
            </span>
            <h2 className="text-2xl font-black text-white">{emergency.primaryCondition}</h2>
          </div>
          <button
            onClick={onReset}
            aria-label="Start new emergency"
            className="text-xs text-gray-400 hover:text-white border border-gray-600 hover:border-gray-400 rounded-lg px-3 py-1.5 transition-colors"
          >
            ✕ New Emergency
          </button>
        </div>

        <div className="flex flex-wrap gap-4 text-sm">
          <div className="bg-gray-800 rounded-xl px-4 py-2">
            <span className="text-gray-400 text-xs uppercase tracking-wider block">Dispatch</span>
            <span className="text-white font-bold">{emergency.suggestedDispatch}</span>
          </div>
          <div className="bg-gray-800 rounded-xl px-4 py-2">
            <span className="text-gray-400 text-xs uppercase tracking-wider block">Steps Done</span>
            <span className="text-white font-bold">{completedCount}/{total}</span>
          </div>
        </div>

        {/* Progress bar */}
        <div>
          <div className="flex justify-between text-xs text-gray-400 mb-1">
            <span>Triage Progress</span>
            <span>{progress}%</span>
          </div>
          <div className="w-full h-3 bg-gray-700 rounded-full overflow-hidden" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Triage progress">
            <div className="h-full bg-gradient-to-r from-red-500 to-orange-400 rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>

      {/* Two column: steps + map */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Guidance Steps */}
        <div className="flex flex-col gap-3">
          <h3 className="text-gray-300 text-sm font-semibold uppercase tracking-wider">Step-by-Step Guidance</h3>
          <ol className="flex flex-col gap-2" aria-label="Emergency guidance steps">
            {emergency.guidanceSteps.map((step, idx) => (
              <GuidanceStepCard key={step.id} step={step} index={idx} onComplete={onStepComplete} />
            ))}
          </ol>
        </div>

        {/* Map */}
        <div className="flex flex-col gap-3">
          <h3 className="text-gray-300 text-sm font-semibold uppercase tracking-wider">Your Location</h3>
          <MapView userLocation={userLocation} emergencyCondition={emergency.primaryCondition} />
        </div>
      </div>

      {/* Call to Action */}
      <a
        href="tel:112"
        aria-label="Call emergency services 112"
        className="flex items-center justify-center gap-3 bg-red-600 hover:bg-red-500 text-white text-xl font-extrabold rounded-2xl py-5 transition-colors shadow-lg shadow-red-900/50 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-400"
      >
        <span aria-hidden="true">📞</span> CALL 112 — Emergency Services
      </a>
    </section>
  );
}

/** Single actionable triage step card. */
function GuidanceStepCard({ step, index, onComplete }: { step: GuidanceStep; index: number; onComplete: (id: string) => void }) {
  return (
    <li
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 transition-all duration-300 cursor-pointer
        ${step.isCompleted ? "border-emerald-700 bg-emerald-950/40 opacity-60" : "border-gray-700 bg-gray-900/60 hover:border-gray-500"}
      `}
      onClick={() => !step.isCompleted && onComplete(step.id)}
      role="button"
      aria-label={`Step ${index + 1}: ${step.instruction} ${step.isCompleted ? "(completed)" : "(tap to mark done)"}`}
      tabIndex={0}
      onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !step.isCompleted) onComplete(step.id); }}
    >
      <span className={`flex-shrink-0 w-7 h-7 rounded-full text-sm font-bold flex items-center justify-center mt-0.5
        ${step.isCompleted ? "bg-emerald-600 text-white" : "bg-gray-700 text-gray-300"}`}
        aria-hidden="true"
      >
        {step.isCompleted ? "✓" : index + 1}
      </span>
      <p className={`text-sm leading-relaxed ${step.isCompleted ? "line-through text-gray-500" : "text-white"}`}>
        {step.instruction}
      </p>
    </li>
  );
}
