import { animate, createTimeline, onScroll, splitText, stagger, type Timeline } from 'animejs';
import type { Stage, StageState } from './scene/stage';

const all = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(sel));

/** Heading words rise out of a mask, then the supporting lines follow. */
function reveal(root: HTMLElement, undo: Array<() => void>): Timeline {
  const tl = createTimeline({ autoplay: false, defaults: { ease: 'outExpo' } });
  const heading = root.querySelector<HTMLElement>('[data-rise]');
  if (heading) {
    const split = splitText(heading, { words: { wrap: 'clip' } });
    undo.push(() => split.revert());
    // Room inside the mask for descenders
    for (const w of split.words) {
      const mask = w.parentElement as HTMLElement;
      mask.style.paddingBlock = '0.18em';
      mask.style.marginBlock = '-0.18em';
    }
    tl.add(split.words, { y: ['135%', '0%'], duration: 1100, delay: stagger(70) }, 0);
  }
  tl.add(all('[data-follow]', root), { opacity: [0, 1], y: [22, 0], duration: 900, delay: stagger(110) }, 260);
  return tl;
}

/** Per-target start value. Anime accepts functions here; its types only list the easing overload. */
const at = (fn: (i: number) => number) => ((_: unknown, i: number) => fn(i)) as unknown as number;

const banded = () => matchMedia('(max-aspect-ratio: 95/100)').matches;
/** Phones and modest machines get the light version of the scene. */
const modest = () => {
  const n = navigator as Navigator & { deviceMemory?: number };
  return matchMedia('(pointer: coarse)').matches || banded() || (n.deviceMemory ?? 8) <= 4 || n.hardwareConcurrency <= 4;
};

/** The scene survives page changes, so its blocks can rebuild themselves into the next page. */
let turned = false;
let kept: { stage: Stage; canvas: HTMLCanvasElement } | null = null;
const drop = () => { kept?.stage.destroy(); kept = null; };

