import { type ReactNode, lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChefHat, Globe, Pencil, Plus, ScanBarcode, Search, Star, X } from 'lucide-react';
import { db } from '../db/db';
import type { Food, Macros } from '../db/types';
import { LIBRARY, LIB_BY_ID } from '../data/foods';
import { looksWrong, lookupBarcode, remember, searchFoods, searchOnline, toggleFavorite } from '../lib/food';
import { parseNum, r0, r1, scale } from '../lib/macros';
import { fmtHour } from '../lib/dates';
import { Button, Chip, Empty, Field, IconButton, Sheet, inputCls, toast } from './ui';
import { MacroLine } from './macros';
import { FoodForm } from './FoodForm';
const Scanner = lazy(() => import('./Scanner'));

type Tab = 'recent' | 'favorites' | 'mine' | 'library';
export function FoodRow({ food, onClick, right }: { food: Food; onClick: () => void; right?: ReactNode }) {
  const s = food.servings[0], g = s?.grams ?? 100;
  return (
    <div className="flex items-center border-b border-line last:border-0">
      <button type="button" onClick={onClick} className="min-w-0 flex-1 px-4 py-3 text-left">
        <div className="truncate font-medium">{food.name}{food.source === 'recipe' && <ChefHat size={14} className="ml-1.5 inline text-muted" aria-label="Recipe" />}</div>
        <div className="truncate text-sm text-muted">{food.brand ? `${food.brand}, ` : ''}{r0(food.per100.kcal * g / 100)} kcal, {s ? s.label : '100 g'}</div>
      </button>{right}
    </div>
  );
}

