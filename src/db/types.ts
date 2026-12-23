export type Macros = { kcal: number; protein: number; carbs: number; fat: number; fiber: number };
export type Sex = 'male' | 'female';
export type Activity = 'sedentary' | 'light' | 'moderate' | 'high';
export type Goal = 'lose' | 'maintain' | 'gain';
export type Diet = 'balanced' | 'lowfat' | 'lowcarb' | 'keto';
export type ProteinLevel = 'moderate' | 'high' | 'veryhigh';

export interface Profile {
  sex: Sex; birthYear: number; heightCm: number; startKg: number; activity: Activity;
  goal: Goal; goalKg?: number; ratePct: number; // % of bodyweight per week, always positive
  diet: Diet; protein: ProteinLevel;
}
export interface Settings {
  id: 'settings'; onboarded: boolean; name?: string; weightUnit: 'kg' | 'lb'; theme: 'dark' | 'light' | 'system';
  haptics: boolean; reminder: boolean; reminderTime: string; profile?: Profile;
  mode: 'coached' | 'manual'; checkInDay: number; updatedAt: number;
}
/** Food values are always stored per 100 g (or 100 ml). */
export interface Food {
  id: string; name: string; brand?: string; per100: Macros; servings: { label: string; grams: number }[];
  source: 'library' | 'custom' | 'recipe' | 'off'; barcode?: string; updatedAt?: number;
  ingredients?: { foodId: string; name: string; grams: number; macros: Macros }[]; portions?: number;
}
/** A log entry snapshots its macros, so later food edits never rewrite history. */
export interface Entry {
  id: string; date: string; hour: number; foodId?: string; name: string; brand?: string;
  grams?: number; qty?: number; servingLabel?: string; macros: Macros; createdAt: number;
}
export interface Weight { id: string; kg: number; updatedAt: number } // id = YYYY-MM-DD
/** Per-day override: 'complete' counts a low day (fasting), 'exclude' drops a partly logged day. */
export interface DayFlag { id: string; status: 'complete' | 'exclude' }
export interface Plan { id: string; date: string; macros: Macros; expenditure: number; mode: 'coached' | 'manual'; createdAt: number }
export interface FoodMeta { id: string; favorite?: boolean; lastUsed?: number; uses?: number; lastGrams?: number }
