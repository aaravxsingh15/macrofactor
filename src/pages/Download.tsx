import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import QRCode from 'qrcode';
import { Download as Dl, Share } from 'lucide-react';
import { Logo } from '../components/Logo';
const URL_ = ((import.meta.env.VITE_PUBLIC_APP_URL as string | undefined) || window.location.origin).replace(/\/$/, ''), APK = '/downloads/macroform.apk';
const FEATURES = [['Learns what you burn', 'Most trackers guess your calories once. This one compares what you eat with your weight trend and keeps correcting itself.'], ['Weekly check-ins', 'Get updated calorie and macro targets each week, and decide whether to use them.'], ['Fast logging', 'Search everyday and Indian foods offline, scan barcodes, build recipes, or copy a whole day.'], ['Private', 'No account, no ads, no tracking. Your log stays on your phone.']];
export default function Download() {
  const [qr, setQr] = useState(''), [size, setSize] = useState<string | null>(null), target = `${URL_}/download`;
  useEffect(() => { void QRCode.toDataURL(target, { margin: 1, width: 400, color: { dark: '#080909', light: '#FFFFFF' } }).then(setQr); }, [target]);
  // Show the APK only when it is really on the server.
  useEffect(() => { void fetch(APK, { method: 'HEAD', cache: 'no-store' }).then((r) => { if (r.ok && !(r.headers.get('content-type') ?? 'text/html').includes('html')) { const n = Number(r.headers.get('content-length')); setSize(n ? `${(n / 1048576).toFixed(1)} MB` : ''); } }).catch(() => undefined); }, []);
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes('Mac') && 'ontouchend' in document);
  const iphone = <section className="rounded-3xl border border-line bg-surface p-6"><h2 className="text-xl font-bold">iPhone and iPad</h2><ol className="mt-4 list-decimal space-y-2 pl-5"><li>Open <b>{URL_.replace(/^https?:\/\//, '')}</b> in Safari.</li><li>Tap <Share size={16} className="inline" aria-hidden="true" /> <b>Share</b>.</li><li>Tap <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol><p className="mt-4 text-sm text-muted">It opens full screen and works offline. Apple doesn’t allow apps to be installed from a download link.</p></section>;
  const android = <section className="rounded-3xl border border-line bg-surface p-6"><h2 className="text-xl font-bold">Android</h2>{size !== null ? <><a href={APK} download className="mt-4 flex h-14 items-center justify-center gap-2 rounded-xl bg-accent px-5 font-semibold text-accent-ink"><Dl size={20} />Download APK{size && ` (${size})`}</a><ol className="mt-4 list-decimal space-y-2 pl-5"><li>Open the file once it downloads.</li><li>If asked, allow your browser to install apps.</li><li>Tap <b>Install</b>.</li></ol><p className="mt-4 text-sm text-muted">Needs Android 8 or later. Play Protect may warn you because the app isn’t from the Play Store.</p></> : <ol className="mt-4 list-decimal space-y-2 pl-5"><li>Open <b>{URL_.replace(/^https?:\/\//, '')}</b> in Chrome.</li><li>Open the menu and tap <b>Add to Home screen</b>.</li><li>Tap <b>Install</b>.</li></ol>}</section>;
  return (
    <main className="safe-top mx-auto max-w-5xl px-5 pb-16">
      <div className="flex items-center justify-between py-6"><div className="flex items-center gap-2 text-lg font-bold"><Logo size={30} />MACROFORM</div><Link to="/" className="rounded-xl border border-line px-4 py-2 text-sm font-semibold">Open web app</Link></div>
      <section className="grid items-center gap-10 py-10 md:grid-cols-[1.3fr_1fr]">
        <div><h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">The macro tracker that learns what you burn.</h1><p className="mt-5 max-w-lg text-lg text-muted">Log your food and weight. Your targets adjust to your body, not to an average. Free, on Android and iPhone.</p>
          {qr && <div className="mt-8 hidden items-center gap-4 md:flex"><img src={qr} width={132} height={132} alt={`QR code for ${target}`} className="rounded-xl" /><p className="max-w-40 text-muted">Scan with your phone’s camera to install.</p></div>}</div>
        <img src="/screenshots/today.png" width={390} height={844} alt="The Today screen, showing calories left, macros and weekly nutrition" className="mx-auto h-auto w-64 rounded-[2rem] border border-line md:w-72" />
      </section>
      <div className="grid items-start gap-4 md:grid-cols-2">{ios ? <>{iphone}{android}</> : <>{android}{iphone}</>}</div>
      <section className="mt-16 grid gap-x-10 gap-y-8 sm:grid-cols-2">{FEATURES.map(([t, d]) => <div key={t}><h2 className="text-lg font-bold">{t}</h2><p className="mt-1 text-muted">{d}</p></div>)}</section>
      <div className="scroll-x mt-16 flex gap-4">{['trends', 'log', 'plan'].map((s) => <img key={s} src={`/screenshots/${s}.png`} width={390} height={844} alt={`The ${s} screen`} loading="lazy" className="h-auto w-60 shrink-0 rounded-3xl border border-line" />)}</div>
      <footer className="mt-16 flex flex-wrap gap-5 border-t border-line pt-6 text-sm text-muted"><Link to="/legal/privacy">Privacy</Link><Link to="/legal/terms">Terms</Link><span>MACROFORM is an independent app, not affiliated with any other nutrition app.</span></footer>
    </main>
  );
}
