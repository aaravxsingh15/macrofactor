import { useState } from 'react';
import { Link } from 'react-router';
import type { Activity, Profile } from '../db/types';
import { db, saveSettings } from '../db/db';
import { savePlan } from '../lib/coach';
import { computeTarget, formulaExpenditure } from '../lib/engine';
import { today } from '../lib/dates';
import { kgTo, parseNum, toKg } from '../lib/macros';
import { Button, Field, Segmented, inputCls } from '../components/ui';
import { DietFields, GoalFields, Preview, problemText } from '../components/GoalForm';
import { Logo } from '../components/Logo';
const ACTS: { v: Activity; l: string; d: string }[] = [{ v: 'sedentary', l: 'Mostly sitting', d: 'Desk days, little exercise' }, { v: 'light', l: 'Lightly active', d: 'Some walking, or 1 to 3 workouts a week' }, { v: 'moderate', l: 'Active', d: 'On your feet a lot, or 4 to 5 workouts a week' }, { v: 'high', l: 'Very active', d: 'Physical job, or hard training most days' }];
export default function Onboarding() {
  const [step, setStep] = useState(0), [unit, setUnit] = useState<'kg' | 'lb'>('kg');
  const [f, setF] = useState({ year: '', height: '', ft: '', inch: '', weight: '', goal: '' }), [q, setQ] = useState<Omit<Profile, 'birthYear' | 'heightCm' | 'startKg' | 'goalKg'>>({ sex: 'male', activity: 'light', goal: 'lose', ratePct: 0.5, diet: 'balanced', protein: 'high' });
  const [age, h, wt] = [parseNum(f.year) ?? 0, unit === 'kg' ? parseNum(f.height) ?? 0 : ((parseNum(f.ft) ?? 0) * 12 + (parseNum(f.inch) ?? 0)) * 2.54, toKg(parseNum(f.weight) ?? 0, unit)];
  const gn = parseNum(f.goal), p: Profile = { ...q, birthYear: new Date().getFullYear() - Math.floor(age), heightCm: h, startKg: wt, goalKg: gn && q.goal !== 'maintain' ? toKg(gn, unit) : undefined };
  const range = age > 0 && age < 18 ? 'MACROFORM is for adults aged 18 and over.' : null, okStats = age >= 18 && age <= 100 && h >= 120 && h <= 230 && wt >= 30 && wt <= 350;
  const exp = okStats ? formulaExpenditure(p) : 0, err = okStats ? problemText(p, wt, unit) : null;
  const inp = (k: keyof typeof f, l: string) => <Field label={l}><input aria-label={l} inputMode="decimal" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={inputCls} /></Field>;
  const swap = (u: 'kg' | 'lb') => { if (u === unit) return; const c = (s: string) => { const n = parseNum(s); return n ? kgTo(toKg(n, unit), u).toFixed(1) : s; }; const total = h / 2.54; setF({ ...f, weight: c(f.weight), goal: c(f.goal), ...(h ? (u === 'lb' ? { ft: String(Math.floor(Math.round(total) / 12)), inch: String(Math.round(total) % 12) } : { height: String(Math.round(h)) }) : {}) }); setUnit(u); };
  const finish = async () => {
    await db.weights.put({ id: today(), kg: wt, updatedAt: Date.now() });
    await savePlan(computeTarget(p, exp, wt).macros, exp, 'coached');
    await saveSettings({ profile: p, weightUnit: unit, onboarded: true, mode: 'coached' }); // App redirects once this is visible
  };
  const steps = [
    { t: 'Track macros. Learn what you really burn.', ok: true, cta: 'Get started', body: <div className="space-y-4 text-muted"><p>Log what you eat and step on the scale. MACROFORM compares the two to work out how many calories your body uses, then updates your targets each week.</p><p>No account, no ads. Everything stays on this device.</p><p className="text-sm">It gives general guidance, not medical advice. If you’re pregnant, have a medical condition, or have a history of disordered eating, talk to a professional before using calorie targets. By continuing you accept the <Link className="underline" to="/legal/terms">terms</Link> and <Link className="underline" to="/legal/privacy">privacy policy</Link>.</p></div> },
    { t: 'About you', ok: okStats, cta: 'Continue', body: <div className="space-y-4"><Segmented value={unit} onChange={swap} options={[{ value: 'kg', label: 'kg and cm' }, { value: 'lb', label: 'lb and ft' }]} /><div><div className="mb-1 text-sm text-muted">Sex, used by the calorie formula</div><Segmented value={q.sex} onChange={(sex) => setQ({ ...q, sex })} options={[{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }]} /></div>{inp('year', 'Age')}{unit === 'kg' ? inp('height', 'Height (cm)') : <div className="grid grid-cols-2 gap-3">{inp('ft', 'Height (ft)')}{inp('inch', 'Height (in)')}</div>}{inp('weight', `Weight (${unit})`)}{range && <p role="alert" className="text-sm text-danger">{range}</p>}</div> },
    { t: 'A normal week', ok: true, cta: 'Continue', body: <div role="radiogroup" className="space-y-2">{ACTS.map((a) => <button key={a.v} type="button" role="radio" aria-checked={q.activity === a.v} onClick={() => setQ({ ...q, activity: a.v })} className={`block w-full rounded-2xl border px-4 py-3 text-left ${q.activity === a.v ? 'border-accent bg-accent/10' : 'border-line bg-surface'}`}><div className="font-semibold">{a.l}</div><div className="text-sm text-muted">{a.d}</div></button>)}<p className="pt-2 text-sm text-muted">A rough guess is fine. Your own data replaces it.</p></div> },
    { t: 'Your goal', ok: !err, cta: 'Continue', body: <GoalFields p={p} set={(x) => setQ({ ...q, ...x })} kg={wt} unit={unit} goalText={f.goal} setGoalText={(goal) => setF({ ...f, goal })} /> },
    { t: 'How you like to eat', ok: true, cta: 'See my plan', body: <DietFields p={p} set={(x) => setQ({ ...q, ...x })} /> },
    { t: 'Your starting plan', ok: !err && okStats, cta: 'Start tracking', body: <><Preview p={p} expenditure={exp} kg={wt} /><p className="mt-6 text-sm text-muted">This is a formula’s guess. Log food most days and weigh in at least three times a week, and it starts adjusting to you after about a week.</p></> },
  ];
  const s = steps[step];
  return (
    <main className="safe-top safe-bottom mx-auto flex min-h-dvh max-w-lg flex-col px-5">
      <div className="flex items-center gap-2 py-5 font-bold"><Logo />MACROFORM</div>
      <div role="progressbar" aria-label="Setup" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={step + 1} className="mb-8 h-1 rounded-full bg-line"><div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${(step + 1) / steps.length * 100}%` }} /></div>
      <h1 className="mb-6 text-3xl font-extrabold tracking-tight">{s.t}</h1><div className="flex-1">{s.body}</div>
      <div className="sticky bottom-0 flex gap-2 bg-bg py-5">{step > 0 && <Button size="lg" onClick={() => setStep(step - 1)}>Back</Button>}<Button size="lg" variant="primary" className="flex-1" disabled={!s.ok} onClick={() => (step === steps.length - 1 ? void finish() : (setStep(step + 1), window.scrollTo(0, 0)))}>{s.cta}</Button></div>
    </main>
  );
}
