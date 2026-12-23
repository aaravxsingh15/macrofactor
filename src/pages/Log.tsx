import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, ChevronRight, Copy, Plus, Trash2, UtensilsCrossed } from 'lucide-react';
import { db } from '../db/db';
import type { Entry, Food } from '../db/types';
import { planFor, useCoach } from '../lib/coach';
import { copyYesterday, getFood } from '../lib/food';
import { addDays, dayNum, fmtHour, fromNum, relDay, today, weekOf, localDate } from '../lib/dates';
import { ZERO, r0, scale, sum } from '../lib/macros';
import { dayStatus } from '../lib/engine';
import { Button, Card, Empty, Header, IconButton, Page, Segmented, toast } from '../components/ui';
import { MacroLine, MacroMeters } from '../components/macros';
import { AmountSheet } from '../components/FoodPicker';
import { QuickAdd } from '../components/QuickAdd';

export default function Log() {
  const [sp, setSp] = useSearchParams(), nav = useNavigate(), t = today();
  const raw = sp.get('date'), date = raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) && fromNum(dayNum(raw)) === raw ? raw : t;
  const go = (d: string) => setSp(d === t ? {} : { date: d }, { replace: true });
  const c = useCoach(), entries = useLiveQuery(() => db.entries.where('date').equals(date).toArray(), [date]);
  const [edit, setEdit] = useState<{ e: Entry; food?: Food } | null>(null);
  if (!c?.plan || !entries) return null;
  const total = entries.length ? sum(entries.map((e) => e.macros)) : ZERO, target = planFor(c.plans, date)!.macros;
  const hours = [...new Set(entries.map((e) => e.hour))].sort((a, b) => a - b), flag = c.flags.get(date), st = dayStatus(total.kcal, flag, c.expenditure);
  const openEdit = async (e: Entry) => { let food = e.foodId ? await getFood(e.foodId) : undefined; if (e.grams) food = { ...(food ?? { id: e.foodId ?? e.id, source: 'custom', servings: e.qty && e.servingLabel && e.servingLabel !== 'g' ? [{ label: e.servingLabel, grams: e.grams / e.qty }] : [] }), name: e.name, brand: e.brand, per100: scale(e.macros, 100 / e.grams) } as Food; setEdit({ e, food: e.grams ? food : undefined }); };
  const del = async (e: Entry) => { await db.entries.delete(e.id); setEdit(null); toast('Removed'); };
  const setFlag = (v: 'auto' | 'complete' | 'exclude') => void (v === 'auto' ? db.dayFlags.delete(date) : db.dayFlags.put({ id: date, status: v }));
  return (
    <>
      <Header title="Food log" right={date !== t && <Button size="sm" variant="ghost" onClick={() => go(t)}>Today</Button>} />
      <Page>
        <div className="mb-3 flex items-center justify-between"><IconButton label="Previous day" onClick={() => go(addDays(date, -1))}><ChevronLeft size={22} /></IconButton><h2 className="font-bold" aria-live="polite">{relDay(date)}</h2><IconButton label="Next day" onClick={() => go(addDays(date, 1))}><ChevronRight size={22} /></IconButton></div>
        <div className="mb-4 grid grid-cols-7 gap-1">{weekOf(date).map((d) => { const k = c.days.get(d)?.kcal ?? 0, on = d === date; return (
          <button key={d} type="button" aria-current={on ? 'date' : undefined} aria-label={`${relDay(d)}, ${r0(k)} kcal`} onClick={() => go(d)} className={`flex flex-col items-center rounded-xl py-2 text-xs ${on ? 'bg-text text-bg' : 'text-muted'}`}>
            <span>{localDate(d).toLocaleDateString(undefined, { weekday: 'narrow' })}</span><span className={`text-base font-bold ${on ? '' : d === t ? 'text-accent' : 'text-text'}`}>{localDate(d).getDate()}</span><span className={`mt-1 h-1 w-5 rounded-full ${k ? (on ? 'bg-bg' : 'bg-muted') : 'bg-transparent'}`} /></button>); })}</div>
        <Card className="mb-4 p-4"><div className="mb-3"><span className="text-2xl font-bold">{r0(total.kcal)}</span><span className="text-muted"> / {r0(target.kcal)} kcal</span></div><MacroMeters eaten={total} target={target} /><div className="mt-3 text-xs text-muted">Fibre {r0(total.fiber)} / {r0(target.fiber)}g</div></Card>
        {!entries.length && <Empty icon={<UtensilsCrossed size={28} />} title="Nothing logged" body="Add what you ate, or copy the day before." action={<div className="flex flex-wrap justify-center gap-2"><Button variant="primary" onClick={() => nav(`/add?date=${date}`)}><Plus size={18} />Add food</Button><Button onClick={() => void copyYesterday(date).then((n) => toast(n ? `Copied ${n} item${n === 1 ? '' : 's'}` : 'The day before is empty'))}><Copy size={16} />Copy previous day</Button></div>} />}
        {hours.map((h) => { const l = entries.filter((e) => e.hour === h).sort((a, b) => a.createdAt - b.createdAt), m = sum(l.map((e) => e.macros)); return (
          <section key={h} className="mb-4"><div className="mb-1.5 flex items-center justify-between pl-1"><h3 className="font-bold">{fmtHour(h)} <span className="ml-1 font-normal text-muted">{r0(m.kcal)} kcal</span></h3><IconButton label={`Add food at ${fmtHour(h)}`} onClick={() => nav(`/add?date=${date}&hour=${h}`)}><Plus size={19} /></IconButton></div>
            <Card className="overflow-hidden">{l.map((e) => <button key={e.id} type="button" onClick={() => void openEdit(e)} className="flex w-full items-center gap-3 border-b border-line px-4 py-3 text-left last:border-0"><div className="min-w-0 flex-1"><div className="truncate font-medium">{e.name}</div><div className="truncate text-sm text-muted">{e.grams ? (e.servingLabel === 'g' ? `${r0(e.grams)} g` : (e.qty === 1 ? e.servingLabel : `${+(e.qty ?? 0).toFixed(2)} × ${e.servingLabel}`)) : 'Quick add'}</div><div className="mt-0.5 text-xs text-muted"><MacroLine m={e.macros} /></div></div><div className="tnum font-bold">{r0(e.macros.kcal)}</div></button>)}</Card></section>); })}
        {date < t && <section className="mt-6"><h3 className="mb-1 font-bold">Use this day to learn your expenditure?</h3><p className="mb-2 text-sm text-muted">{st === 'low' ? 'This day looks only partly logged, so it’s being skipped.' : st === 'counted' ? 'This day counts.' : st === 'excluded' ? 'You’ve left this day out.' : 'Nothing logged, so it’s being skipped.'}</p>
          <Segmented value={flag ?? 'auto'} onChange={setFlag} options={[{ value: 'auto', label: 'Automatic' }, { value: 'complete', label: 'Complete' }, { value: 'exclude', label: 'Leave out' }]} /></section>}
      </Page>
      {edit?.food && <AmountSheet food={edit.food} initial={edit.e} hour={edit.e.hour} cta="Save changes" onClose={() => setEdit(null)} extra={<Button variant="danger" aria-label="Remove from log" onClick={() => void del(edit.e)}><Trash2 size={18} /></Button>}
        onSave={(a) => void db.entries.update(edit.e.id, { ...a, macros: scale(edit.food!.per100, a.grams / 100) }).then(() => setEdit(null))} />}
      {edit && !edit.food && <QuickAdd entry={edit.e} date={date} hour={edit.e.hour} onClose={() => setEdit(null)} onDelete={() => void del(edit.e)} />}
    </>
  );
}