export function FoodPicker({ onPick, extras, autoFocus }: { onPick: (f: Food) => void; extras?: ReactNode; autoFocus?: boolean }) {
  const [q, setQ] = useState(''); const [tab, setTab] = useState<Tab | null>(null);
  const [online, setOnline] = useState<{ q: string; list: Food[] } | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const [scan, setScan] = useState(false); const [form, setForm] = useState<{ food?: Food; barcode?: string; name?: string; review?: boolean } | null>(null);
  const own = useLiveQuery(() => db.foods.toArray(), []), meta = useLiveQuery(() => db.foodMeta.toArray(), []);
  const { uses, fav, recent } = useMemo(() => {
    const m = meta ?? [], by = new Map((own ?? []).map((f) => [f.id, f])), get = (id: string) => LIB_BY_ID.get(id) ?? by.get(id);
    return { uses: new Map(m.map((x) => [x.id, x.uses ?? 0])), fav: new Set(m.filter((x) => x.favorite).map((x) => x.id)), recent: m.filter((x) => x.lastUsed).sort((a, b) => b.lastUsed! - a.lastUsed!).slice(0, 40).map((x) => get(x.id)).filter((x): x is Food => !!x) };
  }, [meta, own]);
  const t = tab ?? (meta === undefined || recent.length ? 'recent' : 'library');
  const results = useMemo(() => searchFoods(q, own ?? [], uses), [q, own, uses]);
  useEffect(() => { setErr(''); }, [q]);
  const list = q.trim() ? results : t === 'recent' ? recent : t === 'favorites' ? [...(own ?? []), ...LIBRARY].filter((f) => fav.has(f.id)) : t === 'mine' ? (own ?? []).filter((f) => f.source !== 'off') : LIBRARY;
  const pick = (f: Food) => { void remember(f); onPick(f); };
  const goOnline = async () => {
    const term = q.trim(); setBusy(true); setErr('');
    try { setOnline({ q: term, list: await searchOnline(term) }); } catch { setErr(navigator.onLine ? 'The online food database isn’t responding. Try again in a minute.' : 'You’re offline. Connect to search packaged foods.'); } finally { setBusy(false); }
  };
  const onCode = async (code: string) => {
    setScan(false); setBusy(true);
    try { const f = await lookupBarcode(code); if (f && f.source === 'off' && looksWrong(f)) setForm({ food: f, review: true }); else if (f) pick(f); else { toast('Not in the database yet. Add it from the label.'); setForm({ barcode: code }); } }
    catch { toast('Couldn’t look that up. Add it from the label instead.'); setForm({ barcode: code }); } finally { setBusy(false); }
  };
  const star = (f: Food) => <IconButton label={fav.has(f.id) ? `Remove ${f.name} from favourites` : `Add ${f.name} to favourites`} onClick={() => { void remember(f); void toggleFavorite(f.id); }}><Star size={18} className={fav.has(f.id) ? 'text-accent' : 'text-muted'} fill={fav.has(f.id) ? 'currentColor' : 'none'} /></IconButton>;
  return (
    <div>
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1"><Search size={18} className="pointer-events-none absolute left-3 top-3.5 text-muted" />
          <input aria-label="Search foods" autoFocus={autoFocus} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search foods" className={`${inputCls} pl-10 pr-10`} enterKeyHint="search" />
          {q && <button type="button" aria-label="Clear search" onClick={() => setQ('')} className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-muted"><X size={18} /></button>}</div>
        <Button aria-label="Scan barcode" className="w-11 shrink-0 px-0!" onClick={() => setScan(true)}><ScanBarcode size={20} /></Button>
      </div>
      {!q.trim() && <><div className="scroll-x mt-3 flex gap-2">{extras}<Button size="sm" className="shrink-0" onClick={() => setForm({})}><Plus size={16} />New food</Button></div>
        <div className="scroll-x mt-3 flex gap-2">{([['recent', 'Recent'], ['favorites', 'Favourites'], ['mine', 'My foods'], ['library', 'Library']] as const).map(([v, l]) => <Chip key={v} active={t === v} onClick={() => setTab(v)}>{l}</Chip>)}</div></>}
      {busy && <p role="status" className="mt-3 text-sm text-muted">Looking it up…</p>}
      <div className="mt-3 overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface empty:hidden">{list.map((f) => <FoodRow key={f.id} food={f} onClick={() => pick(f)} right={<>{f.source === 'custom' && !q && t === 'mine' && <IconButton label={`Edit ${f.name}`} onClick={() => setForm({ food: f })}><Pencil size={17} className="text-muted" /></IconButton>}{star(f)}</>} />)}</div>
      {!q.trim() && !list.length && meta && <Empty title={t === 'favorites' ? 'No favourites yet' : t === 'mine' ? 'No foods of your own yet' : 'Nothing logged yet'} body={t === 'favorites' ? 'Tap the star beside any food to keep it here.' : t === 'mine' ? 'Add a food from its label, or build a recipe.' : 'Foods you log show up here for next time.'} />}
      {q.trim() && <div className="mt-4 space-y-2">
        {!results.length && <p className="text-sm text-muted">Nothing in your library matches “{q.trim()}”.</p>}
        {online?.q === q.trim() ? <><h2 className="text-sm font-semibold">Packaged foods</h2>{online.list.length ? <div className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">{online.list.map((f) => <FoodRow key={f.id} food={f} onClick={() => pick(f)} right={star(f)} />)}</div> : <p className="text-sm text-muted">No packaged foods found.</p>}<p className="text-xs text-muted">From Open Food Facts, entered by its community. Check against the label.</p></>
          : <Button className="w-full" disabled={busy} onClick={() => void goOnline()}><Globe size={18} />Search packaged foods online</Button>}
        {err && <p role="alert" className="text-sm text-danger">{err}</p>}
        <Button className="w-full" onClick={() => setForm({ name: q.trim() })}><Plus size={18} />Create “{q.trim()}”</Button>
      </div>}
      {scan && <Suspense fallback={null}><Scanner onCode={(c) => void onCode(c)} onClose={() => setScan(false)} /></Suspense>}
      {form && <FoodForm {...form} onClose={() => setForm(null)} onSaved={(f) => { const editing = !!form.food && !form.review; setForm(null); if (!editing) onPick(f); }} />}
    </div>
  );
}

export interface Amount { grams: number; qty: number; servingLabel: string; hour: number }
export function AmountSheet({ food, initial, hour, cta, onClose, onSave, extra }: { food: Food; initial?: Partial<Amount>; hour?: number; cta: string; onClose: () => void; onSave: (a: Amount) => void; extra?: ReactNode }) {
  const opts = useMemo(() => [...food.servings, { label: 'g', grams: 1 }], [food]);
  const start = initial?.servingLabel ? Math.max(0, opts.findIndex((o) => o.label === initial.servingLabel)) : 0;
  const matched = !initial?.servingLabel || opts[start].label === initial.servingLabel;
  const [si, setSi] = useState(matched ? start : opts.length - 1);
  const [qty, setQty] = useState(() => String(matched && initial?.qty ? +initial.qty.toFixed(2) : initial?.grams ? +initial.grams.toFixed(1) : opts[start].label === 'g' ? 100 : 1));
  const [h, setH] = useState(initial?.hour ?? hour ?? new Date().getHours());
  const n = parseNum(qty), grams = (n ?? 0) * opts[si].grams, m: Macros = scale(food.per100, grams / 100), ok = !!n && grams <= 10000;
  return (
    <Sheet open onClose={onClose} title={food.name} footer={<div className="flex gap-2">{extra}<Button variant="primary" className="flex-1" disabled={!ok} onClick={() => onSave({ grams, qty: n!, servingLabel: opts[si].label, hour: h })}>{cta}</Button></div>}>
      {food.brand && <div className="-mt-2 mb-2 text-sm text-muted">{food.brand}</div>}
      <div className="mb-4 rounded-2xl bg-elevated p-4"><div className="text-3xl font-bold">{r0(m.kcal)} <span className="text-base font-medium text-muted">kcal</span></div><div className="mt-1 text-sm"><MacroLine m={m} /></div><div className="mt-1 text-xs text-muted">{r0(grams)} g total, {r1(m.fiber)} g fibre</div></div>
      <div className="grid grid-cols-[1fr_2fr] gap-3">
        <Field label="Amount"><input autoFocus aria-label="Amount" inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} onFocus={(e) => e.target.select()} className={inputCls} /></Field>
        <Field label="Serving"><select aria-label="Serving" value={si} onChange={(e) => { const k = +e.target.value; setQty(opts[k].label === 'g' ? String(Math.round(grams) || 100) : grams && opts[si].label === 'g' ? String(+(grams / opts[k].grams).toFixed(2)) : qty); setSi(k); }} className={inputCls}>{opts.map((o, k) => <option key={o.label} value={k}>{o.label === 'g' ? 'grams' : `${o.label} (${r1(o.grams)} g)`}</option>)}</select></Field>
      </div>
      {hour !== undefined && <div className="mt-3"><Field label="Time"><select aria-label="Time" value={h} onChange={(e) => setH(+e.target.value)} className={inputCls}>{Array.from({ length: 24 }, (_, k) => <option key={k} value={k}>{fmtHour(k)}</option>)}</select></Field></div>}
    </Sheet>
  );
}

