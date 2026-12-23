import type { DayFlag, Diet, Macros, Profile, ProteinLevel } from '../db/types';
import { addDays, dayNum, diffDays, fromNum } from './dates';

/** Energy per kg of body-weight change. A population average, not exact for any one person. */
export const KCAL_PER_KG = 7700;
export const WINDOW = 28;
const NOISE_KG = 0.6;        // day-to-day scale noise (water, food in transit)
const PRIOR_SD = 300;        // uncertainty of a formula estimate
const DRIFT_VAR = 120 ** 2;  // how much true expenditure may drift across one window
const TREND_ALPHA = 0.15;

const ACT = { sedentary: 1.35, light: 1.5, moderate: 1.65, high: 1.85 } as const;

export function formulaExpenditure(p: Profile, kg = p.startKg, year = new Date().getFullYear()) {
  const age = Math.max(18, year - p.birthYear);
  return (10 * kg + 6.25 * p.heightCm - 5 * age + (p.sex === 'male' ? 5 : -161)) * ACT[p.activity];
}
export const bmi = (kg: number, cm: number) => kg / (cm / 100) ** 2;
export const kgAtBmi = (b: number, cm: number) => b * (cm / 100) ** 2;

export interface WeightPoint { date: string; kg: number }
export interface TrendPoint { date: string; trend: number; scale?: number }

/** Smoothed weight. Missed days are linearly interpolated so gaps don't distort the average. */
export function weightTrend(weights: WeightPoint[]): TrendPoint[] {
  const w = [...weights].sort((a, b) => a.date.localeCompare(b.date));
  if (!w.length) return [];
  const out: TrendPoint[] = [{ date: w[0].date, trend: w[0].kg, scale: w[0].kg }];
  let t = w[0].kg;
  for (let i = 1; i < w.length; i++) {
    const gap = diffDays(w[i - 1].date, w[i].date);
    for (let d = 1; d <= gap; d++) {
      const v = w[i - 1].kg + ((w[i].kg - w[i - 1].kg) * d) / gap;
      t += TREND_ALPHA * (v - t);
      out.push({ date: addDays(w[i - 1].date, d), trend: t, scale: d === gap ? w[i].kg : undefined });
    }
  }
  return out;
}

export type DayStatus = 'counted' | 'low' | 'excluded' | 'empty';
/** Days far below expenditure are assumed to be partly logged unless the user marks them complete. */
export function dayStatus(kcal: number | undefined, flag: DayFlag['status'] | undefined, expenditure: number): DayStatus {
  if (flag === 'exclude') return 'excluded';
  if (flag === 'complete') return 'counted';
  if (!kcal) return 'empty';
  return kcal < expenditure * 0.4 ? 'low' : 'counted';
}

export interface ExpPoint { date: string; kcal: number; sd: number; learned: boolean }
export interface EngineInput { weights: WeightPoint[]; intake: Map<string, number>; flags: Map<string, DayFlag['status']>; prior: number; until: string }

/**
 * Energy balance: expenditure = average intake − (weight slope × 7700).
 * Each day looks at the trailing 28 days, and blends that observation with a prior in proportion to
 * how certain each one is. The prior is the estimate from 28 days earlier (so no day of data is
 * counted twice), or the formula estimate when there isn't one. Pass `until` = yesterday: today's
 * food is still being logged.
 */
