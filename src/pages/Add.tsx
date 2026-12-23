import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChefHat, Zap } from 'lucide-react';
import { db } from '../db/db';
import type { Food } from '../db/types';
import { logFood } from '../lib/food';
import { relDay, today } from '../lib/dates';
import { r0 } from '../lib/macros';
import { haptic } from '../platform/native';
import { Button, Header, Page, toast } from '../components/ui';
import { AmountSheet, FoodPicker } from '../components/FoodPicker';
import { QuickAdd } from '../components/QuickAdd';
export default function Add() {
  const [sp] = useSearchParams(), nav = useNavigate(), d = sp.get('date'), date = d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : today();
  const h = Number(sp.get('hour') ?? NaN), [hour, setHour] = useState(h >= 0 && h < 24 ? h : new Date().getHours());
  const [food, setFood] = useState<Food | null>(null), [quick, setQuick] = useState(false), [count, setCount] = useState(0);
  const last = useLiveQuery(async () => (food ? (await db.foodMeta.get(food.id))?.lastGrams ?? null : null), [food]);
  const done = () => nav(date === today() ? '/log' : `/log?date=${date}`, { replace: true });
  return (
    <>
      <Header back title="Add food" sub={relDay(date)} right={count > 0 && <Button size="sm" variant="primary" onClick={done}>Done ({count})</Button>} />
      <Page><FoodPicker autoFocus={false} onPick={setFood} extras={<><Button size="sm" className="shrink-0" onClick={() => setQuick(true)}><Zap size={16} />Quick add</Button><Button size="sm" className="shrink-0" onClick={() => nav('/recipe')}><ChefHat size={16} />New recipe</Button></>} /></Page>
      {food && last !== undefined && <AmountSheet key={food.id} food={food} hour={hour} initial={last ? prev(food, last) : undefined} cta="Add to log" onClose={() => setFood(null)}
        onSave={(a) => void logFood({ food, date, ...a }).then(() => { setHour(a.hour); setCount(count + 1); void haptic('success'); toast(`Added ${food.name}, ${r0(food.per100.kcal * a.grams / 100)} kcal`); setFood(null); })} />}
      {quick && <QuickAdd date={date} hour={hour} onClose={() => { setQuick(false); }} />}
    </>
  );
}
/** Reopen a food at the amount used last time, in servings when it is a clean multiple. */
function prev(f: Food, grams: number) {
  const s = f.servings.find((x) => { const q = grams / x.grams; return Math.abs(q * 4 - Math.round(q * 4)) < 0.01 && q <= 20; });
  return s ? { grams, qty: grams / s.grams, servingLabel: s.label } : { grams, qty: grams, servingLabel: 'g' };
}
