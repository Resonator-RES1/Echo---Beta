export type RefineMode = 'collaborative' | 'review';
export type FocusArea = 'tone' | 'rhythm' | 'emotion' | 'plot' | 'sensory' | 'thematic' | 'dialogue' | 'continuity';
export type ReviewPerspective = 'reader' | 'editor' | 'publisher';
export type Gender = 'male' | 'female' | 'non-binary' | 'unspecified';
export type FeedbackDepth = 'casual' | 'balanced' | 'in-depth';

export interface CharacterProfile {
  id: string;
  name: string;
  voice: string;
  gender: Gender;
  backstory: string;
  motivations: string;
  relationships: string;
  isActive?: boolean;
}

export interface ComparisonChange {
  location: string;
  original: string;
  polished: string;
  reasoning: string;
}

export interface VoiceCheckResponse {
  consistencyScore: number;
  analysis: string;
  strengths: string[];
  concerns: string[];
  verdict: string;
}

export interface ComparisonResponse {
  changes: ComparisonChange[];
  summary: string;
  metrics?: {
    wordCountChange: number;
    readabilityShift: string;
    toneShift: string;
  };
}

export interface ComplianceReport {
  mythicResonance: { status: 'Pass' | 'Fail'; reasoning: string };
  characterVoice: { status: 'Pass' | 'Fail'; reasoning: string };
  loreConsistency: { status: 'Pass' | 'Fail'; reasoning: string };
  thematicNote: string;
}

export interface RefinedVersion {
  text: string;
  report?: string | ComplianceReport;
}

// FIX: Add missing ChatMessage interface.
export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}
