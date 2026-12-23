import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Plus, X } from 'lucide-react';
import { db } from '../db/db';
import type { Food } from '../db/types';
import { parseNum, r0, scale, sum, uid } from '../lib/macros';
import { Button, Card, Empty, Field, Header, IconButton, Page, Section, Sheet, inputCls, toast } from '../components/ui';
import { MacroLine } from '../components/macros';
import { AmountSheet, FoodPicker } from '../components/FoodPicker';
export default function Recipe() {
  const nav = useNavigate(), [name, setName] = useState(''), [portions, setPortions] = useState('4'), [cooked, setCooked] = useState('');
  const [ing, setIng] = useState<NonNullable<Food['ingredients']>>([]), [pick, setPick] = useState(false), [food, setFood] = useState<Food | null>(null);
  const total = sum(ing.map((i) => i.macros)), rawG = ing.reduce((a, i) => a + i.grams, 0), n = parseNum(portions), g = parseNum(cooked) || rawG, ok = name.trim() && ing.length && n && g;
  const save = async () => {
    await db.foods.put({ id: `rec:${uid()}`, name: name.trim(), source: 'recipe', ingredients: ing, portions: n!, servings: [{ label: '1 portion', grams: g / n! }], per100: scale(total, 100 / g), updatedAt: Date.now() });
    toast('Recipe saved to My foods'); nav(-1);
  };
  return (
    <>
      <Header back title="New recipe" />
      <Page>
        <div className="mb-6 space-y-3"><Field label="Recipe name"><input aria-label="Recipe name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} className={inputCls} /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Makes (portions)"><input inputMode="decimal" value={portions} onChange={(e) => setPortions(e.target.value)} className={inputCls} /></Field><Field label="Cooked weight (g)"><input inputMode="decimal" value={cooked} onChange={(e) => setCooked(e.target.value)} placeholder={rawG ? r0(rawG) : 'Optional'} className={inputCls} /></Field></div>
          <p className="text-xs text-muted">Weigh the finished dish if you plan to log it by the gram. Otherwise the ingredient weight is used.</p></div>
        <Section title="Ingredients" action={<Button size="sm" onClick={() => setPick(true)}><Plus size={16} />Add</Button>}>
          {ing.length ? <Card className="overflow-hidden">{ing.map((i, k) => <div key={k} className="flex items-center border-b border-line py-1 pl-4 last:border-0"><div className="min-w-0 flex-1"><div className="truncate font-medium">{i.name}</div><div className="text-sm text-muted">{r0(i.grams)} g, {r0(i.macros.kcal)} kcal</div></div><IconButton label={`Remove ${i.name}`} onClick={() => setIng(ing.filter((_, j) => j !== k))}><X size={18} /></IconButton></div>)}</Card> : <Empty title="No ingredients yet" body="Add everything that goes in, oil included." />}
        </Section>
        {ing.length > 0 && !!n && <Card className="mb-4 p-4"><div className="text-sm text-muted">Each portion</div><div className="text-2xl font-bold">{r0(total.kcal / n)} kcal</div><MacroLine m={scale(total, 1 / n)} /></Card>}
        <Button variant="primary" size="lg" className="w-full" disabled={!ok} onClick={() => void save()}>Save recipe</Button>
      </Page>
      <Sheet full open={pick} onClose={() => setPick(false)} title="Add ingredient"><FoodPicker onPick={(f) => { setPick(false); setFood(f); }} /></Sheet>
      {food && <AmountSheet food={food} cta="Add ingredient" onClose={() => setFood(null)} onSave={(a) => { setIng([...ing, { foodId: food.id, name: food.name, grams: a.grams, macros: scale(food.per100, a.grams / 100) }]); setFood(null); }} />}
    </>
  );
}
