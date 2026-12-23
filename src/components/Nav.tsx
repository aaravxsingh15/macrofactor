import { NavLink, useLocation, useNavigate } from 'react-router';
import { BookOpen, Gauge, Plus, Target, TrendingUp } from 'lucide-react';
const cls = ({ isActive }: { isActive: boolean }) => `flex h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition ${isActive ? 'text-text' : 'text-muted'}`;
export function Nav() {
  const nav = useNavigate(), loc = useLocation();
  const date = loc.pathname === '/log' ? new URLSearchParams(loc.search).get('date') : null;
  return (
    <nav aria-label="Primary" className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center px-1">
        <NavLink to="/" end className={cls}><Gauge size={22} />Today</NavLink>
        <NavLink to="/log" className={cls}><BookOpen size={22} />Food log</NavLink>
        <div className="flex flex-1 justify-center"><button type="button" aria-label="Add food" onClick={() => nav(`/add${date ? `?date=${date}` : ''}`)} className="-mt-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-accent-ink ring-4 ring-bg transition active:scale-95"><Plus size={28} strokeWidth={2.5} /></button></div>
        <NavLink to="/trends" className={cls}><TrendingUp size={22} />Trends</NavLink>
        <NavLink to="/plan" className={cls}><Target size={22} />Plan</NavLink>
      </div>
    </nav>
  );
}
