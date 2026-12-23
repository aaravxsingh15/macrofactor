import { useState } from 'react';
import { db } from '../db/db';
import type { Food } from '../db/types';
import { parseNum, r0, r1, scale, uid } from '../lib/macros';
import { Button, Field, Sheet, inputCls, toast } from './ui';

export function FoodForm({ food, barcode, name, review, onClose, onSaved }: { review?: boolean; food?: Food; barcode?: string; name?: string; onClose: () => void; onSaved: (f: Food) => void }) {
  const sv = food?.servings[0], b = sv?.grams ?? 100, init = food ? scale(food.per100, b / 100) : null, s = (n?: number) => (n === undefined ? '' : String(+n.toFixed(1)));
  const [v, setV] = useState({ name: food?.name ?? name ?? '', brand: food?.brand ?? '', label: sv?.label ?? '', grams: String(b), kcal: s(init?.kcal), protein: s(init?.protein), carbs: s(init?.carbs), fat: s(init?.fat), fiber: s(init?.fiber) });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  const g = parseNum(v.grams), kcal = parseNum(v.kcal), P = parseNum(v.protein) ?? 0, C = parseNum(v.carbs) ?? 0, F = parseNum(v.fat) ?? 0, calc = P * 4 + C * 4 + F * 9;
  const tooMuch = !!g && P + C + F > g * 1.02;
  const ok = v.name.trim() && g && kcal !== undefined && !tooMuch;
  const save = async () => {
    const f: Food = { id: (review ? undefined : food?.id) ?? `own:${uid()}`, name: v.name.trim(), brand: v.brand.trim() || undefined, barcode: food?.barcode ?? barcode, source: 'custom', updatedAt: Date.now(),
      servings: [{ label: v.label.trim() || `${r1(g!)} g serving`, grams: g! }], per100: scale({ kcal: kcal!, protein: P, carbs: C, fat: F, fiber: parseNum(v.fiber) ?? 0 }, 100 / g!) };
    await db.foods.put(f); toast('Food saved'); onSaved(f);
  };
  const num = (k: 'kcal' | 'protein' | 'carbs' | 'fat' | 'fiber', l: string) => <Field label={l}><input aria-label={l} inputMode="decimal" value={v[k]} onChange={set(k)} className={inputCls} /></Field>;
  return (
    <Sheet open full onClose={onClose} title={review ? 'Check this food' : food ? 'Edit food' : 'New food'} footer={<div className="flex gap-2">{food && !review && <Button variant="danger" onClick={() => void db.foods.delete(food.id).then(() => { toast('Food deleted. Past logs are kept.'); onClose(); })}>Delete</Button>}<Button variant="primary" className="flex-1" disabled={!ok} onClick={() => void save()}>Save food</Button></div>}>
      <div className="space-y-3">
        {review && <p role="alert" className="rounded-xl bg-elevated p-3 text-sm">The online entry for this product doesn’t add up. Correct it from the label before saving.</p>}
        <Field label="Name"><input aria-label="Name" value={v.name} onChange={set('name')} maxLength={120} className={inputCls} /></Field>
        <Field label="Brand (optional)"><input value={v.brand} onChange={set('brand')} maxLength={80} className={inputCls} /></Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Serving name (optional)"><input value={v.label} onChange={set('label')} placeholder="1 bar" maxLength={40} className={inputCls} /></Field><Field label="Serving weight (g)"><input aria-label="Serving weight (g)" inputMode="decimal" value={v.grams} onChange={set('grams')} className={inputCls} /></Field></div>
        <p className="pt-2 text-sm font-semibold">Nutrition for that serving</p>
        {num('kcal', 'Calories (kcal)')}<div className="grid grid-cols-2 gap-3">{num('protein', 'Protein (g)')}{num('carbs', 'Carbs (g)')}{num('fat', 'Fat (g)')}{num('fiber', 'Fibre (g)')}</div>
        {tooMuch ? <p role="alert" className="text-sm text-danger">These macros add up to more than the serving weighs. Check the label.</p>
          : kcal !== undefined && calc > 20 && Math.abs(calc - kcal) > Math.max(25, kcal * 0.25) && <p className="text-sm text-muted">The macros work out to about {r0(calc)} kcal. Worth a second look at the label.</p>}
      </div>
    </Sheet>
  );
}
