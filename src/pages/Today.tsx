import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ChevronRight, Scale, Settings as Cog } from 'lucide-react';
import { useCoach } from '../lib/coach';
import { planFor } from '../lib/coach';
import { addDays, fmtDay, today, weekOf } from '../lib/dates';
import { ZERO, kgTo, r0 } from '../lib/macros';
import { Button, Card, Header, IconButton, Page } from '../components/ui';
import { MacroMeters } from '../components/macros';
import { MacroColumns, Spark } from '../components/charts';
import { Logo } from '../components/Logo';
import { WeighIn } from '../components/WeighIn';

export default function Today() {
  const c = useCoach(), nav = useNavigate(), [weigh, setWeigh] = useState(false), t = today();
  if (!c?.plan) return null;
  const eaten = c.days.get(t) ?? ZERO, target = c.plan.macros, left = Math.round(target.kcal - eaten.kcal), u = c.settings.weightUnit;
  const week = weekOf(t).map((d) => ({ date: d, m: c.days.get(d), target: planFor(c.plans, d)?.macros.kcal }));
  const recent = c.trend.slice(-28), change = recent.length > 7 ? recent[recent.length - 1].trend - recent[Math.max(0, recent.length - 8)].trend : null;
  const weighed = c.weights.some((w) => w.date === t), exp = c.series.slice(-28).map((p) => p.kcal);
  return (
    <>
      <Header title={<span className="flex items-center gap-2"><Logo size={26} />MACROFORM</span>} right={<IconButton label="Settings" onClick={() => nav('/settings')}><Cog size={21} /></IconButton>} />
      <Page>
        {c.checkInDue && <button type="button" onClick={() => nav('/plan')} className="mb-4 flex w-full items-center gap-3 rounded-[var(--radius-card)] bg-accent px-4 py-3.5 text-left text-accent-ink"><div className="flex-1"><div className="font-bold">Your weekly check-in is ready</div><div className="text-sm">See your updated targets.</div></div><ChevronRight size={20} /></button>}
        <Card className="mb-3 p-4">
          <div className="flex items-end justify-between gap-3">
            <div><div className="text-sm text-muted">{fmtDay(t, { weekday: 'long', month: 'long', day: 'numeric' })}</div>
              <div className="mt-1 text-6xl font-extrabold leading-none tracking-tight" data-testid="kcal-left">{r0(Math.abs(left))}</div><div className="mt-1.5 text-muted">{left >= 0 ? 'kcal left' : 'kcal over target'}</div></div>
            <div className="pb-0.5 text-right text-sm text-muted"><div><b className="text-text">{r0(eaten.kcal)}</b> eaten</div><div><b className="text-text">{r0(target.kcal)}</b> target</div></div>
          </div>
          <div className="mb-5 mt-4 h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-text transition-[width] duration-300" style={{ width: `${Math.min(100, eaten.kcal / target.kcal * 100)}%` }} /></div>
          <MacroMeters eaten={eaten} target={target} />
        </Card>
        {!weighed && <Button className="mb-3 w-full" onClick={() => setWeigh(true)}><Scale size={18} />Log today’s weight</Button>}
        <Card className="mb-3 p-4"><h2 className="mb-3 font-bold">This week</h2><MacroColumns data={week} selected={t} onSelect={(d) => d <= addDays(t, 7) && nav(`/log?date=${d}`)} /></Card>
        <div className="grid grid-cols-2 gap-3">
          <Link to="/trends"><Card className="h-full p-4"><h2 className="text-sm text-muted">Expenditure</h2><div className="mt-0.5 text-2xl font-bold">{r0(c.expenditure)}</div><div className="mb-2 text-xs text-muted">{c.learned ? `± ${r0(c.sd)} kcal a day` : 'Starting estimate, kcal a day'}</div><Spark values={exp} /></Card></Link>
          <Link to="/trends"><Card className="h-full p-4"><h2 className="text-sm text-muted">Trend weight</h2><div className="mt-0.5 text-2xl font-bold">{kgTo(c.kg, u).toFixed(1)} <span className="text-base font-medium text-muted">{u}</span></div><div className="mb-2 text-xs text-muted">{change === null ? 'Keep weighing in' : `${change > 0 ? '+' : change < 0 ? '−' : ''}${Math.abs(kgTo(change, u)).toFixed(2)} ${u} in 7 days`}</div><Spark values={recent.map((p) => p.trend)} /></Card></Link>
        </div>
      </Page>
      {weigh && <WeighIn unit={u} last={c.weights[c.weights.length - 1]?.kg ?? c.kg} onClose={() => setWeigh(false)} />}
    </>
  );
}
