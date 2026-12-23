import { type KeyboardEvent, type PointerEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import type { Macros } from '../db/types';
import { dayNum, fmtDay, fromNum, localDate } from '../lib/dates';
import { MACROS } from './macros';
import { r0 } from '../lib/macros';

function useWidth() {
  const ref = useRef<HTMLDivElement>(null); const [w, setW] = useState(0);
  useEffect(() => { const el = ref.current; if (!el) return; const o = new ResizeObserver(([e]) => setW(e.contentRect.width)); o.observe(el); return () => o.disconnect(); }, []);
  return [ref, w] as const;
}
function ticks(lo: number, hi: number, n = 4) {
  const raw = (hi - lo) / n || 1, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((x) => x * mag).find((x) => x >= raw)!;
  const a = Math.floor(lo / step) * step, out: number[] = []; for (let v = a; v < hi + step * 0.999; v += step) out.push(+v.toFixed(6)); return out;
}
function Tip({ x, w, children }: { x: number; w: number; children: ReactNode }) {
  return <div className="pointer-events-none absolute top-0 z-10 w-max rounded-xl border border-line bg-elevated px-3 py-2 text-xs" style={x > w / 2 ? { right: w - x + 10 } : { left: x + 10 }}>{children}</div>;
}
const step = (e: KeyboardEvent, i: number | null, n: number, set: (i: number | null) => void) => {
  if (e.key === 'ArrowRight') { set(Math.min(n - 1, (i ?? -1) + 1)); e.preventDefault(); } else if (e.key === 'ArrowLeft') { set(Math.max(0, (i ?? n) - 1)); e.preventDefault(); } else if (e.key === 'Escape') set(null);
};

export interface LinePt { date: string; v: number; dot?: number }
/** One line, with optional raw readings as dots and an optional ± band. */
export function LineChart({ data, fmt, label, dotLabel, band, height = 210, refLine }: { data: LinePt[]; fmt: (n: number) => string; label: string; dotLabel?: string; band?: number[]; height?: number; refLine?: { v: number; label: string } }) {
  const [ref, w] = useWidth(); const [i, setI] = useState<number | null>(null);
  const L = 44, R = 12, T = 12, B = 24;
  const all = data.flatMap((d, k) => [d.v + (band?.[k] ?? 0), d.v - (band?.[k] ?? 0), ...(d.dot !== undefined ? [d.dot] : [])]);
  if (refLine) all.push(refLine.v);
  const ys = ticks(Math.min(...all), Math.max(...all)), y0 = ys[0], y1 = ys[ys.length - 1];
  const d0 = dayNum(data[0].date), d1 = Math.max(d0 + 1, dayNum(data[data.length - 1].date));
  const X = (d: string) => L + ((dayNum(d) - d0) / (d1 - d0)) * (w - L - R), Y = (v: number) => T + ((y1 - v) / (y1 - y0 || 1)) * (height - T - B);
  const path = data.map((d, k) => `${k ? 'L' : 'M'}${X(d.date).toFixed(1)},${Y(d.v).toFixed(1)}`).join('');
  const area = band && `${data.map((d, k) => `${k ? 'L' : 'M'}${X(d.date).toFixed(1)},${Y(d.v + band[k]).toFixed(1)}`).join('')}${[...data].reverse().map((d, k) => `L${X(d.date).toFixed(1)},${Y(d.v - band[data.length - 1 - k]).toFixed(1)}`).join('')}Z`;
  const nx = Math.max(1, Math.min(4, Math.floor((w - L - R) / 80), d1 - d0)), xs = Array.from({ length: nx + 1 }, (_, k) => fromNum(Math.round(d0 + ((d1 - d0) * k) / nx)));
  const pick = (e: PointerEvent) => { const x = e.clientX - e.currentTarget.getBoundingClientRect().left; let b = 0; data.forEach((d, k) => { if (Math.abs(X(d.date) - x) < Math.abs(X(data[b].date) - x)) b = k; }); setI(b); };
  const cur = i !== null ? data[i] : null, end = data[data.length - 1];
  return (
    <div ref={ref} className="relative" style={{ height }}>
      {w > 0 && <svg width={w} height={height} role="img" tabIndex={0} aria-label={`${label}, ${fmtDay(data[0].date)} to ${fmtDay(end.date)}. Latest ${fmt(end.v)}.`} className="block touch-pan-y" onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setI(null)} onKeyDown={(e) => step(e, i, data.length, setI)} onBlur={() => setI(null)}>
        {ys.map((v) => <g key={v}><line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} stroke="var(--line)" /><text x={L - 8} y={Y(v) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{v.toLocaleString()}</text></g>)}
        {xs.map((d, k) => <text key={d} x={X(d)} y={height - 6} textAnchor={k === 0 ? 'start' : k === nx ? 'end' : 'middle'} fontSize="11" fill="var(--muted)">{fmtDay(d)}</text>)}
        {area && <path d={area} fill="var(--accent)" opacity="0.12" />}
        {refLine && <line x1={L} x2={w - R} y1={Y(refLine.v)} y2={Y(refLine.v)} stroke="var(--muted)" strokeWidth="1.5" strokeDasharray="6 4" />}
        {refLine && <text x={w - R} y={Y(refLine.v) - 6} textAnchor="end" fontSize="11" fill="var(--muted)">{refLine.label}</text>}
        {data.length < 130 && data.map((d) => d.dot !== undefined && <circle key={d.date} cx={X(d.date)} cy={Y(d.dot)} r="2.5" fill="var(--muted)" opacity="0.6" />)}
        <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={X((cur ?? end).date)} cy={Y((cur ?? end).v)} r="5" fill="var(--accent)" stroke="var(--surface)" strokeWidth="2" />
        {cur && <line x1={X(cur.date)} x2={X(cur.date)} y1={T} y2={height - B} stroke="var(--muted)" strokeWidth="1" />}
      </svg>}
      {cur && <Tip x={X(cur.date)} w={w}><div className="text-muted">{fmtDay(cur.date, { weekday: 'short', month: 'short', day: 'numeric' })}</div><div className="font-bold">{label} {fmt(cur.v)}{band && i !== null ? ` ± ${r0(band[i])}` : ''}</div>{cur.dot !== undefined && <div className="text-muted">{dotLabel} {fmt(cur.dot)}</div>}</Tip>}
    </div>
  );
}

