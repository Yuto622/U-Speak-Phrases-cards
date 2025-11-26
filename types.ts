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

export type AppState = 
  | 'INTRO' 
  | 'HOME' 
  | 'LISTENING' 
  | 'GENERATING' 
  | 'REWARD' 
  | 'PRACTICE';
