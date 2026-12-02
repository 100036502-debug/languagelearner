/** Stable content and persistence contracts for a Wordwild course. */
export interface Word {
  id: string;
  target: string;
  source: string;
  alternates: string[];
  image: string | null;
  audio: string | null;
  romanization?: string;
  tags: string[];
  partOfSpeech: string;
}
interface ExerciseBase {
  id: string;
  wordIds: string[];
  prompt: string;
  answers: string[];
  explanation: string;
  image?: string | null;
}
type Choices = { options: string[] };
type Speech = { audioText: string };
type Tiles = { tiles: string[] };
export type Exercise = ExerciseBase & (
  | ({ type: 'choice' } & Choices)
  | { type: 'typing' }
  | ({ type: 'bank' } & Tiles)
  | ({ type: 'listening'; options?: string[] } & Speech)
  | ({ type: 'speaking' } & Speech)
  | { type: 'match'; pairs: { a: string; b: string }[] }
  | ({ type: 'blank' } & Choices)
  | ({ type: 'picture' } & Choices)
  | ({ type: 'hearbank' } & Speech & Tiles)
  | ({ type: 'story'; lines: { speaker: string; text: string }[] } & Choices)
);
export interface Lesson { id: string; title: string; wordIds: string[]; exercises: Exercise[]; }
export interface GrammarTip { text: string; target: string; source: string; romanization?: string; }
export interface Skill { id: string; title: string; local: string; description: string; tips: GrammarTip[]; lessons: Lesson[]; }
export interface Unit { id: string; title: string; description: string; boss: string; icon: string; skills: Skill[]; }
export interface Course { id: string; sourceLanguage: string; targetLanguage: string; locale: string; direction: 'ltr' | 'rtl'; words: Word[]; units: Unit[]; }
export interface SRSCard { ease: number; interval: number; repetitions: number; due: number; }
export interface DayStats { xp: number; combo: number; perfect: number; minutes: number; lessons: number; }
export interface Quest { id: 'xp' | 'combo' | 'perfect'; label: string; goal: number; hint: string; icon: string; color: string; }
export interface Achievement { title: string; icon: string; color: string; targets: [number,number,number]; unit: string; value: number; tier: 0 | 1 | 2 | 3; }
export interface LeagueState { week: string | null; tier: 0 | 1 | 2 | 3 | 4; }
export interface LeagueRow { name: string; avatar: string; xp: number; id: string; }
export interface LeaderboardProvider { getRows(progress: UserProgress, week: string, today?: string, tier?: number): LeagueRow[]; }
export interface ShopItem { id: string; title: string; description: string; cost: number; icon: string; color: string; }
export type InventoryItem = ShopItem['id'];
export interface Settings {
  theme: 'dark' | 'light' | 'system'; sound: boolean; volume: number; music: boolean;
  unlimited: boolean; streakVisible: boolean; goal: 5 | 10 | 15 | 20; reason: string;
  reminders: boolean; reminderTime: string; snoozedUntil: number;
  outfit: 'trail' | 'ranger' | 'party'; name: string; language: string;
  tint: 'lavender' | 'forest'; soundPack: 'chime' | 'arcade'; frame: 'plain' | 'gold-frame';
}
export interface SessionResult { day: string; lessonId: string; xp: number; combo: number; accuracy: number; ms: number; hour: number; }
export interface UserProgress {
  version: 1; xp: number; gems: number; hearts: number; heartAnchor: number; streak: number; lastDay: string | null;
  freezes: number; amulet: boolean; boostUntil: number;
  lessons: Record<string, number>; bosses: Record<string, number>; history: SessionResult[];
  days: Record<string, DayStats>; cards: Record<string, SRSCard>; mistakes: Record<string, number>;
  inventory: InventoryItem[]; chests: string[]; claimed: string[]; highScores: Record<string, number>;
  scoreHistory: Record<string, { day: string; score: number }[]>; games: Record<string, number>;
  friends: string[]; reactions: string[]; puzzle: { day: string; guesses: string[]; done: boolean } | null;
  placed: number; league: LeagueState; onboarded: boolean; settings: Settings;
}
/** Swap this boundary for another synchronous cache, or hydrate it before mounting. */
export interface StorageAdapter { load(): unknown; save(data: UserProgress): void; }
