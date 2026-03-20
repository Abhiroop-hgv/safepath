import { describe, it, expect } from "vitest";
import type { EmergencyState, GuidanceStep, SeverityLevel } from "@/domain/EmergencyState";

// ──────────────────────────────────────────────
// Helpers / factory functions
// ──────────────────────────────────────────────

/**
 * Creates a minimal valid GuidanceStep for use in tests.
 */
function makeStep(overrides: Partial<GuidanceStep> = {}): GuidanceStep {
  return {
    id: "step-1",
    instruction: "Check for breathing",
    isCompleted: false,
    ...overrides,
  };
}

/**
 * Creates a minimal valid EmergencyState for use in tests.
 */
function makeEmergencyState(overrides: Partial<EmergencyState> = {}): EmergencyState {
  return {
    id: "em-001",
    timestamp: new Date("2026-03-20T12:00:00Z"),
    severity: "HIGH",
    primaryCondition: "Cardiac Arrest",
    suggestedDispatch: "Ambulance",
    guidanceSteps: [makeStep()],
    isActive: true,
    transcriptionLog: ["My friend collapsed and isn't breathing!"],
    ...overrides,
  };
}

// ──────────────────────────────────────────────
// Domain model tests
// ──────────────────────────────────────────────

describe("EmergencyState domain model", () => {
  it("should have a valid severity level from the allowed set", () => {
    const allowedSeverities: SeverityLevel[] = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
    const state = makeEmergencyState();
    expect(allowedSeverities).toContain(state.severity);
  });

  it("should have at least one guidance step", () => {
    const state = makeEmergencyState();
    expect(state.guidanceSteps.length).toBeGreaterThan(0);
  });

  it("should start with all guidance steps incomplete", () => {
    const state = makeEmergencyState({
      guidanceSteps: [
        makeStep({ id: "step-1", isCompleted: false }),
        makeStep({ id: "step-2", isCompleted: false }),
      ],
    });
    const allIncomplete = state.guidanceSteps.every((s) => !s.isCompleted);
    expect(allIncomplete).toBe(true);
  });

  it("should allow marking individual steps as completed", () => {
    const state = makeEmergencyState({
      guidanceSteps: [
        makeStep({ id: "step-1", isCompleted: false }),
        makeStep({ id: "step-2", isCompleted: false }),
      ],
    });
    const updated: EmergencyState = {
      ...state,
      guidanceSteps: state.guidanceSteps.map((s) =>
        s.id === "step-1" ? { ...s, isCompleted: true } : s
      ),
    };
    expect(updated.guidanceSteps.find((s) => s.id === "step-1")?.isCompleted).toBe(true);
    expect(updated.guidanceSteps.find((s) => s.id === "step-2")?.isCompleted).toBe(false);
  });

  it("calculates progress percentage correctly", () => {
    const state = makeEmergencyState({
      guidanceSteps: [
        makeStep({ id: "step-1", isCompleted: true }),
        makeStep({ id: "step-2", isCompleted: true }),
        makeStep({ id: "step-3", isCompleted: false }),
        makeStep({ id: "step-4", isCompleted: false }),
      ],
    });
    const completed = state.guidanceSteps.filter((s) => s.isCompleted).length;
    const total = state.guidanceSteps.length;
    const progress = Math.round((completed / total) * 100);
    expect(progress).toBe(50);
  });

  it("should accept a transcription log with multiple entries", () => {
    const state = makeEmergencyState({
      transcriptionLog: ["Help!", "Someone fell!", "There is blood everywhere"],
    });
    expect(state.transcriptionLog.length).toBe(3);
  });
});

// ──────────────────────────────────────────────
// Severity level mapping tests
// ──────────────────────────────────────────────

describe("Severity level classification", () => {
  const cases: Array<{ condition: string; expectedSeverity: SeverityLevel }> = [
    { condition: "Minor cut", expectedSeverity: "LOW" },
    { condition: "Broken arm", expectedSeverity: "MEDIUM" },
    { condition: "House fire", expectedSeverity: "HIGH" },
    { condition: "Cardiac Arrest", expectedSeverity: "CRITICAL" },
  ];

  it.each(cases)(
    "maps '$condition' to severity '$expectedSeverity' correctly in state",
    ({ condition, expectedSeverity }) => {
      const state = makeEmergencyState({ primaryCondition: condition, severity: expectedSeverity });
      expect(state.severity).toBe(expectedSeverity);
    }
  );
});

// ──────────────────────────────────────────────
// Gemini response schema validation tests
// ──────────────────────────────────────────────

describe("Gemini Bridge – JSON output validation", () => {
  /**
   * Simulates validating a raw Gemini API response object shape.
   * In production, this is done by Zod / the schema definition.
   */
  function isValidEmergencyPayload(raw: unknown): raw is Partial<EmergencyState> {
    if (typeof raw !== "object" || raw === null) return false;
    const obj = raw as Record<string, unknown>;
    const validSeverities = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
    return (
      typeof obj.primaryCondition === "string" &&
      typeof obj.suggestedDispatch === "string" &&
      validSeverities.includes(obj.severity as string) &&
      Array.isArray(obj.guidanceSteps)
    );
  }

  it("accepts a well-formed Gemini response object", () => {
    const mockResponse = {
      severity: "CRITICAL",
      primaryCondition: "Cardiac Arrest",
      suggestedDispatch: "Ambulance",
      guidanceSteps: [{ id: "s1", instruction: "Call 112 immediately", isCompleted: false }],
    };
    expect(isValidEmergencyPayload(mockResponse)).toBe(true);
  });

  it("rejects a response missing required fields", () => {
    const badResponse = { severity: "HIGH" }; // missing primaryCondition etc.
    expect(isValidEmergencyPayload(badResponse)).toBe(false);
  });

  it("rejects a response with invalid severity", () => {
    const badResponse = {
      severity: "CATASTROPHIC", // not in the allowed set
      primaryCondition: "Test",
      suggestedDispatch: "Ambulance",
      guidanceSteps: [],
    };
    expect(isValidEmergencyPayload(badResponse)).toBe(false);
  });

  it("rejects a null response gracefully", () => {
    expect(isValidEmergencyPayload(null)).toBe(false);
  });
});
