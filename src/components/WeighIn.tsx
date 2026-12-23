import { useState } from 'react';
import { db } from '../db/db';
import { today } from '../lib/dates';
import { kgTo, parseNum, toKg } from '../lib/macros';
import { haptic } from '../platform/native';
import { Button, Field, Sheet, inputCls, toast } from './ui';
export function WeighIn({ unit, last, date: d0, onClose }: { unit: 'kg' | 'lb'; last?: number; date?: string; onClose: () => void }) {
  const [v, setV] = useState(last ? kgTo(last, unit).toFixed(1) : ''), [date, setDate] = useState(d0 ?? today());
  const n = parseNum(v), kg = n === undefined ? 0 : toKg(n, unit), ok = kg >= 30 && kg <= 350 && /^\d{4}-/.test(date) && date <= today();
  const save = async () => { await db.weights.put({ id: date, kg, updatedAt: Date.now() }); void haptic('success'); toast('Weight saved'); onClose(); };
  return (
    <Sheet open onClose={onClose} title={d0 ? 'Edit weigh-in' : 'Log weight'} footer={<div className="flex gap-2">{d0 && <Button variant="danger" onClick={() => void db.weights.delete(d0).then(onClose)}>Delete</Button>}<Button variant="primary" className="flex-1" disabled={!ok} onClick={() => void save()}>Save weight</Button></div>}>
      <div className="grid grid-cols-2 gap-3"><Field label={`Weight (${unit})`}><input aria-label="Weight" autoFocus inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} onFocus={(e) => e.target.select()} className={inputCls} /></Field>
        <Field label="Date"><input type="date" max={today()} value={date} disabled={!!d0} onChange={(e) => setDate(e.target.value)} className={inputCls} /></Field></div>
      <p className="mt-3 text-sm text-muted">Weigh in at the same time each day, ideally in the morning before eating. Single readings bounce around, so follow the trend.</p>
    </Sheet>
  );
}
