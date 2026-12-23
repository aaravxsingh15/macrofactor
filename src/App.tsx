import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Nav } from './components/Nav';
import { UpdatePrompt } from './components/UpdatePrompt';
import { popBackHandler, useSettings } from './hooks';
import { getSettings } from './db/db';
import { isNative, setHaptics } from './platform/native';
import Today from './pages/Today';
import Log from './pages/Log';
import Add from './pages/Add';
const Trends = lazy(() => import('./pages/Trends'));
const Plan = lazy(() => import('./pages/Plan'));
const Settings = lazy(() => import('./pages/Settings'));
const Recipe = lazy(() => import('./pages/Recipe'));
const Onboarding = lazy(() => import('./pages/Onboarding'));
const Download = lazy(() => import('./pages/Download'));
const Legal = lazy(() => import('./pages/Legal'));

export default function App() {
  const s = useSettings(), loaded = useLiveQuery(getSettings, []), loc = useLocation(), nav = useNavigate();
  useEffect(() => { setHaptics(s.haptics); }, [s.haptics]);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const apply = () => {
      const light = s.theme === 'light' || (s.theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('light', light); document.documentElement.classList.toggle('dark', !light);
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', light ? '#F4F5F4' : '#080909');
    };
    apply(); mq.addEventListener('change', apply); return () => mq.removeEventListener('change', apply);
  }, [s.theme]);
  // Android back button: close the top sheet, else go back, else leave the app.
  useEffect(() => {
    if (!isNative()) return;
    let off: (() => void) | undefined, dead = false;
    void import('@capacitor/app').then(async ({ App: Cap }) => {
      const h = await Cap.addListener('backButton', () => { if (popBackHandler()) return; if (window.location.pathname !== '/') nav(-1); else void Cap.minimizeApp(); });
      if (dead) void h.remove(); else off = () => void h.remove();
    });
    return () => { dead = true; off?.(); };
  }, [nav]);
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  if (!loaded) return null;
  const open = /^\/(onboarding|download|legal)/.test(loc.pathname);
  if (!loaded.onboarded && !open) return <Navigate to="/onboarding" replace />;
  if (loaded.onboarded && loc.pathname === '/onboarding') return <Navigate to="/" replace />;
  return (
    <div className="min-h-full">
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<Today />} /><Route path="/log" element={<Log />} /><Route path="/add" element={<Add />} />
          <Route path="/trends" element={<Trends />} /><Route path="/plan" element={<Plan />} /><Route path="/settings" element={<Settings />} />
          <Route path="/recipe" element={<Recipe />} /><Route path="/onboarding" element={<Onboarding />} />
          <Route path="/download" element={<Download />} /><Route path="/legal/:doc" element={<Legal />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      {!open && !/^\/(add|recipe)/.test(loc.pathname) && <Nav />}
      <UpdatePrompt />
    </div>
  );
}
