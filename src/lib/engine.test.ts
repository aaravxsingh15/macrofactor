import { describe, expect, it } from 'vitest';
import type { Profile } from '../db/types';
import { bmi, computeTarget, dayStatus, expenditureSeries, formulaExpenditure, goalDate, goalProblem, weightTrend } from './engine';
import { addDays, diffDays, weekOf } from './dates';
import { parseNum } from './macros';

const P: Profile = { sex: 'male', birthYear: 1996, heightCm: 180, startKg: 80, activity: 'light', goal: 'lose', goalKg: 74, ratePct: 0.5, diet: 'balanced', protein: 'high' };
const START = '2026-01-01';
function sim(days: number, tdee: number, eat: number, o: { noise?: number; logEvery?: number; prior?: number } = {}) {
  let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; };
  const weights = [], intake = new Map<string, number>(); let kg = 80;
  for (let i = 0; i < days; i++) {
    const date = addDays(START, i);
    weights.push({ date, kg: kg + rnd() * (o.noise ?? 0) });
    if (!o.logEvery || i % o.logEvery === 0) intake.set(date, eat);
    kg += (eat - tdee) / 7700;
  }
  return { weights, intake, flags: new Map(), prior: o.prior ?? 2400, until: addDays(START, days - 1) };
}
const last = <T,>(a: T[]) => a[a.length - 1];

describe('expenditure', () => {
  it('finds true expenditure when the formula is wrong', () => {
    for (const tdee of [2000, 2900]) expect(Math.abs(last(expenditureSeries(sim(84, tdee, 2100, { noise: 1.2 }))).kcal - tdee)).toBeLessThan(120);
  });
  it('stays near the formula in week one, then moves', () => {
    const e = expenditureSeries(sim(56, 2900, 2200));
    expect(Math.abs(e[7].kcal - 2400)).toBeLessThan(120);
    expect(last(e).kcal).toBeGreaterThan(2750);
    expect(last(e).sd).toBeLessThan(e[7].sd);
  });
  it('holds steady when there is too little data', () => {
    const e = last(expenditureSeries(sim(40, 2900, 2200, { logEvery: 3 })));
    expect(e.kcal).toBe(2400); expect(e.learned).toBe(false);
  });
  it('ignores partly logged days but honours marked fasts', () => {
    expect(dayStatus(400, undefined, 2400)).toBe('low');
    expect(dayStatus(400, 'complete', 2400)).toBe('counted');
    expect(dayStatus(2400, 'exclude', 2400)).toBe('excluded');
    const a = sim(56, 2400, 2400), b = sim(56, 2400, 2400); b.intake.set(addDays(START, 50), 300);
    expect(Math.abs(last(expenditureSeries(a)).kcal - last(expenditureSeries(b)).kcal)).toBeLessThan(5);
  });
  it('handles no data', () => expect(expenditureSeries({ weights: [], intake: new Map(), flags: new Map(), prior: 2000, until: START })).toEqual([]));
  it('formula matches Mifflin-St Jeor', () => expect(formulaExpenditure(P, 80, 2026)).toBeCloseTo((800 + 1125 - 150 + 5) * 1.5));
});

describe('trend', () => {
  it('smooths spikes and fills gaps', () => {
    const t = weightTrend([{ date: START, kg: 80 }, { date: addDays(START, 4), kg: 84 }]);
    expect(t).toHaveLength(5); expect(last(t).trend).toBeLessThan(82); expect(t[2].scale).toBeUndefined();
  });
});

describe('targets', () => {
  it('applies the goal rate and macros add up to calories', () => {
    for (const diet of ['balanced', 'lowfat', 'lowcarb', 'keto'] as const) {
      const { macros: m } = computeTarget({ ...P, diet }, 2700, 80);
      expect(m.kcal).toBe(2260);
      expect(Math.abs(m.protein * 4 + m.carbs * 4 + m.fat * 9 - m.kcal)).toBeLessThan(12);
    }
  });
  it('floors calories and never goes negative on macros', () => {
    const t = computeTarget({ ...P, sex: 'female', ratePct: 1, protein: 'veryhigh' }, 1500, 90);
    expect(t.floored).toBe(true); expect(t.macros.kcal).toBe(1200); expect(Math.min(t.macros.carbs, t.macros.fat)).toBeGreaterThanOrEqual(0);
  });
  it('blocks unsafe goals', () => {
    expect(goalProblem({ ...P, startKg: 58 })).toMatch(/healthy range/);
    expect(goalProblem({ ...P, goalKg: 55 })).toMatch(/^goal-low/);
    expect(goalProblem({ ...P, birthYear: new Date().getFullYear() - 15 })).toMatch(/18/);
    expect(goalProblem(P)).toBeNull(); expect(bmi(80, 180)).toBeCloseTo(24.7, 1);
  });
  it('projects a goal date', () => { const d = diffDays(START, goalDate(P, 80, START)!); expect(d).toBeGreaterThan(100); expect(d).toBeLessThan(118); });
});

describe('helpers', () => {
  it('date maths crosses months and years', () => { expect(addDays('2026-12-31', 1)).toBe('2027-01-01'); expect(weekOf('2026-12-23')[0]).toBe('2026-12-21'); });
  it('parses numbers', () => { expect(parseNum('72,5')).toBe(72.5); expect(parseNum('')).toBeUndefined(); expect(parseNum('-3')).toBeUndefined(); expect(parseNum('abc')).toBeUndefined(); });
});
