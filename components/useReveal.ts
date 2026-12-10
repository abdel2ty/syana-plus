'use client';
import { useEffect } from 'react';
// Scroll reveal: elements marked data-rv fade up once, in reading order, the first time they enter the viewport.
export function useReveal(deps: any[]) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-rv]:not(.in)'));
    if (!els.length || document.querySelector('.intro:not(.leave)')) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver(entries => {
      entries.filter(e => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || b.boundingClientRect.left - a.boundingClientRect.left)
        .forEach((e, i) => { const t = e.target as HTMLElement; t.style.animationDelay = Math.min(i, 6) * 70 + 'ms'; t.classList.add('in'); io.unobserve(t); });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    els.forEach(e => io.observe(e));
    return () => io.disconnect();
  }, deps);
}
