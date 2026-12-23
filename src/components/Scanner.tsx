import { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader, type IScannerControls } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';
import { Button, Field, Sheet, inputCls } from './ui';
import { haptic } from '../platform/native';

export default function Scanner({ onCode, onClose }: { onCode: (c: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null), cb = useRef(onCode); cb.current = onCode;
  const [err, setErr] = useState(''); const [code, setCode] = useState('');
  useEffect(() => {
    let controls: IScannerControls | undefined, dead = false, done = false;
    const hints = new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E]]]);
    if (!navigator.mediaDevices?.getUserMedia) { setErr('This browser can’t use the camera here. Type the number instead.'); return; }
    new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 120 }).decodeFromConstraints({ video: { facingMode: 'environment', width: { ideal: 1280 } } }, video.current!, (r) => {
      if (r && !done) { done = true; void haptic('success'); cb.current(r.getText()); }
    }).then((c) => { controls = c; if (dead) c.stop(); }).catch(() => { if (!dead) setErr('No camera access. Allow the camera in your phone’s settings, or type the number.'); });
    return () => { dead = true; controls?.stop(); };
  }, []);
  const ok = /^\d{8,14}$/.test(code.trim());
  return (
    <Sheet open onClose={onClose} title="Scan a barcode">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-black">{err ? <p role="alert" className="flex h-full items-center justify-center p-6 text-center text-sm text-white">{err}</p> : <><video ref={video} muted playsInline className="h-full w-full object-cover" /><div className="absolute inset-x-8 top-1/2 h-24 -translate-y-1/2 rounded-xl border-2 border-white/80" /></>}</div>
      <form className="mt-4 flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (ok) onCode(code.trim()); }}><div className="flex-1"><Field label="Or type the number"><input inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} className={inputCls} /></Field></div><Button type="submit" variant="primary" disabled={!ok}>Look up</Button></form>
    </Sheet>
  );
}
