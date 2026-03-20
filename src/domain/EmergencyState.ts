/**
 * Represents the severity level of an ongoing emergency as determined by the AI Bridge.
 */
export type SeverityLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

/**
 * A structured step representing guidance provided by the AI during a crisis.
 */
export interface GuidanceStep {
  id: string;
  instruction: string;
  targetVisualMode?: 'compressions' | 'breathing' | 'tourniquet' | 'hide';
  isCompleted: boolean;
}

/**
 * Coordinates for Google Maps integration.
 */
export interface LocationData {
  latitude: number;
  longitude: number;
  accuracyErrorMeters?: number;
}

/**
 * The unified Emergency State generated from unstructured input (voice/video).
 */
export interface EmergencyState {
  id: string;
  timestamp: Date;
  severity: SeverityLevel;
  primaryCondition: string; // e.g., "Cardiac Arrest", "Active Shooter"
  suggestedDispatch: string; // e.g., "Ambulance", "Police"
  location?: LocationData;
  guidanceSteps: GuidanceStep[];
  isActive: boolean;
  transcriptionLog: string[];
}
