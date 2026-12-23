import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from './ui';
import { isNative } from '../platform/native';
export function UpdatePrompt() {
  const { needRefresh: [need, setNeed], updateServiceWorker } = useRegisterSW({ immediate: true });
  if (!need || isNative()) return null;
  return (
    <div className="fixed inset-x-3 top-3 z-[60] mx-auto max-w-md rounded-2xl border border-line bg-elevated p-3" style={{ marginTop: 'var(--safe-area-inset-top, env(safe-area-inset-top))' }}>
      <div className="text-sm font-semibold">Update available</div><div className="mt-0.5 text-xs text-muted">Reload to get the latest version. Your data stays on this device.</div>
      <div className="mt-2 flex gap-2"><Button size="sm" onClick={() => setNeed(false)}>Later</Button><Button size="sm" variant="primary" onClick={() => void updateServiceWorker(true)}>Update now</Button></div>
    </div>
  );
}
