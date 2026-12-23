# MACROFORM

A private, offline-first macro tracker that learns how many calories you really burn. Sibling to [REPFORM](https://github.com/aaravxsingh15/REPFORM).

- **Food log:** 200+ everyday and Indian foods offline, barcode scanning, packaged-food search, custom foods, recipes, quick add, copy previous day
- **Adaptive expenditure:** compares what you eat with your weight trend, and shows how sure it is
- **Weekly check-ins:** suggests updated calorie and macro targets that you accept or keep
- **Trends:** weight, expenditure and nutrition charts, plus a daily table
- **Private:** no account, ads or analytics. Data stays on the device, with JSON backup and CSV export

Built with React 19, TypeScript, Vite, Tailwind CSS 4, Dexie (IndexedDB) and Capacitor 9.

## Run it

Needs Node 24.

```bash
npm ci
npm run dev                      # http://localhost:5173
npm test                         # unit tests
npm run build && npm run e2e     # browser tests against the production build
```

## Layout

```
src/lib/engine.ts   trend weight, expenditure, targets, goal safety checks (pure functions)
src/lib/coach.ts    loads data, runs the engine, stores plans
src/lib/food.ts     search, logging, Open Food Facts
src/data/foods.ts   built-in food library
src/pages, src/components
android/, ios/      Capacitor projects
```

How the numbers work: [docs/ENGINE.md](docs/ENGINE.md). Building and releasing: [docs/RELEASE.md](docs/RELEASE.md).

Packaged food data comes from [Open Food Facts](https://openfoodfacts.org) (ODbL). MACROFORM is independent and not affiliated with any other nutrition app.
