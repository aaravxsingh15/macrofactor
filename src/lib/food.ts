import { z } from 'zod';
import { db } from '../db/db';
import type { Entry, Food, Macros } from '../db/types';
import { LIBRARY, LIB_BY_ID } from '../data/foods';
import { scale, uid } from './macros';
import { addDays } from './dates';

export async function getFood(id: string): Promise<Food | undefined> { return LIB_BY_ID.get(id) ?? (await db.foods.get(id)); }

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
/** Every typed word must match the start of a word (best) or appear anywhere; frequently used foods rank higher. */
export function searchFoods(q: string, own: Food[], uses: Map<string, number>, limit = 60): Food[] {
  const terms = norm(q).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const scored: { f: Food; s: number }[] = [];
  for (const f of [...own, ...LIBRARY]) {
    const hay = norm(`${f.name} ${f.brand ?? ''}`), words = hay.split(/[^a-z0-9%]+/);
    let s = 0, ok = true;
    for (const t of terms) {
      const i = words.findIndex((w) => w.startsWith(t));
      if (i >= 0) s += (words[i] === t ? 6 : 4) - Math.min(i, 3); else if (hay.includes(t)) s += 0.5; else { ok = false; break; }
    }
    if (ok) scored.push({ f, s: s + Math.min(4, Math.log2(1 + (uses.get(f.id) ?? 0))) + (f.source === 'library' ? 0 : 0.5) - hay.length / 200 });
  }
  return scored.sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.f);
}

export interface LogInput { food: Food; grams: number; qty: number; servingLabel: string; date: string; hour: number }
export async function logFood(i: LogInput) {
  await db.transaction('rw', db.entries, db.foodMeta, async () => {
    await db.entries.add({ id: uid(), date: i.date, hour: i.hour, foodId: i.food.id, name: i.food.name, brand: i.food.brand, grams: i.grams, qty: i.qty, servingLabel: i.servingLabel, macros: scale(i.food.per100, i.grams / 100), createdAt: Date.now() });
    const m = await db.foodMeta.get(i.food.id);
    await db.foodMeta.put({ ...m, id: i.food.id, lastUsed: Date.now(), uses: (m?.uses ?? 0) + 1, lastGrams: i.grams });
  });
}
export async function quickAdd(name: string, macros: Macros, date: string, hour: number) {
  await db.entries.add({ id: uid(), date, hour, name: name.trim() || 'Quick add', macros, createdAt: Date.now() });
}
export async function copyDay(from: string, to: string): Promise<number> {
  const src = await db.entries.where('date').equals(from).toArray();
  await db.entries.bulkAdd(src.map((e): Entry => ({ ...e, id: uid(), date: to, createdAt: Date.now() })));
  return src.length;
}
export const copyYesterday = (to: string) => copyDay(addDays(to, -1), to);
export async function toggleFavorite(id: string) { const m = await db.foodMeta.get(id); await db.foodMeta.put({ ...m, id, favorite: !m?.favorite }); }

// --- Open Food Facts (packaged foods). Only the barcode or search words are sent. ---
const n = z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().finite().nonnegative().optional().catch(undefined));
const product = z.object({
  code: z.coerce.string(), product_name: z.string().nullish(), brands: z.union([z.string(), z.array(z.string())]).nullish(), serving_size: z.string().nullish(), serving_quantity: n,
  nutriments: z.record(z.string(), z.unknown()).nullish(),
});
export function parseProduct(raw: unknown): Food | null {
  const r = product.safeParse(raw); if (!r.success || !r.data.nutriments) return null;
  const p = r.data, m = p.nutriments!, get = (k: string, s: string) => n.parse(m[`${k}${s}_100g`]);
  // Some labels only list values for the product as prepared.
  const s = ['', '_prepared'].find((x) => get('energy-kcal', x) !== undefined || get('energy', x) !== undefined);
  if (s === undefined) return null;
  const kcal = get('energy-kcal', s) ?? get('energy', s)! / 4.184;
  if (kcal > 950) return null;
  const b = (Array.isArray(p.brands) ? p.brands[0] : p.brands?.split(',')[0])?.trim();
  const brand = b?.startsWith('xx:') ? b.slice(3).replace(/(^|-)(\w)/g, (_, d, c) => (d ? ' ' : '') + c.toUpperCase()) : b;
  const name = p.product_name?.trim() || (brand ? `${brand} product` : ''); if (!name) return null;
  return { id: `off:${p.code}`, name: s ? `${name} (as prepared)` : name, brand: brand || undefined, barcode: p.code, source: 'off', updatedAt: Date.now(),
    servings: p.serving_quantity ? [{ label: `1 serving${p.serving_size ? ` (${p.serving_size})` : ''}`, grams: p.serving_quantity }] : [],
    per100: { kcal, protein: get('proteins', s) ?? 0, carbs: get('carbohydrates', s) ?? 0, fat: get('fat', s) ?? 0, fiber: get('fiber', s) ?? 0 } };
}
/** Community entries are sometimes wrong. True when the macros can't account for the stated calories. */
export function looksWrong({ per100: m }: Food) {
  const calc = m.protein * 4 + m.carbs * 4 + m.fat * 9;
  return m.protein + m.carbs + m.fat > 105 || Math.abs(calc - m.fiber * 2 - m.kcal) > Math.max(40, m.kcal * 0.3);
}
const FIELDS = 'code,product_name,brands,serving_size,serving_quantity,nutriments';
async function getJson(url: string) {
  const r = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`Food database returned ${r.status}`);
  return r.json();
}
export async function lookupBarcode(code: string): Promise<Food | null> {
  const local = await db.foods.where('barcode').equals(code).first(); if (local) return local;
  const j = await getJson(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`);
  return j?.product ? parseProduct({ ...j.product, code }) : null;
}
export async function searchOnline(q: string): Promise<Food[]> {
  const j = await getJson(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&page_size=40&fields=${FIELDS}`);
  return ((j?.hits ?? []) as unknown[]).map(parseProduct).filter((x): x is Food => !!x && !looksWrong(x));
}
/** Online foods are cached on first use so they work offline afterwards. */
export async function remember(f: Food) { if (f.source === 'off') await db.foods.put(f); }
