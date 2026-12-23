import { beforeEach, describe, expect, it } from 'vitest';
import { db, saveSettings } from '../db/db';
import { LIB_BY_ID, LIBRARY } from '../data/foods';
import { copyDay, logFood, looksWrong, parseProduct, searchFoods } from './food';
import { createBackup, entriesCsv, eraseAll, restoreBackup } from './backup';
import { loadCoach, savePlan } from './coach';
import { addDays, today } from './dates';

beforeEach(eraseAll);
const egg = LIB_BY_ID.get('lib:egg-whole-boiled')!;
const log = (date: string) => logFood({ food: egg, grams: 100, qty: 2, servingLabel: '1 large egg', date, hour: 8 });

describe('search', () => {
  it('finds sensible first results', () => {
    const top = (q: string) => searchFoods(q, [], new Map())[0]?.name;
    expect(top('egg')).toMatch(/^Egg/); expect(top('chick breast')).toMatch(/Chicken breast/); expect(top('roti')).toMatch(/Roti/); expect(top('paneer')).toMatch(/^Paneer/);
    expect(top('zzz')).toBeUndefined(); expect(searchFoods('  ', [], new Map())).toEqual([]);
  });
  it('ranks foods you use often higher', () => { const f = LIBRARY.find((x) => x.name === 'Curd rice')!; expect(searchFoods('rice', [], new Map([[f.id, 60]]))[0].id).toBe(f.id); });
});
describe('open food facts', () => {
  it('parses products and rejects unusable ones', () => {
    expect(parseProduct({ code: '1', product_name: 'Bar', brands: 'X, Y', serving_quantity: '40', nutriments: { 'energy-kcal_100g': '400', proteins_100g: 20 } })).toMatchObject({ brand: 'X', per100: { kcal: 400, protein: 20, fat: 0 }, servings: [{ grams: 40 }] });
    expect(parseProduct({ code: '1', product_name: 'kJ', nutriments: { energy_100g: 418.4 } })?.per100.kcal).toBeCloseTo(100);
    expect(parseProduct({ code: '1', brands: ['xx:maggi'], nutriments: { 'energy-kcal_prepared_100g': 384 } })).toMatchObject({ name: 'Maggi product (as prepared)', per100: { kcal: 384 } });
    const cola = (fat_100g: number) => parseProduct({ code: '1', product_name: 'Cola', nutriments: { 'energy-kcal_100g': 43, carbohydrates_100g: 10.8, fat_100g } })!;
    expect(looksWrong(cola(20))).toBe(true); expect(looksWrong(cola(0))).toBe(false);
    expect(parseProduct({ code: '1', product_name: 'No data', nutriments: {} })).toBeNull(); expect(parseProduct(null)).toBeNull();
  });
});
describe('storage', () => {
  it('logs, snapshots and copies', async () => {
    await log('2026-01-01'); expect((await db.entries.toArray())[0].macros.kcal).toBe(155);
    expect(await copyDay('2026-01-01', '2026-01-02')).toBe(1); expect(await db.entries.count()).toBe(2);
  });
  it('backup round-trips, and a bad file changes nothing', async () => {
    await log('2026-01-01'); await saveSettings({ name: 'A' }); const b = await createBackup();
    await expect(restoreBackup('{"format":"macroform-backup"}')).rejects.toThrow(); await expect(restoreBackup('nope')).rejects.toThrow();
    expect(await db.entries.count()).toBe(1);
    await eraseAll(); expect(await restoreBackup(b)).toEqual({ entries: 1, weights: 0 }); expect((await db.settings.get('settings'))?.name).toBe('A');
  });
  it('csv neutralises formulas', async () => { await db.entries.add({ id: 'x', date: '2026-01-01', hour: 1, name: '=1+1', macros: egg.per100, createdAt: 0 }); expect(await entriesCsv()).toContain(`"'=1+1"`); });
  it('check-in becomes due after a week and today is not used to learn', async () => {
    await saveSettings({ profile: { sex: 'male', birthYear: 1996, heightCm: 180, startKg: 80, activity: 'light', goal: 'maintain', ratePct: 0, diet: 'balanced', protein: 'high' } });
    await savePlan(egg.per100, 2400, 'coached'); expect((await loadCoach()).checkInDue).toBe(false);
    await db.plans.toCollection().modify({ date: addDays(today(), -7) }); await log(today());
    const c = await loadCoach(); expect(c.checkInDue).toBe(true); expect(c.series).toEqual([]);
  });
});
