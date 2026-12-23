import { useParams } from 'react-router';
import { Header, Page } from '../components/ui';
const DOCS: Record<string, { t: string; p: [string, string][] }> = {
  privacy: { t: 'Privacy', p: [
    ['What is stored', 'Your profile, food log, weigh-ins, foods and plan are stored only on your device. There is no account, no analytics and no advertising. The developer cannot see your data.'],
    ['What leaves your device', 'When you scan a barcode or choose to search packaged foods online, the barcode or search words are sent to Open Food Facts, which also receives your IP address as any website does. Nothing about your profile or log is sent. The web version is hosted by Vercel, which processes standard request logs.'],
    ['Camera', 'The camera is used only while the barcode scanner is open. Images are read on the device and are never saved or uploaded.'],
    ['Backups and deletion', 'Backups are files you create and control. “Erase everything” in Settings, or uninstalling the app, deletes your data. Your phone’s own backup service may include app data if you have it turned on.']] },
  terms: { t: 'Terms', p: [
    ['General guidance only', 'MACROFORM gives estimates for healthy adults aged 18 and over. It is not medical or dietary advice and does not diagnose or treat anything. Talk to a doctor or dietitian before changing your diet if you are pregnant or breastfeeding, have a medical condition, take medication affected by diet, or have a history of disordered eating.'],
    ['Accuracy', 'Food values are typical figures and vary by brand and recipe. Packaged food data is entered by a community. Expenditure and goal dates are estimates and can be wrong. Check labels, especially for allergies: the app does not track allergens.'],
    ['Your data', 'You are responsible for keeping backups. The app is provided as is, without warranty, to the extent the law allows.'],
    ['Independence', 'MACROFORM is an independent app. It is not affiliated with or endorsed by any other nutrition app.']] },
};
export default function Legal() {
  const { doc } = useParams(), d = DOCS[doc ?? ''] ?? DOCS.privacy;
  return <><Header back title={d.t} /><Page className="space-y-5">{d.p.map(([h, b]) => <section key={h}><h2 className="font-bold">{h}</h2><p className="mt-1 leading-relaxed text-muted">{b}</p></section>)}</Page></>;
}
