import { useEffect } from 'react';

export default function useScrollReveal(deps = [], rootRef = null) {
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const rootEl = rootRef?.current || document;
    const targets = Array.from(rootEl.querySelectorAll('.tc-reveal:not(.is-visible)'));
    if (targets.length === 0) return undefined;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof window.IntersectionObserver !== 'function') {
      targets.forEach((el) => el.classList.add('is-visible'));
      return undefined;
    }

    const observer = new window.IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
