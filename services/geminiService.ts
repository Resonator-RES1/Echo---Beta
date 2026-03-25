import { GoogleGenAI, Type } from "@google/genai";
import { 
    REVIEW_PROMPTS,
    ECHO_REVIEW_PROMPT_BASE,
    ECHO_SYSTEM_PROMPT,
    AUTHOR_VOICE_CHECK_PROMPT,
    COMPARE_CHANGES_PROMPT,
    SUGGEST_PHRASING_PROMPT,
    CHARACTER_PROFILE_GENERATOR_PROMPT,
    FOCUS_AREA_PROMPTS,
} from '../constants';
import { 
    RefineMode, 
    FocusArea, 
    CharacterProfile, 
    ReviewPerspective, 
    ComparisonResponse,
    Gender,
    ComplianceReport,
    VoiceCheckResponse
} from '../types';

export interface GenerationConfig {
    model: 'gemini-3-flash-preview' | 'gemini-3.1-pro-preview';
    temperature: number;
}

const getSystemPrompt = (mode: RefineMode, reviewPerspective: ReviewPerspective) => {
    switch (mode) {
        case 'review':
            const specificPrompt = REVIEW_PROMPTS[reviewPerspective] || REVIEW_PROMPTS.reader; 
            return `${specificPrompt}\n\n---\n\n${ECHO_REVIEW_PROMPT_BASE}`;
        case 'collaborative':
        default:
            return ECHO_SYSTEM_PROMPT;
    }
};

export interface RefineDraftOptions {
  draft: string;
  mode: RefineMode;
  generationConfig: GenerationConfig;
  focusAreas: FocusArea[];
  characterProfiles: CharacterProfile[];
  reviewPerspective?: ReviewPerspective;
  chapterNumber?: number;
}

export interface RefineDraftResult {
  text: string;
  report: string | ComplianceReport;
}

