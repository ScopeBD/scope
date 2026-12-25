import { initBuilder } from './builder';
import { animate, createAnimatable, stagger } from 'animejs';
import { initNav } from './nav';
import { initContactForm } from './contact';

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Header leaves on the way down and returns on the way up. */
function initHeader(): () => void {
  const header = document.querySelector<HTMLElement>('[data-header]');
  if (!header || still()) return () => {};
  const ac = new AbortController();
  let last = scrollY, shown = true;
  const show = (on: boolean) => {
    if (on === shown) return;
    shown = on;
    animate(header, { y: on ? '0%' : '-130%', duration: on ? 600 : 420, ease: on ? 'outExpo' : 'inOutQuad' });
  };
  addEventListener('scroll', () => {
    const y = scrollY;
    if (Math.abs(y - last) < 6) return;
    show(y < last || y < 80);
    last = y;
  }, { passive: true, signal: ac.signal });
  header.addEventListener('focusin', () => show(true), { signal: ac.signal });
  return () => ac.abort();
}

/** Buttons lean a few pixels toward the cursor. */
function initLean(): () => void {
  if (still()) return () => {};
  const ac = new AbortController();
  const { signal } = ac;
  for (const el of document.querySelectorAll<HTMLElement>('[data-lean]')) {
    const move = createAnimatable(el, { x: 500, y: 500, ease: 'outElastic(1, .6)' });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      move.x(((e.clientX - r.left) / r.width - 0.5) * 12);
      move.y(((e.clientY - r.top) / r.height - 0.5) * 10);
    }, { signal });
    el.addEventListener('pointerleave', () => { move.x(0); move.y(0); }, { signal });
  }
  return () => ac.abort();
}

function initMenuMotion(): () => void {
  const open = document.querySelector('[data-menu-open]');
  if (!open || still()) return () => {};
  const ac = new AbortController();
  open.addEventListener('click', () => {
    animate('[data-menu-item]', { opacity: [0, 1], y: [28, 0], duration: 700, delay: stagger(60), ease: 'outExpo' });
  }, { signal: ac.signal });
  return () => ac.abort();
}

/** Appears after the first screen and its line grows as the page is read. */
function initTop(): () => void {
  const button = document.querySelector<HTMLButtonElement>('[data-top]');
  const fill = button?.querySelector<HTMLElement>('[data-top-fill]');
  if (!button || !fill) return () => {};
  const ac = new AbortController();
  const update = () => {
    const far = document.documentElement.scrollHeight - innerHeight;
    const on = scrollY > innerHeight * 0.6;
    button.toggleAttribute('data-on', on);
    button.tabIndex = on ? 0 : -1;
    fill.style.transform = `scaleX(${far > 0 ? Math.min(1, scrollY / far) : 0})`;
  };
  addEventListener('scroll', update, { passive: true, signal: ac.signal });
  addEventListener('resize', update, { signal: ac.signal });
  button.addEventListener('click', () => {
    scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' });
    document.querySelector<HTMLElement>('.brand')?.focus({ preventScroll: true });
  }, { signal: ac.signal });
  update();
  return () => ac.abort();
}

/** The service icons settle into place as their card comes into view. */
function initCards(): () => void {
  const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.setAttribute('data-seen', '');
    seen.unobserve(e.target);
  }), { threshold: 0.5 });
  document.querySelectorAll('[data-card]').forEach((card) => seen.observe(card));
  return () => seen.disconnect();
}

let cleanups: Array<() => void> = [];
let started = false;
const clean = () => { cleanups.forEach((fn) => fn()); cleanups = []; };

export function initApp(): void {
  if (started) return;
  started = true;
  document.addEventListener('astro:page-load', () => {
    clean();
    cleanups = [initNav(), initHeader(), initLean(), initMenuMotion(), initTop(), initBuilder(), initCards(), initContactForm()];
  });
  document.addEventListener('astro:before-swap', clean);
}
