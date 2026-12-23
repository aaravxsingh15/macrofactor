// Seeds 60 days of simulated data in a throwaway browser and captures the store screenshots.
import { chromium, devices } from 'playwright';
import { mkdirSync } from 'node:fs';
const out = process.argv[2] ?? 'public/screenshots', extra = !!process.argv[2]; mkdirSync(out, { recursive: true });
const b = await chromium.launch();
const ctx = await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'en-IN' });
const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('CON', m.text()));
const base = 'http://localhost:4173'; await p.goto(`${base}/onboarding`); await p.waitForTimeout(500);
if (extra) await p.screenshot({ path: `${out}/onboarding.png` });
await p.evaluate(async () => {
  const db = await new Promise((r) => { const q = indexedDB.open('macroform'); q.onsuccess = () => r(q.result); });
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647 - 0.5;
  const key = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const F = { oats: ['Oats, dry', 379, 13.2, 67.7, 6.5, 10.1], whey: ['Whey protein powder', 400, 78, 8, 6, 0], ban: ['Banana', 89, 1.1, 22.8, 0.3, 2.6], ckn: ['Chicken curry, home style', 130, 13, 4, 7, 0.8], rice: ['White rice, cooked', 130, 2.7, 28.2, 0.3, 0.4], roti: ['Roti / chapati, no ghee', 264, 9.2, 50, 3, 8.5], dal: ['Dal tadka', 105, 5.8, 13, 3.4, 3.3], pan: ['Paneer bhurji', 210, 13, 5, 15.5, 1], curd: ['Curd (dahi), whole milk', 61, 3.5, 4.7, 3.3, 0], alm: ['Almonds', 579, 21.2, 21.6, 49.9, 12.5] };
  const day = [[8, 'oats', 60, 1, '60 g bowl'], [8, 'whey', 30, 1, '1 scoop'], [8, 'ban', 118, 1, '1 medium'], [13, 'ckn', 300, 1.5, '1 bowl'], [13, 'rice', 200, 1, '1 plate'], [13, 'curd', 150, 1, '1 bowl'], [17, 'alm', 28, 1, '1 handful'], [17, 'whey', 30, 1, '1 scoop'], [21, 'roti', 120, 3, '1 roti'], [21, 'dal', 200, 1, '1 bowl'], [21, 'pan', 150, 1, '1 bowl']];
  const tx = db.transaction(['settings', 'entries', 'weights', 'plans', 'foodMeta'], 'readwrite'), P = (t, o) => tx.objectStore(t).put(o); let kg = 82;
  for (let n = -60; n <= 0; n++) {
    let tot = 0; const list = n === 0 ? day.slice(0, 7) : day;
    list.forEach(([hour, k, g, qty, sl], i) => { const f = n === 0 ? 1 : Math.max(0.5, 1 + rnd() * 0.5), [name, ...m] = F[k], x = m.map((v) => v * g * f / 100); tot += x[0]; P('entries', { id: `${n}-${i}`, date: key(n), hour, foodId: 'x' + k, name, grams: g * f, qty, servingLabel: sl, macros: { kcal: x[0], protein: x[1], carbs: x[2], fat: x[3], fiber: x[4] }, createdAt: i }); });
    if (n % 5 !== 0) P('weights', { id: key(n), kg: kg + rnd() * 1.1, updatedAt: 0 }); kg += (tot - 2680) / 7700;
  }
  [[-60, 2090, 2380], [-46, 2090, 2440], [-32, 2140, 2560], [-18, 2190, 2620], [-3, 2230, 2660]].forEach(([n, k, e], i) => P('plans', { id: 'p' + i, date: key(n), macros: { kcal: k, protein: 155, carbs: Math.round((k * .7 - 620) / 4), fat: Math.round(k * .3 / 9), fiber: 30 }, expenditure: e, mode: 'coached', createdAt: i }));
  P('settings', { id: 'settings', onboarded: true, weightUnit: 'kg', theme: 'dark', haptics: true, reminder: false, reminderTime: '20:00', mode: 'coached', checkInDay: 1, updatedAt: 0, profile: { sex: 'male', birthYear: 1998, heightCm: 178, startKg: 82, activity: 'light', goal: 'lose', goalKg: 74, ratePct: 0.5, diet: 'balanced', protein: 'high' } });
  await new Promise((r) => { tx.oncomplete = r; });
});
const shot = async (path, name, o = {}) => { await p.goto(base + path); await p.waitForTimeout(500); if (o.act) { await o.act(); await p.waitForTimeout(300); } const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) console.log('OVERFLOW', name, over); await p.screenshot({ path: `${out}/${name}.png`, fullPage: !!o.full }); };
for (const [a, n] of [['/', 'today'], ['/trends', 'trends'], ['/log', 'log'], ['/plan', 'plan']]) await shot(a, n);
if (extra) {
  await shot('/add', 'add', { act: () => p.getByLabel('Search foods').fill('chicken') });
  await shot('/add', 'amount', { act: async () => { await p.getByLabel('Search foods').fill('roti'); await p.getByRole('button', { name: /^Roti/ }).first().click(); } });
  await shot('/trends', 'trends-full', { full: true, act: () => p.getByRole('button', { name: 'Show daily numbers' }).click() });
  await shot('/settings', 'settings'); await p.setViewportSize({ width: 1200, height: 900 }); await shot('/download', 'download', { full: true });
  await p.setViewportSize({ width: 360, height: 740 }); await shot('/download', 'download-m', { full: true }); await shot('/', 'today-small');
  await p.evaluate(async () => { const db = await new Promise((r) => { const q = indexedDB.open('macroform'); q.onsuccess = () => r(q.result); }); const s = db.transaction('settings', 'readwrite').objectStore('settings'); const v = await new Promise((r) => { const g = s.get('settings'); g.onsuccess = () => r(g.result); }); v.theme = 'light'; s.put(v); });
  await shot('/', 'today-light');
}
await b.close();
