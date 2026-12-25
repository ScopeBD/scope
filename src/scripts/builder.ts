import { animate } from 'animejs';

/** The opening: choose what you run, and the blocks build it. */
export function initBuilder(): () => void {
  const root = document.querySelector<HTMLElement>('[data-builder]');
  if (!root) return () => {};
  const inputs = Array.from(root.querySelectorAll<HTMLInputElement>('[name="run"]'));
  const answers = Array.from(root.querySelectorAll<HTMLElement>('[data-answer]'));
  const live = root.querySelector<HTMLElement>('[data-answers]')!;
  const go = root.querySelector<HTMLAnchorElement>('[data-go]')!;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ac = new AbortController();
  const { signal } = ac;

  const show = (input: HTMLInputElement) => {
    input.checked = true;
    go.href = `/contact?for=${input.value}`;
    for (const a of answers) a.toggleAttribute('data-on', a.dataset.answer === input.value);
    const on = answers.find((a) => a.dataset.answer === input.value);
    if (on && !still) animate(on, { opacity: [0, 1], y: [10, 0], duration: 500, ease: 'outQuad' });
    document.dispatchEvent(new CustomEvent('scope:build', { detail: input.dataset.shape }));
  };

  // Goes round once by itself to show what it does, and stops at the first touch.
  let step = 0, timer = 0;
  const stop = () => { clearInterval(timer); live.setAttribute('aria-live', 'polite'); };
  for (const input of inputs) input.addEventListener('change', () => { stop(); show(input); }, { signal });
  root.addEventListener('pointerdown', stop, { signal });
  root.addEventListener('focusin', stop, { signal });
  if (!still) timer = window.setInterval(() => {
    if (document.hidden || scrollY > innerHeight * 0.3) return;
    step += 1;
    show(inputs[step % inputs.length]);
    if (step === inputs.length) stop();
  }, 5200);
  const chosen = inputs.find((i) => i.checked);
  if (chosen && chosen !== inputs[0]) { stop(); setTimeout(() => show(chosen), 900); }

  return () => { ac.abort(); clearInterval(timer); };
}
