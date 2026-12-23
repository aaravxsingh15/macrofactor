import type { Macros } from '../db/types';
import { r0 } from '../lib/macros';
export const MACROS = [
  { key: 'protein', label: 'Protein', short: 'P', bg: 'bg-protein', color: 'var(--protein)', kcal: 4 },
  { key: 'carbs', label: 'Carbs', short: 'C', bg: 'bg-carbs', color: 'var(--carbs)', kcal: 4 },
  { key: 'fat', label: 'Fat', short: 'F', bg: 'bg-fat', color: 'var(--fat)', kcal: 9 },
] as const;

export function Meter({ value, target, bg, label }: { value: number; target: number; bg: string; label: string }) {
  const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
  return <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={Math.round(target)} aria-valuenow={Math.round(Math.min(value, target))} aria-valuetext={`${r0(value)} of ${r0(target)}`} className="relative h-2 overflow-hidden rounded-full"><div className={`absolute inset-0 opacity-20 ${bg}`} /><div className={`relative h-full rounded-full transition-[width] duration-300 ${bg}`} style={{ width: `${pct}%` }} /></div>;
}
export function MacroMeters({ eaten, target }: { eaten: Macros; target: Macros }) {
  return (
    <div className="grid grid-cols-3 gap-4">
      {MACROS.map((m) => { const left = target[m.key] - eaten[m.key]; return (
        <div key={m.key} className="min-w-0">
          <div className="text-sm text-muted">{m.label}</div>
          <div className="mb-1.5"><span className="text-lg font-bold">{r0(eaten[m.key])}</span><span className="text-sm text-muted"> / {r0(target[m.key])}g</span></div>
          <Meter value={eaten[m.key]} target={target[m.key]} bg={m.bg} label={m.label} />
          <div className="mt-1 text-xs text-muted">{Math.round(left) >= 0 ? `${r0(left)}g left` : `${r0(-left)}g over`}</div>
        </div>); })}
    </div>
  );
}
export function MacroLine({ m }: { m: Macros }) {
  return <span className="tnum inline-flex flex-wrap items-center gap-x-2.5">{MACROS.map((x) => <span key={x.key} className="inline-flex items-center gap-1"><i className={`h-2 w-2 rounded-full ${x.bg}`} /><span><span className="sr-only">{x.label} </span><span aria-hidden="true">{x.short} </span>{r0(m[x.key])}g</span></span>)}</span>;
}
