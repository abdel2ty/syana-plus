'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { LuUser, LuWrench } from 'react-icons/lu';
import { playVoices, type Line } from '@/lib/voice';

/** Plays voice lines with live captions. `el` goes on the caption box so its level meter can follow the sound. */
export function useVoice(lines: Line[], onLevel?: (l: number) => void) {
  const [cap, setCap] = useState<{ who: number; text: string } | null>(null), [chars, setChars] = useState(0);
  const stopRef = useRef<() => void>(() => {}), el = useRef<HTMLDivElement>(null), len = useRef(0), lvl = useRef(onLevel); lvl.current = onLevel;
  const stop = useCallback(() => { stopRef.current(); setCap(null); }, []);
  const play = useCallback(() => {
    stopRef.current();
    stopRef.current = playVoices({
      onCaption: c => { len.current = c ? c.text.length : 0; setCap(c); setChars(0); },
      onProgress: r => setChars(Math.floor(Math.min(1, r * 1.04) * len.current)),
      onLevel: l => { el.current?.style.setProperty('--lvl', l.toFixed(2)); lvl.current?.(l); },
      onEnd: () => { setTimeout(() => setCap(null), 2400); },
    }, lines);
  }, [lines]);
  useEffect(() => () => stopRef.current(), []);
  return { cap, chars, el, play, stop };
}

export function Caption({ v, className = '' }: { v: ReturnType<typeof useVoice>; className?: string }) {
  const c = v.cap; if (!c) return null;
  return <div ref={v.el} className={'pl-voice ' + className} data-who={c.who} role="status">
    <span className="pl-av">{c.who === 0 ? <LuUser aria-hidden="true" /> : <LuWrench aria-hidden="true" />}</span>
    <p>{c.text.slice(0, v.chars)}<i>{c.text.slice(v.chars)}</i></p>
    <span className="pl-eq" aria-hidden="true">{[0.6, 1, 0.8, 1, 0.5].map((f, k) => <i key={k} style={{ ['--f' as any]: f }} />)}</span></div>;
}