export const refineDraft = async (options: RefineDraftOptions): Promise<RefineDraftResult> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const {
      draft,
      mode,
      generationConfig,
      focusAreas,
      characterProfiles,
      reviewPerspective = 'reader',
      chapterNumber,
    } = options;

    const systemInstruction = getSystemPrompt(mode, reviewPerspective);
    
    let preamble = '';
    if (characterProfiles.length > 0) {
        preamble += 'Please adhere to the following character voice profiles:\n' +
            characterProfiles.filter(p => p.name.trim() && p.voice.trim()).map(p => {
                const genderInfo = p.gender && p.gender !== 'unspecified' ? ` (${p.gender})` : '';
                return `- ${p.name}${genderInfo}: ${p.voice}`;
            }).join('\n') + '\n\n';
    }

    if (chapterNumber) {
        preamble += `\n*** CHAPTER MANDATE ***\nYou MUST start the output with a Markdown H1 title: "# Chapter ${chapterNumber}: [Title]".\nIf the draft already has a title, use it (refined). If not, generate a fitting, atmospheric title based on the content.\n\n`;
    }

    if (focusAreas.length > 0) {
        const focusInstructions = focusAreas
            .map(area => FOCUS_AREA_PROMPTS[area])
            .filter(Boolean)
            .join('\n\n');
        
        if (focusInstructions) {
            if (mode === 'review') {
                preamble += `\n*** SPECIFIC AREAS FOR CRITIQUE ***\nPlease pay special attention to the following aspects in your analysis:\n${focusInstructions}\n\n`;
            } else {
                preamble += `\n*** PRIORITY DIRECTIVES ***\nSimultaneously optimize for the following focus areas:\n${focusInstructions}\n\n`;
            }
        }
    } else {
        preamble += `\n*** PRIORITY DIRECTIVES ***\nNo specific focus areas selected. Provide a general, balanced polish and keep the compliance report concise.\n\n`;
    }

    const wordCount = draft.trim().split(/\s+/).length;
    if (wordCount < 100) {
        preamble += `\n*** LENGTH DIRECTIVE ***\nThe input draft is very short (${wordCount} words). Keep the Structural Compliance Report extremely brief (just a few words per point) to ensure a rapid response time.\n\n`;
    } else if (wordCount < 300) {
        preamble += `\n*** LENGTH DIRECTIVE ***\nThe input draft is moderately sized (${wordCount} words). Keep the Structural Compliance Report concise (1 sentence per point) to ensure a fast response time.\n\n`;
    } else {
        preamble += `\n*** LENGTH DIRECTIVE ***\nThe input draft is long (${wordCount} words). Provide a comprehensive and detailed Structural Compliance Report.\n\n`;
    }

    // *** OUTPUT INSTRUCTIONS ***
    const outputInstruction = `
\n*** OUTPUT INSTRUCTIONS ***
You must return a JSON object containing two fields:
1. "refinedText": The polished text in clean Markdown. Do NOT wrap this text in markdown code blocks (e.g., do not start with \`\`\`markdown). Return ONLY the content itself.
2. "complianceReport": A structured object containing the following fields:
   - mythicResonance: { "status": "Pass" or "Fail", "reasoning": "string" }
   - characterVoice: { "status": "Pass" or "Fail", "reasoning": "string" }
   - loreConsistency: { "status": "Pass" or "Fail", "reasoning": "string" }
   - thematicNote: "string" (One sentence summary)
`;
    
    preamble += outputInstruction;

    const userPrompt = preamble ? `${preamble}\n\n---\n\n${draft}` : draft;

    // Retry logic for transient errors
    let attempts = 0;
    const maxAttempts = 2;
    
    while (attempts < maxAttempts) {
        try {
            const response = await ai.models.generateContent({
                model: generationConfig.model,
                contents: [{ parts: [{ text: userPrompt }] }],
                config: {
                    systemInstruction,
                    temperature: generationConfig.temperature,
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.OBJECT,
                        properties: {
                            refinedText: { type: Type.STRING },
                            complianceReport: { 
                                type: Type.OBJECT,
                                properties: {
                                    mythicResonance: {
                                        type: Type.OBJECT,
                                        properties: {
                                            status: { type: Type.STRING },
                                            reasoning: { type: Type.STRING }
                                        },
                                        required: ["status", "reasoning"]
                                    },
                                    characterVoice: {
                                        type: Type.OBJECT,
                                        properties: {
                                            status: { type: Type.STRING },
                                            reasoning: { type: Type.STRING }
                                        },
                                        required: ["status", "reasoning"]
                                    },
                                    loreConsistency: {
                                        type: Type.OBJECT,
                                        properties: {
                                            status: { type: Type.STRING },
                                            reasoning: { type: Type.STRING }
                                        },
                                        required: ["status", "reasoning"]
                                    },
                                    thematicNote: { type: Type.STRING }
                                },
                                required: ["mythicResonance", "characterVoice", "loreConsistency", "thematicNote"]
                            }
                        },
                        required: ["refinedText", "complianceReport"]
                    }
                },
            });
            const parsed = JSON.parse(response.text || "{}");
            
            // Helper to strip markdown code blocks if the AI ignored instructions
            const cleanText = (text: string) => {
                if (!text) return "";
                return text.replace(/^```markdown\n?/, '').replace(/```$/, '').trim();
            };

            return {
                text: cleanText(parsed.refinedText || ""),
                report: parsed.complianceReport || {
                    mythicResonance: { status: 'Fail', reasoning: 'No report generated' },
                    characterVoice: { status: 'Fail', reasoning: 'No report generated' },
                    loreConsistency: { status: 'Fail', reasoning: 'No report generated' },
                    thematicNote: 'No report generated'
                }
            };
        } catch (error: any) {
            console.warn(`Gemini API attempt ${attempts + 1} failed:`, error);
            
            const isTransient = error.message?.includes('500') || 
                                error.message?.includes('xhr') || 
                                error.message?.includes('fetch') ||
                                error.message?.includes('overloaded');
                                
            if (attempts === maxAttempts - 1 || !isTransient) {
                throw error;
            }
            
            attempts++;
            // Simple backoff
            await new Promise(resolve => setTimeout(resolve, 1000 * attempts));
        }
    }
    return { text: "", report: "" };
  } catch (error: any) {
    console.error("Error refining draft:", error);
    let errorMessage = "An error occurred while refining your draft. Please check the console for details.";
    if (error?.status === 429 || error?.message?.includes('429') || error?.message?.includes('quota')) {
        errorMessage = "Error: Model quota exceeded or rate limit reached. Please try again later.";
    } else if (error?.status === 400 || error?.message?.includes('400') || error?.message?.includes('invalid')) {
        errorMessage = "Error: Invalid input provided to the model. Please check your text and try again.";
    } else if (error instanceof Error) {
        errorMessage = `Error: ${error.message}`;
    }
    return { text: errorMessage, report: "" };
  }
};

export const getAuthorVoiceCheck = async (originalDraft: string, polishedText: string): Promise<VoiceCheckResponse | string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [{ parts: [{ text: `Original Draft:\n\n${originalDraft}\n\n---\n\nPolished Text:\n\n${polishedText}` }] }],
      config: {
        systemInstruction: AUTHOR_VOICE_CHECK_PROMPT,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            consistencyScore: { type: Type.NUMBER },
            analysis: { type: Type.STRING },
            strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            concerns: { type: Type.ARRAY, items: { type: Type.STRING } },
            verdict: { type: Type.STRING }
          },
          required: ['consistencyScore', 'analysis', 'strengths', 'concerns', 'verdict']
        }
      },
    });
    return JSON.parse(response.text || "{}") as VoiceCheckResponse;
  } catch (error: any) {
    console.error("Error checking author voice:", error);
    if (error instanceof SyntaxError) {
        return "Failed to parse voice check data.";
    }
    if (error?.status === 429 || error?.message?.includes('429') || error?.message?.includes('quota')) {
        return "Error: Model quota exceeded or rate limit reached. Please try again later.";
    } else if (error?.status === 400 || error?.message?.includes('400') || error?.message?.includes('invalid')) {
        return "Error: Invalid input provided to the model. Please check your text and try again.";
    } else if (error instanceof Error) {
        return `Error: ${error.message}`;
    }
    return "An error occurred during voice analysis. Please check the console for details.";
  }
};

