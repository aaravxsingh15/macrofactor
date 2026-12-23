import Dexie, { type EntityTable } from 'dexie';
import type { DayFlag, Entry, Food, FoodMeta, Plan, Settings, Weight } from './types';

export class MacroformDB extends Dexie {
  settings!: EntityTable<Settings, 'id'>;
  foods!: EntityTable<Food, 'id'>;
  entries!: EntityTable<Entry, 'id'>;
  weights!: EntityTable<Weight, 'id'>;
  dayFlags!: EntityTable<DayFlag, 'id'>;
  plans!: EntityTable<Plan, 'id'>;
  foodMeta!: EntityTable<FoodMeta, 'id'>;
  constructor(name = 'macroform') {
    super(name);
    // Add new versions below; never edit an existing version.
    this.version(1).stores({
      settings: 'id', foods: 'id, name, barcode, source', entries: 'id, date, foodId',
      weights: 'id', dayFlags: 'id', plans: 'id, date', foodMeta: 'id, lastUsed',
    });
  }
}
export const db = new MacroformDB();

export const DEFAULT_SETTINGS: Settings = {
  id: 'settings', onboarded: false, weightUnit: 'kg', theme: 'dark', haptics: true,
  reminder: false, reminderTime: '20:00', mode: 'coached', checkInDay: 1, updatedAt: 0,
};
export async function getSettings(): Promise<Settings> {
  return { ...DEFAULT_SETTINGS, ...(await db.settings.get('settings')) };
}
export async function saveSettings(patch: Partial<Settings>) {
  await db.transaction('rw', db.settings, async () => {
    await db.settings.put({ ...(await getSettings()), ...patch, id: 'settings', updatedAt: Date.now() });
  });
}
