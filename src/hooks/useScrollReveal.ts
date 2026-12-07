import { useEffect } from 'react';

const revealTargets = [
  '.section-heading', '.process-grid', '.about-grid', '.stack-grid',
  '.accordion', '.contact-copy', '.contact-form', '.final-cta',
].join(',');

export function useScrollReveal(enabled: boolean) {
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!enabled || preference.matches || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.classList.add('is-revealed');
        observer.unobserve(target);
      }
    }, { rootMargin: '0px 0px -24px 0px' });

    const pending = [...document.querySelectorAll(revealTargets)].filter(
      element => element.getBoundingClientRect().top > window.innerHeight,
    );
    for (const element of pending) {
      element.classList.add('scroll-reveal');
      observer.observe(element);
    }

    return () => {
      observer.disconnect();
      for (const element of pending) element.classList.remove('scroll-reveal', 'is-revealed');
    };
  }, [enabled]);
}