export function expenditureSeries({ weights, intake, flags, prior, until }: EngineInput): ExpPoint[] {
  const w = [...weights].sort((a, b) => a.date.localeCompare(b.date));
  const firsts = [w[0]?.date, [...intake.keys()].sort()[0]].filter(Boolean) as string[];
  if (!firsts.length) return [];
  const start = Math.min(...firsts.map(dayNum)), end = dayNum(until);
  const ws = w.map((x) => ({ d: dayNum(x.date), kg: x.kg }));
  const out: ExpPoint[] = [];
  for (let t = start; t <= end; t++) {
    const base = out[t - start - WINDOW];
    const p = base ? base.kcal : prior;
    const pVar = base ? base.sd ** 2 + DRIFT_VAR : PRIOR_SD ** 2;
    const from = Math.max(start, t - WINDOW + 1), span = t - from + 1;
    const xs = ws.filter((x) => x.d >= from && x.d <= t);
    const eaten: number[] = [];
    for (let d = from; d <= t; d++) {
      const k = fromNum(d), kc = intake.get(k);
      if (dayStatus(kc, flags.get(k), p) === 'counted') eaten.push(kc ?? 0);
    }
    const enough = xs.length >= 3 && xs[xs.length - 1].d - xs[0].d >= 6 && eaten.length >= 5 && eaten.length >= span * 0.5;
    if (!enough) {
      const prev = out[out.length - 1];
      out.push({ date: fromNum(t), kcal: prev?.kcal ?? prior, sd: prev?.sd ?? PRIOR_SD, learned: prev?.learned ?? false });
      continue;
    }
    const mx = xs.reduce((a, x) => a + x.d, 0) / xs.length, my = xs.reduce((a, x) => a + x.kg, 0) / xs.length;
    const sxx = xs.reduce((a, x) => a + (x.d - mx) ** 2, 0);
    const slope = xs.reduce((a, x) => a + (x.d - mx) * (x.kg - my), 0) / sxx;
    const mean = eaten.reduce((a, b) => a + b, 0) / eaten.length;
    const v = eaten.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, eaten.length - 1);
    const missing = 1 - eaten.length / span;
    const obs = mean - slope * KCAL_PER_KG;
    const oVar = (KCAL_PER_KG * NOISE_KG) ** 2 / sxx + (v / eaten.length) * missing + 50 ** 2;
    const g = pVar / (pVar + oVar);
    // Guard against typos and extreme water shifts running away with the estimate.
    const kcal = Math.min(prior * 1.8, Math.max(prior * 0.55, p + g * (obs - p)));
    out.push({ date: fromNum(t), kcal, sd: Math.sqrt((1 - g) * pVar), learned: true });
  }
  return out;
}

const PROT: Record<ProteinLevel, number> = { moderate: 1.6, high: 1.9, veryhigh: 2.3 };
const FAT: Record<Diet, number> = { balanced: 0.3, lowfat: 0.2, lowcarb: 0.45, keto: 0 };
export const MIN_KCAL = { male: 1500, female: 1200 } as const;

export interface Target { macros: Macros; floored: boolean; delta: number }
export function computeTarget(p: Profile, expenditure: number, kg: number): Target {
  const sign = p.goal === 'lose' ? -1 : p.goal === 'gain' ? 1 : 0;
  const delta = (sign * (p.ratePct / 100) * kg * KCAL_PER_KG) / 7;
  const raw = expenditure + delta;
  // The floor never pushes someone above their own maintenance.
  const floor = Math.min(MIN_KCAL[p.sex], expenditure);
  const kcal = Math.round(Math.max(raw, floor) / 10) * 10;
  // Protein scales with weight up to BMI 27, so higher body weights aren't given unrealistic amounts.
  const ref = Math.min(kg, kgAtBmi(27, p.heightCm));
  const protein = Math.min(PROT[p.protein] * ref, (kcal * 0.4) / 4);
  let fat: number, carbs: number;
  if (p.diet === 'keto') { carbs = Math.min(30, (kcal * 0.08) / 4); fat = (kcal - protein * 4 - carbs * 4) / 9; }
  else {
    fat = Math.max((kcal * FAT[p.diet]) / 9, 0.5 * ref);
    fat = Math.min(fat, (kcal - protein * 4) / 9);
    carbs = (kcal - protein * 4 - fat * 9) / 4;
  }
  return { floored: raw < floor, delta, macros: { kcal, protein: Math.round(protein), fat: Math.round(fat), carbs: Math.max(0, Math.round(carbs)), fiber: Math.round((kcal / 1000) * 14) } };
}

export function goalDate(p: Profile, kg: number, from: string): string | null {
  if (p.goal === 'maintain' || !p.goalKg || !p.ratePct) return null;
  const left = p.goal === 'lose' ? kg - p.goalKg : p.goalKg - kg;
  if (left <= 0) return from;
  const weeks = Math.abs(Math.log(p.goalKg / kg) / Math.log(1 + ((p.goal === 'lose' ? -1 : 1) * p.ratePct) / 100));
  return addDays(from, Math.round(weeks * 7));
}

/** Returns a message when a goal isn't one the app should coach. */
export function goalProblem(p: Profile, kg = p.startKg): string | null {
  if (new Date().getFullYear() - p.birthYear < 18) return 'MACROFORM is for adults aged 18 and over.';
  const low = kgAtBmi(18.5, p.heightCm);
  if (p.goal === 'lose' && kg <= low) return 'Your weight is already at or below the healthy range for your height, so a weight-loss plan isn’t available. Choose maintain or gain.';
  if (p.goal === 'lose' && p.goalKg !== undefined && p.goalKg < low) return `goal-low:${low}`;
  if (p.goal === 'lose' && p.goalKg !== undefined && p.goalKg >= kg) return 'Your goal weight needs to be below your current weight.';
  if (p.goal === 'gain' && p.goalKg !== undefined && p.goalKg <= kg) return 'Your goal weight needs to be above your current weight.';
  return null;
}
