/** Contact form: validation, sending through FormSubmit, and an honest fallback. */

import { deliver, mailto, plainText, type ProjectInquiry } from './deliver';

interface FieldRule {
  name: keyof ProjectInquiry;
  errorId: string;
  validate: (form: HTMLFormElement) => string | null;
  focusEl: (form: HTMLFormElement) => HTMLElement | null;
  inputEls: (form: HTMLFormElement) => HTMLElement[];
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const RULES: FieldRule[] = [
  {
    name: 'name',
    errorId: 'err-name',
    validate: (form) => {
      const val = (form.elements.namedItem('name') as HTMLInputElement | null)?.value.trim() ?? '';
      return val ? null : 'Enter your name.';
    },
    focusEl: (form) => form.elements.namedItem('name') as HTMLElement | null,
    inputEls: (form) => {
      const el = form.elements.namedItem('name') as HTMLElement | null;
      return el ? [el] : [];
    },
  },
  {
    name: 'email',
    errorId: 'err-email',
    validate: (form) => {
      const val = (form.elements.namedItem('email') as HTMLInputElement | null)?.value.trim() ?? '';
      if (!val) return 'Enter your email address.';
      if (!EMAIL_RE.test(val)) return 'Enter a valid email address.';
      return null;
    },
    focusEl: (form) => form.elements.namedItem('email') as HTMLElement | null,
    inputEls: (form) => {
      const el = form.elements.namedItem('email') as HTMLElement | null;
      return el ? [el] : [];
    },
  },
  {
    name: 'projectType',
    errorId: 'err-projectType',
    validate: (form) => {
      const checked = form.querySelector<HTMLInputElement>('input[name="projectType"]:checked');
      return checked ? null : 'Choose a project type.';
    },
    focusEl: (form) => form.querySelector<HTMLElement>('input[name="projectType"]'),
    inputEls: (form) => Array.from(form.querySelectorAll<HTMLElement>('input[name="projectType"]')),
  },
  {
    name: 'description',
    errorId: 'err-description',
    validate: (form) => {
      const val =
        (form.elements.namedItem('description') as HTMLTextAreaElement | null)?.value.trim() ?? '';
      if (!val) return 'Tell us briefly what you want to build.';
      if (val.length < 10) return 'Add a sentence or two so we can respond with useful questions.';
      return null;
    },
    focusEl: (form) => form.elements.namedItem('description') as HTMLElement | null,
    inputEls: (form) => {
      const el = form.elements.namedItem('description') as HTMLElement | null;
      return el ? [el] : [];
    },
  },
];

function readForm(form: HTMLFormElement): ProjectInquiry {
  const get = (n: string) =>
    (form.elements.namedItem(n) as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null)
      ?.value.trim() ?? '';
  const projectType =
    form.querySelector<HTMLInputElement>('input[name="projectType"]:checked')?.value ?? '';
  return {
    name: get('name'),
    email: get('email'),
    company: get('company'),
    projectType,
    description: get('description'),
    budget: get('budget'),
    timeline: get('timeline'),
  };
}

/** What the form starts with for each business in the opening. */
const STARTS: Record<string, { type: string; text: string }> = {
  shop: { type: 'Website', text: 'I run a shop. I would like ' },
  restaurant: { type: 'Website', text: 'I run a restaurant. I would like ' },
  clinic: { type: 'Web app', text: 'I run a clinic. I would like ' },
  delivery: { type: 'Mobile app', text: 'I run deliveries. I would like ' },
};

export function initContactForm(): () => void {
  const form = document.querySelector<HTMLFormElement>('[data-contact-form]');
  if (!form) return () => {};

  form.noValidate = true; // our messages replace the browser's once scripts run
  const submit = form.querySelector<HTMLButtonElement>('[data-submit]')!;
  const failed = form.querySelector<HTMLElement>('[data-failed]')!;
  const mail = form.querySelector<HTMLAnchorElement>('[data-mail]')!;
  const copy = form.querySelector<HTMLButtonElement>('[data-copy]')!;
  const sent = document.querySelector<HTMLElement>('[data-sent]')!;

  const ac = new AbortController();
  const { signal } = ac;
  const flagged = new Set<string>();

  function setFieldError(rule: FieldRule, message: string | null): void {
    const errEl = document.getElementById(rule.errorId);
    const els = rule.inputEls(form!);
    if (errEl) {
      errEl.textContent = message ?? '';
      errEl.hidden = !message;
    }
    for (const el of els) {
      if (message) {
        el.setAttribute('aria-invalid', 'true');
        const current = el.getAttribute('aria-describedby') ?? '';
        const tokens = new Set(current.split(/\s+/).filter(Boolean));
        tokens.add(rule.errorId);
        el.setAttribute('aria-describedby', Array.from(tokens).join(' '));
      } else {
        el.removeAttribute('aria-invalid');
        const current = el.getAttribute('aria-describedby') ?? '';
        const tokens = current
          .split(/\s+/)
          .filter((t) => t && t !== rule.errorId);
        if (tokens.length > 0) {
          el.setAttribute('aria-describedby', tokens.join(' '));
        } else {
          el.removeAttribute('aria-describedby');
        }
      }
    }
  }

  function validateRule(rule: FieldRule): boolean {
    const msg = rule.validate(form!);
    setFieldError(rule, msg);
    if (msg) {
      flagged.add(rule.name);
      return false;
    }
    flagged.delete(rule.name);
    return true;
  }

  // Live validation only on fields already flagged
  for (const rule of RULES) {
    for (const el of rule.inputEls(form)) {
      const handler = () => {
        if (flagged.has(rule.name)) {
          validateRule(rule);
        }
      };
      el.addEventListener('input', handler, { signal });
      el.addEventListener('change', handler, { signal });
    }
  }

  // Arriving from the opening with a business already chosen
  const from = new URLSearchParams(location.search).get('for');
  const start = from ? STARTS[from] : undefined;
  const about = form.elements.namedItem('description') as HTMLTextAreaElement;
  if (start && !about.value) {
    about.value = start.text;
    const type = form.querySelector<HTMLInputElement>(`[name="projectType"][value="${start.type}"]`);
    if (type) type.checked = true;
  }

  // Tell the scene how much of the letter is written
  const tell = () => {
    const done = RULES.filter((rule) => !rule.validate(form)).length;
    document.dispatchEvent(new CustomEvent('scope:letter', { detail: done / RULES.length }));
  };
  form.addEventListener('input', tell, { signal });
  form.addEventListener('change', tell, { signal });
  tell();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submit.disabled) return;
    const wrong = RULES.filter((rule) => !validateRule(rule));
    if (wrong.length) {
      wrong[0].focusEl(form)?.focus();
      return;
    }
    const data = readForm(form);
    const honey = (form.elements.namedItem('_honey') as HTMLInputElement).value;
    submit.disabled = true;
    submit.textContent = 'Sending';
    failed.hidden = true;
    const ok = await deliver(data, honey);
    if (signal.aborted) return;
    submit.disabled = false;
    submit.textContent = 'Send message';
    if (!ok) {
      mail.href = mailto(data);
      failed.hidden = false;
      failed.focus();
      return;
    }
    document.dispatchEvent(new CustomEvent('scope:letter', { detail: 2 }));
    sent.querySelector('[data-sent-name]')!.textContent = `${data.name.split(/\s+/)[0]}. Your message`;
    sent.querySelector('[data-sent-email]')!.textContent = data.email;
    form.hidden = true;
    sent.hidden = false;
    sent.focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: 'smooth' });
  }, { signal });

  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(plainText(readForm(form)));
      copy.textContent = 'Copied';
    } catch {
      copy.textContent = 'Could not copy, use the email app';
    }
  }, { signal });

  return () => ac.abort();
}