function mount(): () => void {
  const holder = document.querySelector<HTMLElement>('[data-stage]');
  const canvas = holder?.querySelector('canvas');
  const page = document.querySelector<HTMLElement>('#main');
  const script = document.querySelector<HTMLElement>('[data-story]');
  if (kept && kept.canvas !== canvas) drop();
  if (!canvas || !page || !script) return () => {};

  const mode = script.dataset.mode;
  const story = script.dataset.story!.split(',');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lite = modest();
  const ac = new AbortController();
  const { signal } = ac;
  const undo: Array<() => void> = [];
  const keep = (thing: { revert(): unknown }) => { undo.push(() => thing.revert()); };

  const opening = page.querySelector<HTMLElement>('[data-opening]');
  const chapters = all('[data-chapter]', page);
  const stops = all('[data-stop]', page);
  const rail = page.querySelector<HTMLElement>('[data-rail]');
  const closing = page.querySelector<HTMLElement>('[data-closing]');
  const scenes = closing ? [...chapters, closing] : chapters;
  const state: StageState = { at: 0, arrival: still || mode === 'form' ? 1 : 0 };
  let stage: Stage | null = null;

  const hint = holder!.querySelector<HTMLElement>('[data-hint]');
  let nudged = false;

  /* ---- The story: each part of the page owns one rearrangement of the blocks ---- */
  const parts = scenes.map((el, i) => {
    const part = { p: 0 };
    if (still) {
      keep(onScroll({
        target: el, enter: 'center top', leave: 'start end',
        onEnterForward: () => jump(i + 1), onLeaveBackward: () => jump(i),
      }));
    } else {
      keep(animate(part, {
        p: [0, 1], ease: 'linear', onUpdate: () => { state.at = parts.reduce((n, x) => n + x.p, 0); mark(); },
        autoplay: onScroll({ target: el, enter: 'end start', leave: '30% start', sync: 0.3 }),
      }));
    }
    return part;
  });
  function jump(to: number) {
    animate(canvas!, { opacity: [1, 0], duration: 140, ease: 'linear', onComplete: () => {
      state.at = to; stage?.render();
      animate(canvas!, { opacity: [0, 1], duration: 220, ease: 'linear' });
    } });
  }
  const glide = (to: number, duration: number, delay = 0) => {
    if (still) { state.at = to; stage?.render(); return; }
    animate(state, { at: to, duration, delay, ease: 'inOutQuad' });
  };
  if (mode === 'load') glide(1, 2200, 1500);
  if (mode === 'form') document.addEventListener('scope:letter', (e) => glide((e as CustomEvent<number>).detail, 1300), { signal });

  /* ---- Words ---- */
  if (!still) {
    if (opening) {
      const first = reveal(opening, undo);
      keep(first);
      first.play();
    }
    for (const el of scenes) {
      const tl = reveal(el, undo);
      keep(tl);
      tl.seek(0);
      keep(onScroll({
        target: el, enter: '62% start', leave: 'start end',
        onEnter: () => { tl.speed = 1; tl.play(); }, // either direction, so a jump never leaves text hidden
        onLeaveBackward: () => { tl.speed = 2.4; tl.reverse(); },
      }));
    }
  }

  /* ---- Rail ---- */
  let marked = -1;
  function mark() {
    const mid = innerHeight * 0.55;
    const n = chapters.findIndex((c) => { const r = c.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
    stops.forEach((s, i) => (i === n ? s.setAttribute('aria-current', 'true') : s.removeAttribute('aria-current')));
    rail?.toggleAttribute('data-off', n < 0);
    if (rail && n >= 0 && n !== marked && rail.scrollWidth > rail.clientWidth) {
      rail.scrollTo({ left: stops[n].offsetLeft - (rail.clientWidth - stops[n].offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' });
    }
    marked = n;
    hint?.toggleAttribute('data-on', n === 0 && !turned && stage !== null && state.at > 0.97 && !still);
    if (n === 0 && state.at > 0.97 && !nudged && stage && banded()) { nudged = true; stage.nudge(); }
  }
  addEventListener('scroll', mark, { passive: true, signal });
  mark();
  // Links into a chapter land where its shape is finished, not where it starts to form.
  page.addEventListener('click', (e) => {
    const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    const target = link && document.querySelector<HTMLElement>(link.hash);
    if (!link || !target) return;
    e.preventDefault();
    e.stopPropagation();
    scrollTo({ top: target.getBoundingClientRect().top + scrollY + innerHeight * 0.08, behavior: still ? 'auto' : 'smooth' });
    target.querySelector<HTMLElement>('a')?.focus({ preventScroll: true });
  }, { signal, capture: true });

  /* ---- Client logos hurry along with the scroll, then settle ---- */
  const worked = page.querySelector<HTMLElement>('[data-worked]');
  if (worked && !still) {
    const loops = all('[data-row]', worked).flatMap((r) => r.getAnimations());
    const speed = { rate: 1 };
    const apply = () => loops.forEach((a) => { a.playbackRate = speed.rate; });
    let last = scrollY;
    addEventListener('scroll', () => {
      const push = Math.min(7, Math.abs(scrollY - last) / 9);
      last = scrollY;
      if (push < speed.rate - 0.5) return;
      speed.rate = 1 + push;
      apply();
      animate(speed, { rate: 1, duration: 1400, ease: 'outQuad', onUpdate: apply });
    }, { passive: true, signal });
    const tiles = all('.tile', worked).slice(0, 40);
    keep(animate(tiles, {
      opacity: [0, 1], duration: 700, delay: stagger(45, { from: 'center' }), ease: 'outQuad',
      autoplay: onScroll({ target: worked, enter: '80% start' }),
    }));
  }

  /* ---- How a project runs ---- */
  const process = page.querySelector<HTMLElement>('[data-process]');
  if (process && !still) {
    keep(animate(process.querySelector('[data-line]')!, {
      scaleX: [0, 1], ease: 'linear',
      autoplay: onScroll({ target: process.querySelector('.track')!, enter: '85% start', leave: '45% end', sync: 0.4 }),
    }));
    all('[data-step]', process).forEach((step, s) => {
      const tl = createTimeline({ autoplay: false, defaults: { ease: 'outExpo' } });
      tl.add(all<SVGRectElement>('[data-square]', step), {
        x: { from: at((i) => ((i * 53) % 7 - 3) * 34), to: 0 },
        y: { from: at((i) => -90 - ((i * 31) % 5) * 26), to: 0 },
        rotate: { from: at((i) => ((i % 3) - 1) * 120), to: 0 },
        opacity: { from: 0, to: 1, duration: 300, ease: 'linear' },
        duration: 1300, delay: stagger(55, { from: 'random' }),
      }, 0);
      tl.add(all('h3, p', step), { opacity: [0, 1], y: [18, 0], duration: 800, delay: stagger(90) }, 350);
      tl.seek(0);
      keep(tl);
      const lag = innerWidth >= 760 ? s * 150 : 0;
      let timer = 0;
      undo.push(() => clearTimeout(timer));
      keep(onScroll({
        target: step, enter: '78% start', leave: 'start end',
        onEnter: () => { clearTimeout(timer); timer = window.setTimeout(() => { tl.speed = 1; tl.play(); }, lag); },
        onLeaveBackward: () => { clearTimeout(timer); tl.speed = 2; tl.reverse(); },
      }));
    });
  }

  /* ---- The scene loads after the words are on screen ---- */
  let gone = false;
  if (canvas.clientWidth > 0) requestAnimationFrame(() => setTimeout(async () => {
    try {
      if (gone) return;
      if (kept) {
        stage = kept.stage;
        state.arrival = 1;
        const carry = stage.retell(story, state);
        if (!still) keep(animate(carry, { k: [0, 1], duration: 1900, ease: 'linear' }));
      } else {
        const { createStage } = await import('./scene/stage');
        if (gone) return;
        stage = createStage(canvas, state, { story, still, lite, banded: () => (mode === 'form' ? innerWidth < 1000 : banded()) });
        if (mode !== 'form') kept = { stage, canvas };
        else undo.push(() => stage?.destroy());
      }
    } catch {
      canvas.remove(); // No WebGL: the page reads fine on plain graphite.
      return;
    }
    // The opening's choice of business. One rebuild at a time; the latest choice wins.
    let busy = false, next: string | null = null, now = story[0];
    const build = (name: string) => {
      if (name === now) return;
      if (busy) { next = name; return; }
      now = name;
      const carry = stage!.swap(name);
      if (still) { stage!.render(); return; }
      busy = true;
      keep(animate(carry, { k: [0, 1], duration: 1700, ease: 'linear', onComplete: () => {
        busy = false;
        if (next) { const n = next; next = null; build(n); }
      } }));
    };
    document.addEventListener('scope:build', (e) => build((e as CustomEvent<string>).detail), { signal });
    const seen = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const x of entries) x.isIntersecting ? seen.add(x.target) : seen.delete(x.target);
      stage?.run(seen.size > 0 && !document.hidden);
    });
    all('[data-window]', page).forEach((el) => io.observe(el));
    undo.push(() => io.disconnect());
    document.addEventListener('visibilitychange', () => stage?.run(seen.size > 0 && !document.hidden), { signal });
    let box = `${canvas.clientWidth} ${canvas.clientHeight}`;
    addEventListener('resize', () => {
      // Phone browsers fire this whenever the address bar moves; only react to real changes.
      const now = `${canvas.clientWidth} ${canvas.clientHeight}`;
      if (now !== box) { box = now; stage?.resize(); }
    }, { signal });
    if (!lite) addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { const r = canvas.getBoundingClientRect(); stage?.point(e.clientX - r.left, e.clientY - r.top); } }, { passive: true, signal });
    document.documentElement.addEventListener('pointerleave', () => stage?.unpoint(), { signal });
    /* Fingers: drag to turn, tap to send a ripple. Vertical drags still scroll the page. */
    let from: number | null = null, id = -1;
    const pad = holder!;
    pad.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && !still) { from = e.clientX; id = e.pointerId; } }, { passive: true, signal });
    pad.addEventListener('pointermove', (e) => {
      if (from === null || e.pointerId !== id) return;
      stage?.turn(e.clientX - from);
      if (Math.abs(e.clientX - from) > 2) { turned = true; hint?.removeAttribute('data-on'); }
      from = e.clientX;
    }, { passive: true, signal });
    const letGo = () => { from = null; stage?.release(); };
    for (const type of ['pointerup', 'pointercancel']) addEventListener(type, letGo, { signal });
    pad.addEventListener('click', (e) => { const r = canvas.getBoundingClientRect(); stage?.burst(e.clientX - r.left, e.clientY - r.top); }, { signal });
    addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      if ((e.target as Element).closest('a, button, input, select, textarea, label, dialog')) return;
      const r = canvas.getBoundingClientRect();
      if (e.clientY <= r.bottom) stage?.burst(e.clientX - r.left, e.clientY - r.top);
    }, { passive: true, signal });
    if (state.arrival < 1) keep(animate(state, { arrival: [0, 1], duration: 2400, ease: 'linear' }));
  }, 0));

  return () => {
    gone = true;
    ac.abort();
    undo.reverse().forEach((fn) => fn());
  };
}

let started = false;
export function initStory() {
  if (started) return;
  started = true;
  let stop = () => {};
  document.addEventListener('astro:page-load', () => { stop(); stop = mount(); });
  document.addEventListener('astro:before-swap', () => { stop(); stop = () => {}; });
}
