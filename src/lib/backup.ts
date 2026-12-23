import { z } from 'zod';
import { db } from '../db/db';

const TABLES = ['settings', 'foods', 'entries', 'weights', 'dayFlags', 'plans', 'foodMeta'] as const;
const num = z.number().finite().nonnegative(), date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const macros = z.object({ kcal: num, protein: num, carbs: num, fat: num, fiber: num });
const row = <T extends z.ZodRawShape>(s: T) => z.array(z.looseObject({ id: z.string(), ...s })).default([]);
const schema = z.object({
  format: z.literal('macroform-backup'), version: z.literal(1), exportedAt: z.number(),
  data: z.object({
    settings: row({}), foods: row({ name: z.string(), per100: macros, servings: z.array(z.object({ label: z.string(), grams: num })) }),
    entries: row({ date, hour: z.number().int().min(0).max(23), name: z.string(), macros }),
    weights: z.array(z.looseObject({ id: date, kg: z.number().min(20).max(500) })).default([]),
    dayFlags: z.array(z.looseObject({ id: date, status: z.enum(['complete', 'exclude']) })).default([]),
    plans: row({ date, macros, expenditure: num }), foodMeta: row({}),
  }),
});
export async function createBackup() {
  const data: Record<string, unknown[]> = {};
  for (const t of TABLES) data[t] = await db.table(t).toArray();
  return JSON.stringify({ format: 'macroform-backup', version: 1, exportedAt: Date.now(), data });
}
/** Validates the whole file before touching anything, then replaces all data in one transaction. */
export async function restoreBackup(json: string) {
  let raw: unknown; try { raw = JSON.parse(json); } catch { throw new Error('That file isn’t a MACROFORM backup.'); }
  const r = schema.safeParse(raw); if (!r.success) throw new Error('That file isn’t a valid MACROFORM backup.');
  await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) { await db.table(t).clear(); await db.table(t).bulkPut(r.data.data[t] as unknown[]); }
  });
  return { entries: r.data.data.entries.length, weights: r.data.data.weights.length };
}
export async function entriesCsv() {
  const q = (s: unknown) => { let v = String(s ?? ''); if (/^[=+\-@\t]/.test(v)) v = `'${v}`; return `"${v.replace(/"/g, '""')}"`; };
  const rows = await db.entries.orderBy('date').toArray();
  return ['date,hour,food,brand,grams,kcal,protein_g,carbs_g,fat_g,fiber_g', ...rows.map((e) => [e.date, e.hour, q(e.name), q(e.brand), e.grams ?? '', ...[e.macros.kcal, e.macros.protein, e.macros.carbs, e.macros.fat, e.macros.fiber].map((n) => n.toFixed(1))].join(','))].join('\n');
}
export async function eraseAll() { await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => { for (const t of TABLES) await db.table(t).clear(); }); }
