import { BUBBLES } from './more';

/** A label pinned to one spot on a shape, saying what that part is. */
export interface Note {
  text: string;
  at: [number, number, number];
  /** Which way the label stands off from its spot. */
  side?: 'up' | 'down' | 'right';
  /** For parts that come and go: is it there right now? */
  shown?: (t: number) => boolean;
}

/** Turns a cell of a shape's grid into a position on it. */
const cells = (cols: number, rows: number, p: number) => (c: number, r: number, z = 0.3): [number, number, number] =>
  [(c - (cols - 1) / 2) * p, ((rows - 1) / 2 - r) * p, z];
const page = cells(40, 24, 0.2), thread = cells(30, 32, 0.212), phone = cells(24, 40, 0.187);

/** What the conversation says, one line per bubble. */
const LINES = ['Can I book for Friday?', 'Yes. 4 pm or 6 pm?', '6 pm, please', 'Booked'];

export const NOTES: Record<string, Note[]> = {
  shop: [
    { text: 'Online store', at: [2.5, 1.3, 0.8] },
    { text: 'Chatbot', at: [1.6, -0.9, 1.1], side: 'right' },
    { text: 'Orders ready', at: [1.8, -1.9, 2.75], side: 'down' },
  ],
  burger: [
    { text: 'Online menu', at: [-0.4, 2.1, 0.6] },
    { text: 'Table booking', at: [2.6, -0.7, 1.2], side: 'right' },
    { text: 'Kitchen orders', at: [-1.4, -1.6, 2.4], side: 'down' },
  ],
  heart: [
    { text: 'Appointments', at: [-1.9, 2.5, 1] },
    { text: 'Patient records', at: [2.7, 0.9, 1], side: 'right' },
    { text: 'Reminders', at: [0.2, -2.6, 1], side: 'down' },
  ],
  truck: [
    { text: 'Live tracking', at: [-1.6, 2.2, 0] },
    { text: 'Driver app', at: [2.7, 1.5, 0] },
    { text: 'Invoices', at: [-1, -0.75, 1.1], side: 'down' },
  ],
  store: [
    { text: 'Your products', at: page(14, 5) },
    { text: 'Cart', at: page(37, 1) },
    { text: 'Add to cart', at: page(27, 21), side: 'down' },
  ],
  chat: BUBBLES.map((b, n): Note => ({
    text: LINES[n], at: thread(b.me ? b.c1 - 3 : b.c0 + 3, b.r0 + 0.2, 0.3),
    shown: (t) => { const now = (t * 1.25 + 7) % 13; return now > b.at + 0.5 && now < 12; },
  })),
  route: [
    { text: 'Live delivery map', at: phone(18, 6, 0.5) },
    { text: 'Order in one tap', at: phone(12, 36, 0.4), side: 'down' },
  ],
  figures: [
    { text: 'Latest month', at: [2.9, 1.5, -2.7] },
    { text: 'A row for each branch', at: [-3, -0.7, 2.6], side: 'down' },
  ],
  padlock: [
    { text: 'Logins and payments', at: [0, 3.6, 0.3] },
    { text: 'Every weak spot listed', at: [0.6, -1.9, 1.2], side: 'down' },
  ],
  'tall:store': [
    { text: 'Your products', at: phone(6, 6) },
    { text: 'Cart', at: phone(21, 1), side: 'right' },
    { text: 'Add to cart', at: phone(21, 25, 0.4), side: 'down' },
  ],
  'tall:halves': [
    { text: 'What people see', at: phone(11, 4) },
    { text: 'The code behind it', at: phone(12, 35), side: 'down' },
  ],
  halves: [
    { text: 'What people see', at: page(8, 3) },
    { text: 'The code behind it', at: page(30, 20), side: 'down' },
  ],
};

export interface Pinned { note: Note; el: HTMLElement; chip: HTMLElement; half: number }

/** Builds the labels once per shape and shows one shape's set at a time. */
export function createNotes(holder: HTMLElement) {
  const sets = new Map<string, Pinned[]>();
  let current = '';
  const hide = () => { sets.get(current)?.forEach((p) => p.el.removeAttribute('data-on')); current = ''; };
  return {
    hide,
    /** The labels of a shape, ready to be positioned. */
    show(name: string): Pinned[] {
      if (name !== current) hide();
      let set = sets.get(name);
      if (!set) {
        set = (NOTES[name] ?? []).map((note, n) => {
          const el = document.createElement('span'), chip = document.createElement('b');
          el.className = 'pin';
          el.dataset.side = note.side ?? 'up';
          el.style.setProperty('--n', String(n));
          chip.textContent = note.text;
          el.append(chip);
          holder.append(el);
          return { note, el, chip, half: chip.offsetWidth / 2 };
        });
        sets.set(name, set);
        holder.getBoundingClientRect(); // so the first appearance animates too
      }
      current = name;
      return set;
    },
    /** Label widths change when the type size does. */
    measure() { sets.forEach((set) => set.forEach((p) => { p.half = p.chip.offsetWidth / 2; })); },
    destroy() { sets.forEach((set) => set.forEach((p) => p.el.remove())); sets.clear(); },
  };
}
