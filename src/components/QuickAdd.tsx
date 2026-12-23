import { useState } from 'react';
import { db } from '../db/db';
import type { Entry } from '../db/types';
import { quickAdd } from '../lib/food';
import { parseNum, r0 } from '../lib/macros';
import { fmtHour } from '../lib/dates';
import { Button, Field, Sheet, inputCls, toast } from './ui';
export function QuickAdd({ entry, date, hour, onClose, onDelete }: { entry?: Entry; date: string; hour: number; onClose: () => void; onDelete?: () => void }) {
  const s = (n?: number) => (n ? String(+n.toFixed(1)) : ''), m = entry?.macros;
  const [v, setV] = useState({ name: entry?.name ?? '', kcal: s(m?.kcal), protein: s(m?.protein), carbs: s(m?.carbs), fat: s(m?.fat) }), [h, setH] = useState(hour);
  const g = (k: 'protein' | 'carbs' | 'fat') => parseNum(v[k]) ?? 0, calc = g('protein') * 4 + g('carbs') * 4 + g('fat') * 9, kcal = parseNum(v.kcal) ?? calc, ok = kcal > 0 && kcal < 10000;
  const save = async () => {
    const macros = { kcal, protein: g('protein'), carbs: g('carbs'), fat: g('fat'), fiber: m?.fiber ?? 0 };
    if (entry) await db.entries.update(entry.id, { name: v.name.trim() || 'Quick add', macros, hour: h }); else { await quickAdd(v.name, macros, date, h); toast('Added'); }
    onClose();
  };
  const f = (k: keyof typeof v, label: string, ph?: string) => <Field label={label}><input aria-label={label} inputMode={k === 'name' ? 'text' : 'decimal'} placeholder={ph} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} className={inputCls} /></Field>;
  return (
    <Sheet open onClose={onClose} title={entry ? 'Edit entry' : 'Quick add'} footer={<div className="flex gap-2">{onDelete && <Button variant="danger" onClick={onDelete}>Remove</Button>}<Button variant="primary" className="flex-1" disabled={!ok} onClick={() => void save()}>{entry ? 'Save changes' : 'Add to log'}</Button></div>}>
      <div className="space-y-3">{f('kcal', 'Calories (kcal)', calc ? `${r0(calc)} from macros` : '')}<div className="grid grid-cols-3 gap-3">{f('protein', 'Protein (g)')}{f('carbs', 'Carbs (g)')}{f('fat', 'Fat (g)')}</div>{f('name', 'Name (optional)')}
        <Field label="Time"><select value={h} onChange={(e) => setH(+e.target.value)} className={inputCls}>{Array.from({ length: 24 }, (_, k) => <option key={k} value={k}>{fmtHour(k)}</option>)}</select></Field></div>
    </Sheet>
  );
}
