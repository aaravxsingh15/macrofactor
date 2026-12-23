import { useLiveQuery } from 'dexie-react-hooks';
import { db, getSettings } from '../db/db';
import type { Entry, Macros, Plan, Profile } from '../db/types';
import { computeTarget, expenditureSeries, formulaExpenditure, weightTrend } from './engine';
import { addDays, diffDays, today } from './dates';
import { KEYS, ZERO, uid } from './macros';

export function totalsByDay(entries: Entry[]) {
  const m = new Map<string, Macros>();
  for (const e of entries) { const t = m.get(e.date) ?? { ...ZERO }; for (const k of KEYS) t[k] += e.macros[k] || 0; m.set(e.date, t); }
  return m;
}
export const planFor = (plans: Plan[], date: string): Plan | undefined => {
  const s = [...plans].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt);
  return s.filter((p) => p.date <= date).pop() ?? s[0];
};

export async function loadCoach() {
  const [settings, weights, entries, flagRows, plans] = await Promise.all([getSettings(), db.weights.orderBy('id').toArray(), db.entries.toArray(), db.dayFlags.toArray(), db.plans.toArray()]);
  const t = today(), days = totalsByDay(entries);
  const w = weights.map((x) => ({ date: x.id, kg: x.kg }));
  const trend = weightTrend(w), flags = new Map(flagRows.map((f) => [f.id, f.status]));
  const profile = settings.profile;
  const prior = profile ? formulaExpenditure(profile) : 2200;
  const series = expenditureSeries({ weights: w, intake: new Map([...days].map(([d, m]) => [d, m.kcal])), flags, prior, until: addDays(t, -1) });
  const last = series[series.length - 1];
  const expenditure = last?.kcal ?? prior, kg = trend[trend.length - 1]?.trend ?? profile?.startKg ?? 70;
  const plan = planFor(plans, t);
  const checkInDue = settings.mode === 'coached' && !!plan && diffDays(plan.date, t) >= 7;
  return { settings, profile, weights: w, trend, days, flags, plans, plan, series, expenditure, sd: last?.sd ?? 300, learned: last?.learned ?? false, kg, checkInDue, next: profile ? computeTarget(profile, expenditure, kg) : undefined };
}
export type Coach = Awaited<ReturnType<typeof loadCoach>>;
export const useCoach = () => useLiveQuery(loadCoach, []);

export async function savePlan(macros: Macros, expenditure: number, mode: Plan['mode']) {
  const date = today();
  await db.transaction('rw', db.plans, async () => {
    await db.plans.where('date').equals(date).delete(); // one plan per day: the latest wins
    await db.plans.add({ id: uid(), date, macros, expenditure, mode, createdAt: Date.now() });
  });
}
export async function replan(profile: Profile) {
  const c = await loadCoach();
  const exp = c.learned ? c.expenditure : formulaExpenditure(profile, c.kg);
  await savePlan(computeTarget(profile, exp, c.kg).macros, exp, 'coached');
}
