import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { useCoach, planFor } from '../lib/coach';
import { addDays, diffDays, fmtDay, today } from '../lib/dates';
import { dayStatus } from '../lib/engine';
import { kgTo, r0, sum, scale } from '../lib/macros';
import { Button, Card, Empty, Header, IconButton, Page, Segmented, Stat } from '../components/ui';
import { LineChart, MacroColumns } from '../components/charts';
import { WeighIn } from '../components/WeighIn';
export default function Trends() {
  const c = useCoach(), [range, setRange] = useState(30), [weigh, setWeigh] = useState<{ date?: string; kg?: number } | null>(null), [table, setTable] = useState(false);
  if (!c?.plan) return null;
  const t = today(), from = range ? addDays(t, -range + 1) : '0000', u = c.settings.weightUnit, w = (kg: number) => `${kgTo(kg, u).toFixed(1)} ${u}`;
  const trend = c.trend.filter((p) => p.date >= from), exp = c.series.filter((p) => p.date >= from);
  const first = [...c.days.keys()].sort()[0] ?? t, n = Math.min(range || 3650, Math.max(7, diffDays(first, t) + 1));
  const cols = Array.from({ length: n }, (_, i) => addDays(t, i - n + 1)).map((d) => ({ date: d, m: c.days.get(d), target: planFor(c.plans, d)?.macros.kcal }));
  const full = cols.filter((d) => d.date < t && d.m && dayStatus(d.m.kcal, c.flags.get(d.date), c.expenditure) === 'counted'), avg = full.length ? scale(sum(full.map((d) => d.m!)), 1 / full.length) : null;
  const goal = c.profile?.goal !== 'maintain' ? c.profile?.goalKg : undefined, diff = trend.length > 1 ? trend[trend.length - 1].trend - trend[0].trend : null;
  return (
    <>
      <Header title="Trends" right={<Button size="sm" onClick={() => setWeigh({})}><Plus size={16} />Weight</Button>} />
      <Page>
        <Segmented className="mb-4" value={range} onChange={setRange} options={[{ value: 30, label: '30 days' }, { value: 90, label: '90 days' }, { value: 365, label: 'Year' }, { value: 0, label: 'All' }]} />
        <Card className="mb-3 p-4"><h2 className="font-bold">Weight trend</h2><p className="mb-3 text-sm text-muted">{diff !== null ? `${diff > 0 ? 'Up' : 'Down'} ${Math.abs(kgTo(diff, u)).toFixed(1)} ${u} in this range. ` : ''}Dots are scale readings.</p>
          {trend.length > 1 ? <LineChart label="Trend" dotLabel="Scale" fmt={(v) => `${v.toFixed(1)} ${u}`} data={trend.map((p) => ({ date: p.date, v: kgTo(p.trend, u), dot: p.scale !== undefined ? kgTo(p.scale, u) : undefined }))} refLine={goal && Math.abs(goal - c.kg) < 2 ? { v: kgTo(goal, u), label: `Goal ${w(goal)}` } : undefined} /> : <Empty title="Two weigh-ins start the line" action={<Button variant="primary" onClick={() => setWeigh({})}>Log weight</Button>} />}</Card>
        <Card className="mb-3 p-4"><h2 className="font-bold">Expenditure</h2><p className="mb-3 text-sm text-muted">{c.learned ? `You burn about ${r0(c.expenditure)} kcal a day, give or take ${r0(c.sd)}. The shaded band shows how sure that is.` : `Starting at ${r0(c.expenditure)} kcal from your stats. It begins adjusting after about a week of food logs and weigh-ins.`}</p>
          {exp.length > 1 && c.learned && <LineChart label="Expenditure" fmt={(v) => `${r0(v)} kcal`} data={exp.map((p) => ({ date: p.date, v: p.kcal }))} band={exp.map((p) => p.sd)} />}</Card>
        <Card className="mb-3 p-4"><h2 className="font-bold">Nutrition</h2><p className="mb-3 text-sm text-muted">Calories by the macro they came from.</p><MacroColumns data={cols} />
          {avg && <div className="mt-4"><div className="mb-2 text-sm text-muted">Daily average over {full.length} complete day{full.length === 1 ? '' : 's'}</div><div className="grid grid-cols-4 gap-2"><Stat label="kcal" value={r0(avg.kcal)} /><Stat label="Protein" value={`${r0(avg.protein)}g`} /><Stat label="Carbs" value={`${r0(avg.carbs)}g`} /><Stat label="Fat" value={`${r0(avg.fat)}g`} /></div></div>}</Card>
        <Button className="w-full" aria-expanded={table} onClick={() => setTable(!table)}>{table ? 'Hide' : 'Show'} daily numbers</Button>
        {table && <div className="mt-3 overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface"><table className="tnum w-full text-right text-sm"><thead className="text-muted"><tr><th className="p-3 text-left font-medium">Day</th><th className="p-2 font-medium">Weight</th><th className="p-2 font-medium">Trend</th><th className="p-2 font-medium">Eaten</th><th className="p-2 font-medium">Burned</th><th /></tr></thead>
          <tbody>{[...cols].reverse().slice(0, 120).map((d) => { const p = c.trend.find((x) => x.date === d.date), e = c.series.find((x) => x.date === d.date); return <tr key={d.date} className="border-t border-line"><td className="whitespace-nowrap p-3 text-left">{fmtDay(d.date)}</td><td className="p-2">{p?.scale !== undefined ? kgTo(p.scale, u).toFixed(1) : '–'}</td><td className="p-2">{p ? kgTo(p.trend, u).toFixed(1) : '–'}</td><td className="p-2">{d.m ? r0(d.m.kcal) : '–'}</td><td className="p-2">{e ? r0(e.kcal) : '–'}</td><td>{p?.scale !== undefined && <IconButton label={`Edit weigh-in for ${fmtDay(d.date)}`} onClick={() => setWeigh({ date: d.date, kg: p.scale })}><Pencil size={15} className="text-muted" /></IconButton>}</td></tr>; })}</tbody></table></div>}
      </Page>
      {weigh && <WeighIn unit={u} date={weigh.date} last={weigh.kg ?? c.weights[c.weights.length - 1]?.kg ?? c.kg} onClose={() => setWeigh(null)} />}
    </>
  );
}
