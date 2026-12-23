import { useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DEFAULT_SETTINGS, getSettings } from './db/db';
import type { Settings } from './db/types';

export function useSettings(): Settings {
  return useLiveQuery(getSettings, [], DEFAULT_SETTINGS);
}

// Back-button stack for modals (Android hardware back & browser back)
const stack: (() => void)[] = [];
export function useBackHandler(active: boolean, onBack: () => void) {
  useEffect(() => {
    if (!active) return;
    stack.push(onBack);
    return () => { const i = stack.lastIndexOf(onBack); if (i >= 0) stack.splice(i, 1); };
  }, [active, onBack]);
}
export function popBackHandler(): boolean {
  const fn = stack.pop();
  if (fn) { fn(); return true; }
  return false;
}