export const getComparison = async (originalDraft: string, polishedText: string): Promise<ComparisonResponse | string> => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [{ parts: [{ text: `Original Draft:\n\n${originalDraft}\n\n---\n\nPolished Text:\n\n${polishedText}` }] }],
        config: {
          systemInstruction: COMPARE_CHANGES_PROMPT,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              changes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    location: { type: Type.STRING },
                    original: { type: Type.STRING },
                    polished: { type: Type.STRING },
                    reasoning: { type: Type.STRING }
                  },
                  required: ['location', 'original', 'polished', 'reasoning']
                }
              },
              summary: { type: Type.STRING },
              metrics: {
                type: Type.OBJECT,
                properties: {
                  wordCountChange: { type: Type.NUMBER },
                  readabilityShift: { type: Type.STRING },
                  toneShift: { type: Type.STRING }
                },
                required: ['wordCountChange', 'readabilityShift', 'toneShift']
              }
            },
            required: ['changes', 'summary', 'metrics']
          },
        },
      });
      return JSON.parse(response.text || "{}") as ComparisonResponse;
    } catch (error: any) {
      console.error("Error comparing changes:", error);
      if (error instanceof SyntaxError) {
        return "Failed to parse comparison data. The model may have returned an invalid format.";
      }
      if (error?.status === 429 || error?.message?.includes('429') || error?.message?.includes('quota')) {
          return "Error: Model quota exceeded or rate limit reached. Please try again later.";
      } else if (error?.status === 400 || error?.message?.includes('400') || error?.message?.includes('invalid')) {
          return "Error: Invalid input provided to the model. Please check your text and try again.";
      } else if (error instanceof Error) {
          return `Error: ${error.message}`;
      }
      return "An error occurred while generating the comparison. Please check the console for details.";
    }
  };

export const getPhrasingSuggestions = async (text: string, instruction: string): Promise<string[]> => {
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: [{ parts: [{ text: `Instruction: "${instruction}"\n\nText to improve:\n\n"${text}"` }] }],
            config: {
                systemInstruction: SUGGEST_PHRASING_PROMPT,
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        suggestions: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.STRING,
                            },
                        },
                    },
                    required: ['suggestions'],
                },
                temperature: 0.8,
            },
        });
        const parsed = JSON.parse(response.text || "{}");
        return parsed.suggestions || [];
    } catch (error: any) {
        console.error("Error getting phrasing suggestions:", error);
        if (error?.status === 429 || error?.message?.includes('429') || error?.message?.includes('quota')) {
            return ["Error: Model quota exceeded or rate limit reached. Please try again later."];
        } else if (error?.status === 400 || error?.message?.includes('400') || error?.message?.includes('invalid')) {
            return ["Error: Invalid input provided to the model. Please check your text and try again."];
        } else if (error instanceof Error) {
            return [`Error: ${error.message}`];
        }
        return [`Error: Could not get suggestions. Original text: "${text}"`];
    }
};

export interface CharacterCreatorData {
    name: string;
    gender: Gender;
    coreConcept: string;
    backstoryNotes: string;
    motivationNotes: string;
    relationshipNotes: string;
    voiceNotes: string;
}

export const generateCharacterProfile = async (data: CharacterCreatorData): Promise<Omit<CharacterProfile, 'id'>> => {
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: 'gemini-3.1-pro-preview', 
            contents: [{ parts: [{ text: JSON.stringify(data) }] }],
            config: {
                systemInstruction: CHARACTER_PROFILE_GENERATOR_PROMPT,
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        name: { type: Type.STRING },
                        voice: { type: Type.STRING },
                        gender: { type: Type.STRING },
                        backstory: { type: Type.STRING },
                        motivations: { type: Type.STRING },
                        relationships: { type: Type.STRING },
                    },
                    required: ['name', 'voice', 'gender', 'backstory', 'motivations', 'relationships'],
                },
            },
        });
        return JSON.parse(response.text || "{}") as Omit<CharacterProfile, 'id'>;
    } catch (error: any) {
        console.error("Error generating character profile:", error);
        if (error?.status === 429 || error?.message?.includes('429') || error?.message?.includes('quota')) {
            throw new Error("Model quota exceeded or rate limit reached. Please try again later.");
        } else if (error?.status === 400 || error?.message?.includes('400') || error?.message?.includes('invalid')) {
            throw new Error("Invalid input provided to the model. Please check your text and try again.");
        } else if (error instanceof Error) {
            throw new Error(`Failed to generate character profile: ${error.message}`);
        }
        throw new Error("Failed to generate character profile from AI. Please check the console.");
    }
};