import { Capacitor } from '@capacitor/core';
export const isNative = () => Capacitor.isNativePlatform();

let hapticsOn = true;
export const setHaptics = (v: boolean) => { hapticsOn = v; };
export async function haptic(kind: 'light' | 'success' = 'light') {
  if (!hapticsOn) return;
  try {
    if (isNative()) {
      const { Haptics, ImpactStyle, NotificationType } = await import('@capacitor/haptics');
      if (kind === 'success') await Haptics.notification({ type: NotificationType.Success }); else await Haptics.impact({ style: ImpactStyle.Light });
    } else navigator.vibrate?.(kind === 'success' ? [30, 40, 30] : 15);
  } catch { /* haptics unavailable */ }
}
const REMINDER_ID = 5101;
/** Returns false when the user has not allowed notifications. */
export async function setReminder(on: boolean, time: string): Promise<boolean> {
  if (!isNative()) return false;
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] });
  if (!on) return true;
  if ((await LocalNotifications.requestPermissions()).display !== 'granted') return false;
  const [hour, minute] = time.split(':').map(Number);
  await LocalNotifications.schedule({ notifications: [{ id: REMINDER_ID, title: 'Finish today’s food log', body: 'Complete days keep your expenditure estimate accurate.', schedule: { on: { hour, minute }, repeats: true } }] });
  return true;
}
export async function saveFile(name: string, text: string, type: string) {
  if (isNative()) {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
    const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    try { await Share.share({ title: name, files: [uri] }); } catch (e) { if (!/cancel/i.test(String(e))) throw e; }
    return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
