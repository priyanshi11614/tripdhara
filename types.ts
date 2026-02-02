export interface Trip {
  id: string;
  destination: string;
  date: string;
  duration: string; // e.g., "5 days"
  notes: string;
  rating: number; // 1-5
  imageUrl?: string;
  review?: {
    date: string;
    text: string;
    tags: string[];
  };
}

export enum MessageRole {
  USER = 'user',
  MODEL = 'model',
  SYSTEM = 'system'
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
  maps?: {
    uri: string;
    title: string;
    placeAnswerSources?: {
        reviewSnippets?: {
            content: string;
        }[]
    }
  }
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  text: string;
  timestamp: Date;
  isLoading?: boolean;
  groundingChunks?: GroundingChunk[];
}

export interface Badge {
  id: string;
  name: string;
  icon: string; // Emoji or Lucide icon name
  description: string;
  unlocked: boolean;
  color: string;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  points: number;
  avatar: string;
  rank: number;
  isCurrentUser?: boolean;
}

export interface User {
  name: string;
  email: string;
  mobile?: string;
  age?: string;
  gender?: string;
  avatar?: string;
  isProfileComplete?: boolean;
}

export interface Group {
  id: string;
  name: string;
  code: string;
  members: User[];
  tripPlan?: string;
}

export type ViewState = 'dashboard' | 'history' | 'planner' | 'translator' | 'gallery' | 'groups' | 'tracker';