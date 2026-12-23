import type { Diet, Goal, Profile, ProteinLevel } from '../db/types';
import { computeTarget, goalDate, goalProblem } from '../lib/engine';
import { fmtDay, today } from '../lib/dates';
import { kgTo, r0 } from '../lib/macros';
import { Field, Segmented, inputCls } from './ui';
export const RATES: Record<Goal, { v: number; l: string }[]> = { lose: [{ v: 0.25, l: 'Gentle' }, { v: 0.5, l: 'Steady' }, { v: 0.75, l: 'Fast' }, { v: 1, l: 'Fastest' }], maintain: [], gain: [{ v: 0.1, l: 'Lean' }, { v: 0.25, l: 'Steady' }, { v: 0.5, l: 'Fast' }] };
export function problemText(p: Profile, kg: number, unit: 'kg' | 'lb') { const e = goalProblem(p, kg); return e?.startsWith('goal-low:') ? `That goal is below the healthy range for your height. The lowest this app will coach to is ${kgTo(+e.slice(9), unit).toFixed(1)} ${unit}.` : e; }
export function GoalFields({ p, set, kg, unit, goalText, setGoalText }: { p: Profile; set: (x: Partial<Profile>) => void; kg: number; unit: 'kg' | 'lb'; goalText: string; setGoalText: (s: string) => void }) {
  const err = problemText(p, kg, unit);
  return (
    <div className="space-y-5">
      <Segmented value={p.goal} onChange={(goal) => set({ goal, ratePct: goal === 'lose' ? 0.5 : goal === 'gain' ? 0.25 : 0 })} options={[{ value: 'lose', label: 'Lose' }, { value: 'maintain', label: 'Maintain' }, { value: 'gain', label: 'Gain' }]} />
      {p.goal !== 'maintain' && <><Field label={`Goal weight (${unit}), optional`}><input aria-label="Goal weight" inputMode="decimal" value={goalText} onChange={(e) => setGoalText(e.target.value)} className={inputCls} /></Field>
        <div><div className="mb-1 text-sm text-muted">Pace</div><Segmented value={p.ratePct} onChange={(ratePct) => set({ ratePct })} options={RATES[p.goal].map((r) => ({ value: r.v, label: r.l }))} /><p className="mt-2 text-sm text-muted">About {kgTo(kg * p.ratePct / 100, unit).toFixed(2)} {unit} a week ({p.ratePct}% of your weight).{p.ratePct >= 1 && ' This is hard to sustain, so keep it short.'}</p></div></>}
      {err && <p role="alert" className="text-sm text-danger">{err}</p>}
    </div>
  );
}
export function DietFields({ p, set }: { p: Profile; set: (x: Partial<Profile>) => void }) {
  return (
    <div className="space-y-5">
      <div><div className="mb-1 text-sm text-muted">Protein</div><Segmented<ProteinLevel> value={p.protein} onChange={(protein) => set({ protein })} options={[{ value: 'moderate', label: 'Moderate' }, { value: 'high', label: 'High' }, { value: 'veryhigh', label: 'Very high' }]} /><p className="mt-2 text-xs text-muted">High suits most people who lift. If you have kidney disease, ask your doctor first.</p></div>
      <div><div className="mb-1 text-sm text-muted">Carbs and fat</div><Segmented<Diet> value={p.diet} onChange={(diet) => set({ diet })} options={[{ value: 'balanced', label: 'Balanced' }, { value: 'lowfat', label: 'Low fat' }, { value: 'lowcarb', label: 'Low carb' }, { value: 'keto', label: 'Keto' }]} /></div>
    </div>
  );
}
export function Preview({ p, expenditure, kg }: { p: Profile; expenditure: number; kg: number }) {
  const t = computeTarget(p, expenditure, kg), d = goalDate(p, kg, today());
  return (
    <div><div className="text-5xl font-extrabold tracking-tight">{r0(t.macros.kcal)}</div><div className="mt-1 text-muted">kcal a day</div>
      <div className="mt-3 text-sm">{r0(t.macros.protein)}g protein, {r0(t.macros.carbs)}g carbs, {r0(t.macros.fat)}g fat</div>
      <p className="mt-2 text-sm text-muted">You burn about {r0(expenditure)} kcal a day.{t.floored ? ` This plan stops at ${r0(t.macros.kcal)} kcal so it doesn’t go too low, which means slower loss than the pace you picked.` : d && d > today() ? ` At this pace you’d reach your goal around ${fmtDay(d, { month: 'long', year: 'numeric' })}.` : ''}</p></div>
  );
}
