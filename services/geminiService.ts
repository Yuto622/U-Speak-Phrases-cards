import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Rarity, SkillCardData, Feedback } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Audio Context Singleton
let audioContext: AudioContext | null = null;

const getAudioContext = () => {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  }
  return audioContext;
};

export const playAudio = async (buffer: AudioBuffer): Promise<void> => {
  const ctx = getAudioContext();
  // Resume context if suspended (browser policy)
  if (ctx.state === 'suspended') {
    await ctx.resume();
  }
  
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.start(0);
  
  return new Promise((resolve) => {
    source.onended = () => resolve();
  });
};

export const generateSkillCard = async (userSpeech: string, isLegendaryGuaranteed: boolean): Promise<SkillCardData> => {
  const model = "gemini-2.5-flash";
  
  const rarityPrompt = isLegendaryGuaranteed 
    ? "The user has a guaranteed LEGENDARY drop. Ensure the skill is profound, advanced, and highly valuable."
    : "Determine rarity based on complexity, but mostly random. (Common 40%, Rare 30%, Epic 20%, Legendary 10%).";

  const systemInstruction = `
    You are the engine of a futuristic language skill Gacha called "U-Speak".
    The user speaks into the app, and you generate a "Skill Card" based on what they said, or a random communication skill if what they said was simple.
    
    User Input: "${userSpeech}"
    
    ${rarityPrompt}
    
    Output JSON ONLY.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: "Generate a communication skill card.",
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: "Catchy title of the skill (e.g., 'Mirroring Mastery')" },
          description: { type: Type.STRING, description: "Short explanation of the skill" },
          exampleSentence: { type: Type.STRING, description: "A perfect example phrase using this skill" },
          practicalTip: { type: Type.STRING, description: "One sentence advice on how to practice it immediately" },
          rarity: { type: Type.STRING, enum: [Rarity.COMMON, Rarity.RARE, Rarity.EPIC, Rarity.LEGENDARY] },
          category: { type: Type.STRING, description: "Category like 'Empathy', 'Business', 'Casual', 'Debate'" },
        },
        required: ["title", "description", "exampleSentence", "practicalTip", "rarity", "category"],
      }
    }
  });

  const data = JSON.parse(response.text || "{}");
  
  return {
    id: Date.now().toString(),
    ...data
  };
};

export const generateSpeech = async (text: string): Promise<AudioBuffer | null> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) return null;

    const ctx = getAudioContext();
    const audioBuffer = await decodeAudioData(
      decode(base64Audio),
      ctx,
      24000,
      1
    );
    return audioBuffer;
  } catch (e) {
    console.error("TTS Error", e);
    return null;
  }
};

export const generateRoleplayScenario = async (skill: SkillCardData): Promise<{ scenario: string, firstLine: string }> => {
  const model = "gemini-2.5-flash";
  const systemInstruction = `
    You are a roleplay partner simulator.
    The user has just learned the skill: "${skill.title}" (${skill.description}).
    Create a very short, specific scenario (1 sentence) where they need to use this skill.
    Then, provide the FIRST LINE of dialogue that YOU (the AI character) say to the user to start the interaction.
    
    Output JSON.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: "Setup roleplay.",
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          scenario: { type: Type.STRING, description: "The context (e.g. 'You are explaining a delay to a client.')" },
          firstLine: { type: Type.STRING, description: "What the AI character says to start." },
        },
        required: ["scenario", "firstLine"],
      }
    }
  });

  return JSON.parse(response.text || "{}");
};

export const generateRoleplayReply = async (history: {role: string, content: string}[], skill: SkillCardData): Promise<string> => {
  const model = "gemini-2.5-flash";
  const systemInstruction = `
    You are roleplaying a character in a scenario to help the user practice the skill: "${skill.title}".
    Keep your responses short (1-2 sentences) and natural.
    If the user uses the skill well, acknowledge it implicitly in the flow, but stay in character.
    Do not break character.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: history.map(h => ({ role: h.role, parts: [{ text: h.content }] })),
    config: { systemInstruction }
  });

  return response.text || "...";
};

export const generateRoleplayFeedback = async (history: {role: string, content: string}[], skill: SkillCardData): Promise<Feedback> => {
  const model = "gemini-2.5-flash";
  const systemInstruction = `
    You are an expert communication coach.
    Analyze the user's performance in the roleplay based on the target skill: "${skill.title}" (${skill.description}).
    
    Provide evaluation in JAPANESE (日本語).
    
    1. goodPoints: What did the user do well? (List 1-3 points)
    2. badPoints: What could be improved? (List 1-3 points)
    3. nextGoal: A concrete, actionable goal for next time.
    
    Output JSON ONLY.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: history.map(h => ({ role: h.role, parts: [{ text: h.content }] })),
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          goodPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
          badPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
          nextGoal: { type: Type.STRING },
        },
        required: ["goodPoints", "badPoints", "nextGoal"],
      }
    }
  });

  return JSON.parse(response.text || "{}");
};


// Helpers for Audio Decoding
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}