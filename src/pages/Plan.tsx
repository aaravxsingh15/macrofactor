import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { Macros, Profile } from '../db/types';
import { saveSettings } from '../db/db';
import { replan, savePlan, useCoach } from '../lib/coach';
import { goalDate } from '../lib/engine';
import { addDays, fmtDay, today } from '../lib/dates';
import { kgTo, parseNum, r0, toKg } from '../lib/macros';
import { haptic } from '../platform/native';
import { Button, Card, Field, Header, Page, Section, Sheet, inputCls, toast } from '../components/ui';
import { MACROS } from '../components/macros';
import { DietFields, GoalFields, Preview, problemText } from '../components/GoalForm';
const GOAL = { lose: 'Lose weight', maintain: 'Maintain', gain: 'Gain weight' };
export default function Plan() {
  const c = useCoach(), [edit, setEdit] = useState(false), [manual, setManual] = useState(false);
  if (!c?.plan || !c.profile || !c.next) return null;
  const { plan, next, profile: p } = c, u = c.settings.weightUnit, coached = c.settings.mode === 'coached', eta = goalDate(p, c.kg, today());
  const accept = async () => { await savePlan(next.macros, c.expenditure, 'coached'); void haptic('success'); toast('New targets start today'); };
  const reached = p.goalKg && ((p.goal === 'lose' && c.kg <= p.goalKg) || (p.goal === 'gain' && c.kg >= p.goalKg));
  const history = [...c.plans].sort((a, b) => b.date.localeCompare(a.date)), dk = next.macros.kcal - plan.macros.kcal;
  return (
    <>
      <Header title="Plan" />
      <Page>
        {reached && <Card className="mb-4 p-4"><div className="font-bold">You’ve reached {kgTo(p.goalKg!, u).toFixed(1)} {u}</div><p className="mt-1 text-sm text-muted">Your trend weight is at your goal. Switching to maintain keeps you here.</p><Button variant="primary" className="mt-3" onClick={() => void (async () => { const n: Profile = { ...p, goal: 'maintain', ratePct: 0 }; await saveSettings({ profile: n }); await replan(n); toast('Now maintaining'); })()}>Switch to maintain</Button></Card>}
        {c.checkInDue && !reached && <Card className="mb-4 border-accent p-4"><h2 className="text-lg font-bold">Weekly check-in</h2>
          <p className="mt-1 text-sm text-muted">{c.learned ? `Your logs and weigh-ins put your expenditure at ${r0(c.expenditure)} kcal a day${Math.abs(c.expenditure - plan.expenditure) >= 10 ? `, ${c.expenditure > plan.expenditure ? 'up' : 'down'} from ${r0(plan.expenditure)}` : ', about the same as before'}.` : 'There isn’t enough data to adjust your expenditure yet. Log food most days and weigh in at least three times a week.'}</p>
          <div className="my-4 flex items-center gap-4"><div><div className="text-sm text-muted">Now</div><div className="text-2xl font-bold">{r0(plan.macros.kcal)}</div></div><ArrowRight className="text-muted" /><div><div className="text-sm text-muted">New</div><div className="text-2xl font-bold">{r0(next.macros.kcal)}</div></div><div className="ml-auto text-sm text-muted">{dk === 0 ? 'No change' : `${dk > 0 ? '+' : '−'}${r0(Math.abs(dk))} kcal`}</div></div>
          {next.floored && <p className="mb-3 text-sm text-muted">This is the lowest target the app will set for you.</p>}
          <div className="flex gap-2"><Button className="flex-1" onClick={() => void savePlan(plan.macros, c.expenditure, 'coached').then(() => toast('Keeping your targets for another week'))}>Keep current</Button><Button variant="primary" className="flex-1" onClick={() => void accept()}>Use new targets</Button></div></Card>}
        <Card className="mb-6 p-4"><div className="text-sm text-muted">Daily target</div><div className="text-5xl font-extrabold tracking-tight">{r0(plan.macros.kcal)}</div><div className="mb-4 text-muted">kcal</div>
          {MACROS.map((m) => <div key={m.key} className="flex items-center gap-3 border-t border-line py-2.5"><i className={`h-2.5 w-2.5 rounded-full ${m.bg}`} /><span className="flex-1">{m.label}</span><span className="tnum text-sm text-muted">{r0(plan.macros[m.key] * m.kcal / plan.macros.kcal * 100)}%</span><b className="tnum w-14 text-right">{r0(plan.macros[m.key])}g</b></div>)}
          <p className="border-t border-line pt-3 text-sm text-muted">{coached ? (c.checkInDue ? 'Check-in ready now.' : `Next check-in ${fmtDay(addDays(plan.date, 7), { weekday: 'long', month: 'short', day: 'numeric' })}.`) : 'You set these targets yourself, so check-ins are off.'}</p></Card>
        <Section title="Goal" action={<Button size="sm" onClick={() => setEdit(true)}>Change</Button>}><Card className="p-4"><div className="font-semibold">{GOAL[p.goal]}{p.goal !== 'maintain' && `, ${p.ratePct}% a week`}</div><div className="mt-1 text-sm text-muted">{p.goal !== 'maintain' && p.goalKg ? `${kgTo(c.kg, u).toFixed(1)} ${u} now, ${kgTo(p.goalKg, u).toFixed(1)} ${u} goal${eta && !reached ? `, around ${fmtDay(eta, { month: 'long', year: 'numeric' })}` : ''}` : `Trend weight ${kgTo(c.kg, u).toFixed(1)} ${u}`}</div></Card></Section>
        <Section title="Targets"><Card className="p-4"><p className="mb-3 text-sm text-muted">{coached ? 'The app sets your targets and suggests updates each week. You can take over at any time.' : 'Go back to coaching to have targets follow your real expenditure.'}</p><div className="flex flex-wrap gap-2"><Button onClick={() => setManual(true)}>Set my own targets</Button>{!coached && <Button variant="primary" onClick={() => void (async () => { await saveSettings({ mode: 'coached' }); await replan(p); toast('Coaching is on'); })()}>Turn coaching on</Button>}</div></Card></Section>
        {history.length > 1 && <Section title="History"><Card>{history.slice(0, 12).map((h) => <div key={h.id} className="flex justify-between border-b border-line px-4 py-3 text-sm last:border-0"><span>{fmtDay(h.date, { month: 'short', day: 'numeric', year: 'numeric' })}</span><span className="tnum text-muted">{r0(h.macros.kcal)} kcal, {r0(h.macros.protein)}/{r0(h.macros.carbs)}/{r0(h.macros.fat)}g</span></div>)}</Card></Section>}
      </Page>
      {edit && <EditGoal profile={p} kg={c.kg} unit={u} expenditure={c.expenditure} onClose={() => setEdit(false)} />}
      {manual && <Manual macros={plan.macros} expenditure={c.expenditure} onClose={() => setManual(false)} />}
    </>
  );
}
function EditGoal({ profile, kg, unit, expenditure, onClose }: { profile: Profile; kg: number; unit: 'kg' | 'lb'; expenditure: number; onClose: () => void }) {
  const [p, setP] = useState(profile), [g, setG] = useState(profile.goalKg ? kgTo(profile.goalKg, unit).toFixed(1) : ''), n = parseNum(g);
  const full: Profile = { ...p, goalKg: n && p.goal !== 'maintain' ? toKg(n, unit) : undefined }, err = problemText(full, kg, unit);
  return <Sheet full open onClose={onClose} title="Change goal" footer={<Button variant="primary" className="w-full" disabled={!!err} onClick={() => void (async () => { await saveSettings({ profile: full, mode: 'coached' }); await replan(full); toast('Plan updated'); onClose(); })()}>Update plan</Button>}>
    <GoalFields p={full} set={(x) => setP({ ...p, ...x })} kg={kg} unit={unit} goalText={g} setGoalText={setG} /><div className="my-5"><DietFields p={p} set={(x) => setP({ ...p, ...x })} /></div>{!err && <Preview p={full} expenditure={expenditure} kg={kg} />}</Sheet>;
}
function Manual({ macros, expenditure, onClose }: { macros: Macros; expenditure: number; onClose: () => void }) {
  const [v, setV] = useState({ protein: String(Math.round(macros.protein)), carbs: String(Math.round(macros.carbs)), fat: String(Math.round(macros.fat)) });
  const g = (k: keyof typeof v) => parseNum(v[k]) ?? 0, kcal = g('protein') * 4 + g('carbs') * 4 + g('fat') * 9, ok = kcal >= 1200 && kcal <= 8000;
  return <Sheet open onClose={onClose} title="Set my own targets" footer={<Button variant="primary" className="w-full" disabled={!ok} onClick={() => void (async () => { await savePlan({ kcal, protein: g('protein'), carbs: g('carbs'), fat: g('fat'), fiber: Math.round(kcal / 1000 * 14) }, expenditure, 'manual'); await saveSettings({ mode: 'manual' }); toast('Targets saved'); onClose(); })()}>Save targets</Button>}>
    <div className="mb-4"><span className="text-4xl font-extrabold">{r0(kcal)}</span> <span className="text-muted">kcal</span></div><div className="grid grid-cols-3 gap-3">{MACROS.map((m) => <Field key={m.key} label={`${m.label} (g)`}><input aria-label={`${m.label} target`} inputMode="numeric" value={v[m.key]} onChange={(e) => setV({ ...v, [m.key]: e.target.value })} className={inputCls} /></Field>)}</div>{!ok && <p role="alert" className="mt-3 text-sm text-danger">Targets need to total between 1,200 and 8,000 kcal.</p>}</Sheet>;
}
