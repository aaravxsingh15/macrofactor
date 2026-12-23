import { expect, it } from 'vitest';
import { LIBRARY } from './foods';
it('every library food is well formed and its macros roughly explain its calories', () => {
  expect(new Set(LIBRARY.map((f) => f.id)).size).toBe(LIBRARY.length);
  const bad = LIBRARY.filter((f) => {
    const { kcal, protein: p, carbs: c, fat, fiber } = f.per100;
    if (![kcal, p, c, fat, fiber, ...f.servings.map((s) => s.grams)].every(Number.isFinite) || p + c + fat > 101 || !f.servings.length) return true;
    if (/Beer|Wine|Whisky/.test(f.name)) return false; // alcohol carries its own calories
    const hi = p * 4 + c * 4 + fat * 9, lo = hi - fiber * 4;
    return kcal > hi * 1.12 + 8 || kcal < lo * 0.85 - 8;
  });
  expect(bad.map((f) => f.name)).toEqual([]);
});
