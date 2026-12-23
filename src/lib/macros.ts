import type { Macros } from '../db/types';
export const ZERO: Macros = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
export const KEYS = ['kcal', 'protein', 'carbs', 'fat', 'fiber'] as const;
export const scale = (m: Macros, f: number): Macros => ({ kcal: m.kcal * f, protein: m.protein * f, carbs: m.carbs * f, fat: m.fat * f, fiber: m.fiber * f });
export const sum = (l: Macros[]): Macros => l.reduce((a, m) => ({ kcal: a.kcal + m.kcal, protein: a.protein + m.protein, carbs: a.carbs + m.carbs, fat: a.fat + m.fat, fiber: a.fiber + (m.fiber || 0) }), ZERO);
export const r0 = (n: number) => Math.round(n).toLocaleString();
export const r1 = (n: number) => (Math.round(n * 10) / 10).toLocaleString(undefined, { maximumFractionDigits: 1 });
/** Parses user input, accepting a comma decimal. Returns undefined when it isn't a finite, non-negative number. */
export function parseNum(s: string): number | undefined {
  const t = s.trim().replace(',', '.'); if (!t) return undefined;
  const n = Number(t); return Number.isFinite(n) && n >= 0 ? n : undefined;
}
export const LB = 0.45359237;
export const kgTo = (kg: number, u: 'kg' | 'lb') => (u === 'kg' ? kg : kg / LB);
export const toKg = (v: number, u: 'kg' | 'lb') => (u === 'kg' ? v : v * LB);
export const uid = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
