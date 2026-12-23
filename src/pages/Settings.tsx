import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { saveSettings } from '../db/db';
import { useSettings } from '../hooks';
import { createBackup, entriesCsv, eraseAll, restoreBackup } from '../lib/backup';
import { today } from '../lib/dates';
import { isNative, saveFile, setReminder } from '../platform/native';
import { Button, Card, Confirm, Field, Header, Page, Section, Segmented, Toggle, inputCls, toast } from '../components/ui';
export default function Settings() {
  const s = useSettings(), nav = useNavigate(), file = useRef<HTMLInputElement>(null), [erase, setErase] = useState(false), [pending, setPending] = useState<string | null>(null);
  const fail = (e: unknown) => toast(e instanceof Error ? e.message : 'Something went wrong');
  const remind = async (on: boolean, time = s.reminderTime) => { if (!(await setReminder(on, time)) && on) { toast('Allow notifications in your phone’s settings first'); return; } await saveSettings({ reminder: on, reminderTime: time }); };
  return (
    <>
      <Header back="/" title="Settings" />
      <Page>
        <Section title="Display"><Card className="space-y-4 p-4"><div><div className="mb-1 text-sm text-muted">Weight unit</div><Segmented value={s.weightUnit} onChange={(weightUnit) => void saveSettings({ weightUnit })} options={[{ value: 'kg', label: 'Kilograms' }, { value: 'lb', label: 'Pounds' }]} /></div><div><div className="mb-1 text-sm text-muted">Theme</div><Segmented value={s.theme} onChange={(theme) => void saveSettings({ theme })} options={[{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }, { value: 'system', label: 'System' }]} /></div><Toggle label="Vibration" checked={s.haptics} onChange={(haptics) => void saveSettings({ haptics })} /></Card></Section>
        {isNative() && <Section title="Reminder"><Card className="p-4"><Toggle label="Daily logging reminder" checked={s.reminder} onChange={(v) => void remind(v).catch(fail)} />{s.reminder && <Field label="Time"><input type="time" value={s.reminderTime} onChange={(e) => e.target.value && void remind(true, e.target.value).catch(fail)} className={inputCls} /></Field>}</Card></Section>}
        <Section title="Your data"><Card className="space-y-2 p-4"><p className="mb-3 text-sm text-muted">Your log lives only on this device. Clearing browser data or deleting the app erases it, so save a backup now and then.</p>
          <Button className="w-full" onClick={() => void createBackup().then((b) => saveFile(`macroform-${today()}.json`, b, 'application/json')).catch(fail)}>Save a backup</Button><Button className="w-full" onClick={() => file.current?.click()}>Restore a backup</Button><Button className="w-full" onClick={() => void entriesCsv().then((b) => saveFile(`macroform-food-${today()}.csv`, b, 'text/csv')).catch(fail)}>Export food log as CSV</Button><Button variant="danger" className="w-full" onClick={() => setErase(true)}>Erase everything</Button>
          <input ref={file} type="file" accept="application/json,.json" className="hidden" aria-label="Backup file" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void f.text().then(setPending); }} /></Card></Section>
        <Section title="About"><Card className="p-4 text-sm"><div>MACROFORM {__APP_VERSION__}</div><p className="mt-2 text-muted">Packaged food data comes from <a className="underline" href="https://openfoodfacts.org" target="_blank" rel="noreferrer">Open Food Facts</a>, available under the Open Database License.</p><div className="mt-3 flex gap-4 underline"><Link to="/legal/privacy">Privacy</Link><Link to="/legal/terms">Terms</Link>{!isNative() && <Link to="/download">Get the app</Link>}</div></Card></Section>
      </Page>
      <Confirm open={erase} title="Erase everything?" body="This deletes your food log, weights, foods and plan from this device. It can’t be undone unless you have a backup." confirmLabel="Erase" danger onClose={() => setErase(false)} onConfirm={() => void eraseAll().then(() => nav('/onboarding', { replace: true }))} />
      <Confirm open={!!pending} title="Replace current data?" body="Restoring replaces everything on this device with the backup." confirmLabel="Restore" onClose={() => setPending(null)} onConfirm={() => void restoreBackup(pending!).then((r) => toast(`Restored ${r.entries} log entries and ${r.weights} weigh-ins`)).catch(fail)} />
    </>
  );
}