export interface ColPt { date: string; m?: Macros; target?: number }
/** Calories per day, stacked by the macro they came from, with the target as a dashed line. */
export function MacroColumns({ data, height = 170, selected, onSelect }: { data: ColPt[]; height?: number; selected?: string; onSelect?: (d: string) => void }) {
  const [ref, w] = useWidth(); const [i, setI] = useState<number | null>(null); const id = useId();
  const L = 40, R = 4, T = 16, B = 24, wk = data.length <= 7;
  const tgt = [...data].reverse().find((d) => d.target)?.target;
  const max = Math.max(500, tgt ?? 0, ...data.map((d) => d.m?.kcal ?? 0)), ys = ticks(0, max, 3), y1 = ys[ys.length - 1];
  const band = (w - L - R) / data.length, bw = Math.min(24, Math.max(2, band - 2)), H = height - T - B, Y = (v: number) => T + H - (v / y1) * H;
  const cur = i !== null ? data[i] : null;
  const pick = (e: PointerEvent) => { const x = e.clientX - e.currentTarget.getBoundingClientRect().left - L; setI(Math.max(0, Math.min(data.length - 1, Math.floor(x / band)))); };
  return (
    <div>
      <div ref={ref} className="relative" style={{ height }}>
        {w > 0 && <svg width={w} height={height} role="img" tabIndex={0} aria-label={`Calories per day by macro${tgt ? `, target ${r0(tgt)}` : ''}`} className="block touch-pan-y" onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setI(null)} onBlur={() => setI(null)}
          onClick={() => cur && onSelect?.(cur.date)} onKeyDown={(e) => { step(e, i, data.length, setI); if (e.key === 'Enter' && cur) onSelect?.(cur.date); }}>
          {ys.map((v) => <g key={v}><line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} stroke="var(--line)" /><text x={L - 6} y={Y(v) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{v.toLocaleString()}</text></g>)}
          {data.map((d, k) => {
            const x = L + band * k + (band - bw) / 2; let y = Y(0); const parts = d.m ? MACROS.map((q) => ({ c: q.color, k: d.m![q.key] * q.kcal })) : [];
            const tot = parts.reduce((a, q) => a + q.k, 0), f = tot > 0 ? d.m!.kcal / tot : 0; // scale so the column height is the logged calories
            const top = d.m ? Y(d.m.kcal) : 0;
            return <g key={d.date} opacity={cur && cur !== d ? 0.55 : 1}>
              {d.m && d.m.kcal > 0 && <><clipPath id={`${id}${k}`}><path d={`M${x},${Y(0)}V${top + 4}q0,-4 4,-4h${Math.max(0, bw - 8)}q4,0 4,4V${Y(0)}Z`} /></clipPath>
                <g clipPath={bw >= 8 ? `url(#${id}${k})` : undefined}>{f > 0 ? parts.map((q, n) => { const h = (q.k * f / y1) * H; y -= h; return <rect key={n} x={x} y={y + (n < 2 && bw >= 8 ? 2 : 0)} width={bw} height={Math.max(0, h - (n < 2 && bw >= 8 ? 2 : 0))} fill={q.c} />; }) : <rect x={x} y={top} width={bw} height={Y(0) - top} fill="var(--muted)" />}</g></>}
              {wk && <text x={x + bw / 2} y={height - 6} textAnchor="middle" fontSize="12" fontWeight={selected === d.date ? 700 : 400} fill={selected === d.date ? 'var(--text)' : 'var(--muted)'}>{localDate(d.date).toLocaleDateString(undefined, { weekday: 'narrow' })}</text>}
            </g>;
          })}
          {!wk && [0, data.length - 1].map((k) => <text key={k} x={k ? w - R : L} y={height - 6} textAnchor={k ? 'end' : 'start'} fontSize="11" fill="var(--muted)">{fmtDay(data[k].date)}</text>)}
          {tgt && <><line x1={L} x2={w - R} y1={Y(tgt)} y2={Y(tgt)} stroke="var(--muted)" strokeWidth="1.5" strokeDasharray="6 4" /><text x={w - R} y={wk ? Y(tgt) - 5 : 10} textAnchor="end" fontSize="11" fill="var(--muted)">Target {r0(tgt)}</text></>}
        </svg>}
        {cur && <Tip x={L + band * i! + band / 2} w={w}><div className="text-muted">{fmtDay(cur.date, { weekday: 'short', month: 'short', day: 'numeric' })}</div>{cur.m ? <><div className="font-bold">{r0(cur.m.kcal)} kcal</div>{MACROS.map((q) => <div key={q.key} className="flex items-center gap-1.5"><i className={`h-2 w-2 rounded-full ${q.bg}`} />{q.label} {r0(cur.m![q.key])}g</div>)}</> : <div>Nothing logged</div>}</Tip>}
      </div>
      <div className="mt-2 flex gap-4 text-xs text-muted">{MACROS.map((q) => <span key={q.key} className="flex items-center gap-1.5"><i className={`h-2 w-2 rounded-full ${q.bg}`} />{q.label}</span>)}</div>
    </div>
  );
}
export function Spark({ values, height = 44 }: { values: number[]; height?: number }) {
  const [ref, w] = useWidth();
  if (values.length < 2) return <div ref={ref} style={{ height }} />;
  const lo = Math.min(...values), hi = Math.max(...values), pt = (v: number, i: number) => [5 + (i / (values.length - 1)) * (w - 10), 5 + ((hi - v) / (hi - lo || 1)) * (height - 10)];
  const [ex, ey] = pt(values[values.length - 1], values.length - 1);
  return <div ref={ref} style={{ height }} aria-hidden="true">{w > 0 && <svg width={w} height={height}><path d={values.map((v, i) => `${i ? 'L' : 'M'}${pt(v, i).map((n) => n.toFixed(1))}`).join('')} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /><circle cx={ex} cy={ey} r="4" fill="var(--accent)" /></svg>}</div>;
}
