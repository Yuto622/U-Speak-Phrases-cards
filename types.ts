export enum Rarity {
  COMMON = 'Common',
  RARE = 'Rare',
  EPIC = 'Epic',
  LEGENDARY = 'Legendary',
}

export interface SkillCardData {
  id: string;
  title: string;
  description: string;
  exampleSentence: string;
  practicalTip: string;
  rarity: Rarity;
  category: string; // e.g., "Reaction", "Presentation", "Small Talk"
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  audioBuffer?: AudioBuffer | null;
}

export interface Feedback {
  goodPoints: string[];
  badPoints: string[];
  nextGoal: string;
}

export type AppState = 
  | 'INTRO' 
  | 'HOME' 
  | 'LISTENING' 
  | 'GENERATING' 
  | 'REWARD' 
  | 'ROLEPLAY'
  | 'FEEDBACK';