/** Miniature things built from the same 960 blocks: one for each kind of business in the opening, and the padlock for security. */
import { COUNT, flat, hash, smooth, type Block, type Formation } from './formations';

interface Bit { x: number; y: number; z: number; sx: number; sy: number; sz: number; part: string }
type Put = (part: string, x: number, y: number, z: number, sx?: number, sy?: number, sz?: number) => void;

/** Collects pieces, then tucks any spare blocks out of sight. */
function pieces(name: string, make: (put: Put, solid: (reach: [number, number, number], fn: (x: number, y: number, z: number) => string) => void) => void): Bit[] {
  const out: Bit[] = [];
  const put: Put = (part, x, y, z, sx = 1, sy = sx, sz = sx) => { out.push({ x, y, z, sx, sy, sz, part }); };
  /** Fills a volume but keeps only the blocks that can be seen. */
  const solid = ([rx, ry, rz]: [number, number, number], fn: (x: number, y: number, z: number) => string) => {
    for (let x = -rx; x <= rx; x++) for (let y = -ry; y <= ry; y++) for (let z = -rz; z <= rz; z++) {
      const part = fn(x, y, z);
      if (!part) continue;
      if (fn(x + 1, y, z) && fn(x - 1, y, z) && fn(x, y + 1, z) && fn(x, y - 1, z) && fn(x, y, z + 1) && fn(x, y, z - 1)) continue;
      put(part, x, y, z);
    }
  };
  make(put, solid);
  if (import.meta.env.DEV && out.length > COUNT) console.error(`${name} uses ${out.length} blocks of ${COUNT}`);
  const inside = out[0];
  while (out.length < COUNT) out.push({ ...inside, sx: 0.01, sy: 0.01, sz: 0.01, part: 'spare' });
  return out.slice(0, COUNT);
}

interface Look { width: number; height: number; tilt: [number, number, number]; pitch: number; lift?: number }
/** Shade and motion per part. Everything else is shared. */
function thing(bits: Bit[], { width, height, tilt, pitch: p, lift = 0 }: Look, paint: (b: Bit, t: number, o: Block, i: number) => void): Formation {
  return {
    width, height, tilt, aside: 1,
    write(i, t, o) {
      const b = bits[i];
      flat(o, b.x * p, b.y * p + lift, b.z * p, p * 0.97, 0.9);
      o.sx *= b.sx; o.sy *= b.sy; o.sz *= b.sz;
      paint(b, t, o, i);
    },
  };
}

/* ---------- A shop: open front, striped awning, parcels waiting on the step ---------- */
const shopBits = pieces('shop', (put) => {
  const X = [-7.5, -6.5, -5.5, -4.5, -3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5];
  for (const x of X) for (let y = 0; y < 9; y++) put('wall', x, y, -4, 1, 1, 0.6);
  for (const x of [-7.5, 7.5]) for (let z = -3; z <= 3; z++) for (let y = 0; y < 9; y++) if (z < 3 || y < 9) put('side', x, y, z);
  for (const x of X) for (let z = -3; z <= 3; z++) { if (Math.abs(x) < 7) put('floor', x, -0.6, z, 1, 0.4, 1); put('roof', x, 9.2, z, 1, 0.5, 1); }
  // Shopfront: low wall under the window, a post beside the door
  for (let n = 0; n < 9; n++) for (let y = 0; y < 2; y++) put('front', -6.5 + n, y, 3);
  for (let y = 0; y < 9; y++) { put('front', 2.5, y, 3); put('front', 6.5, y, 3); }
  // Awning, five steps down and out
  for (const x of X) for (let k = 0; k < 4; k++) put(Math.floor((x + 7.5) / 2) % 2 ? 'stripe' : 'cloth', x, 8.5 - k * 0.62, 3.9 + k * 0.92, 1, 0.5, 1);
  for (const x of X) put(Math.floor((x + 7.5) / 2) % 2 ? 'stripe' : 'cloth', x, 5.85, 7.1, 1, 0.9, 0.4);
  // Sign
  for (let n = 0; n < 11; n++) for (let y = 0; y < 3; y++) put('board', -5 + n, 10 + y, 3, 1, 1, 0.6);
  ['XXX X X XXX XXX', 'X   X X X X X X', 'XXX XXX X X XXX', '  X X X X X X  ', 'XXX X X XXX X  '].forEach((line, r) =>
    [...line].forEach((ch, c) => { if (ch === 'X') put('ink', -3.85 + c * 0.55, 12.1 - r * 0.55, 3.45, 0.56, 0.56, 0.5); }));
  // Shelves and what is on them
  for (const y of [3, 5.8]) for (let n = 0; n < 7; n++) put('shelf', -6 + n * 1.05, y, -2.8, 1.05, 0.35, 1.4);
  for (const [k, y] of [[0, 3.8], [1, 6.6]]) for (let n = 0; n < 6; n++) put(n % 3 === k ? 'goodsHot' : 'goods', -5.9 + n * 1.12, y + (n % 2) * 0.2, -2.6, 0.75, 1.2 + (n % 2) * 0.45, 0.75);
  for (let n = 0; n < 5; n++) for (let y = 0; y < 3; y++) put('counter', -5.5 + n, y, 0.4);
  // Step, and parcels ready to go
  for (const x of X) for (let z = 4; z < 9; z++) put('step', x, -0.7, z, 1, 0.3, 1);
  for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) if (x !== 1 || y !== 1 || z !== 1) put(x === 1 ? 'tape' : 'parcel', 4.2 + x * 0.8, y * 0.8 - 0.1, 5.6 + z * 0.8, 0.8);
  for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) for (let z = 0; z < 2; z++) put('parcelTop', 4.6 + x * 0.8, 2.3 + y * 0.8, 6 + z * 0.8, 0.8);
});
const shop = thing(shopBits, { width: 8.4, height: 7.4, tilt: [0.2, -0.5, 0], pitch: 0.36, lift: -2.1 }, (b, t, o) => {
  const S: Record<string, number> = { wall: 0.62, side: 0.86, floor: 0.4, roof: 0.6, front: 0.9, cloth: 0.98, board: 0.1, ink: 1, shelf: 0.3, goods: 0.98, counter: 0.22, step: 0.16, parcel: 0.75, tape: 0.35, parcelTop: 0.92 };
  o.shade = S[b.part] ?? 0.5;
  if (b.part === 'stripe' || b.part === 'goodsHot') o.glow = 1;
  if (b.part === 'cloth' || b.part === 'stripe') o.y += Math.sin(t * 1.6 + b.x * 0.5) * 0.018 * (b.z - 3);
  if (b.part === 'parcelTop') o.y += Math.pow(Math.max(0, Math.sin(t * 1.3)), 3) * 0.5;
});

/* ---------- A restaurant: a burger that keeps assembling itself ---------- */
const burgerBits = pieces('burger', (put, solid) => {
  const R = 8.3, disc = (x: number, z: number, r: number) => x * x + z * z <= r * r;
  solid([9, 7, 9], (x, y, z) => (y >= 0 && disc(x, z, R * Math.sqrt(Math.max(0, 1 - Math.pow(y / 6.2, 2)))) && y < 6 ? 'bun' : ''));
  const ring = (part: string, y: number, r: number, wide = 1.5, tall = 1) => {
    for (let x = -10; x <= 10; x++) for (let z = -10; z <= 10; z++) if (disc(x, z, r) && !disc(x, z, r - wide)) put(part, x, y, z, 1, tall, 1);
  };
  ring('leaf', -1.2, 9.3, 1.3, 0.5);
  ring('tomato', -2.1, 8, 1.2, 0.8);
  ring('cheese', -3, 8.8, 1.2, 0.45);
  for (const [x, z] of [[8, 3], [3, 8], [-3, 8], [8, -3], [-8, 3], [0, -8]]) { put('cheese', x, -3.5, z, 1, 0.8, 1); put('cheese', x * 1.02, -4.2, z * 1.02, 0.8, 0.7, 0.8); }
  ring('patty', -4, 8.6, 1.2); ring('patty', -5, 8.6, 1.2);
  ring('base', -6.1, 8.3, 1.2); ring('base', -7.1, 7.6, 1.2);
  for (let n = 0; n < 17; n++) {
    const a = n * 2.4, r = 1 + Math.sqrt(n) * 1.55, y = Math.min(5, Math.floor(6.2 * Math.sqrt(Math.max(0, 1 - Math.pow(r / R, 2)))));
    put('seed', Math.cos(a) * r, y + 0.62, Math.sin(a) * r, 0.62, 0.4, 0.42);
  }
});
const LAYERS: Record<string, [number, number]> = { base: [0, 0.82], patty: [1, 0.1], cheese: [2, 0], tomato: [3, 0.42], leaf: [4, 0.62], bun: [5, 0.9], seed: [5, 1] };
const burger = thing(burgerBits, { width: 7.4, height: 7.2, tilt: [0.3, -0.4, 0.06], pitch: 0.325, lift: 0.1 }, (b, t, o) => {
  const [n, shade] = LAYERS[b.part] ?? [0, 0.5];
  // Opens up, then settles back into one
  const open = Math.pow(Math.max(0, Math.sin(t * 0.7 - 0.6)), 2);
  o.y += (n - 2.5) * open * 0.3 + (b.part === 'leaf' ? Math.sin(b.x * 1.3 + b.z * 1.7) * 0.07 : 0);
  o.shade = shade;
  if (b.part === 'cheese') o.glow = 1;
});

/* ---------- A clinic: a heart, with its trace running across ---------- */
const heartBits = pieces('heart', (_put, solid) => {
  const s = 7.9;
  solid([11, 11, 7], (x, y, z) => {
    const X = x / s, Y = (y + 0.6) / s, Z = z / s, k = X * X + 2.25 * Z * Z + Y * Y - 1;
    return k * k * k - X * X * Y * Y * Y - 0.1125 * Z * Z * Y * Y * Y < 0 ? 'heart' : '';
  });
});
const trace = (x: number) => (x < -4 || x > 4.5 ? 0 : [0, 0, 1, 0, -2, 5, -4, 1, 0, 0][Math.round(x + 4)] ?? 0);
const heart = thing(heartBits, { width: 7.6, height: 7.4, tilt: [0.06, -0.42, 0], pitch: 0.35, lift: 0 }, (b, t, o) => {
  // Two beats and a rest
  const c = (t * 0.95) % 1, beat = Math.exp(-Math.pow((c - 0.12) * 14, 2)) + 0.6 * Math.exp(-Math.pow((c - 0.34) * 14, 2)), k = 1 + beat * 0.06;
  o.x *= k; o.y *= k; o.z *= k; o.sx *= k; o.sy *= k; o.sz *= k;
  o.shade = 0.86 + hash(b.x * 31 + b.y * 7 + b.z) * 0.12;
  if (b.z > 0) {
    const a = trace(b.x), d = trace(b.x + 1), low = Math.min(a, d), high = Math.max(a, d);
    if (b.y >= low && b.y <= high) {
      const head = ((t * 0.55) % 1.5) * 24 - 12, tail = head - b.x;
      o.glow = tail < -1 ? 0 : smooth(13, 3, tail); o.shade = 0.1; o.z += 0.1;
    }
  }
});

/* ---------- Deliveries: a truck on a moving road ---------- */
const truckBits = pieces('truck', (put, solid) => {
  solid([12, 9, 3], (x, y, z) => (x >= -11 && x <= 3 && y >= 0 && y <= 8 && Math.abs(z) <= 3 ? (y === 2 || y === 3 ? 'band' : 'box') : ''));
  solid([12, 7, 3], (x, y, z) => {
    if (Math.abs(z) > 3 || x < 5 || x > 10 || y < 0 || y > 6 || (x === 10 && y > 3) || (x === 9 && y > 5)) return '';
    if (y >= 4 && y <= 5 && (x >= 9 || (Math.abs(z) === 3 && x >= 6 && x <= 8))) return 'glass';
    return x === 10 && y === 1 && Math.abs(z) >= 2 ? 'lamp' : 'cab';
  });
  for (let x = -11; x <= 10; x++) for (const z of [-2.6, 2.6]) put('under', x, -0.9, z, 1, 0.8, 1);
  // Wheels: a tread of twelve around a disc of six
  for (const cx of [-8, -3.6, 7]) for (const z of [-3.1, 3.1]) {
    for (let n = 0; n < 12; n++) { const a = (n / 12) * Math.PI * 2; put(`tread${cx}`, cx + Math.cos(a) * 1.75, -1.9 + Math.sin(a) * 1.75, z, 0.75, 0.96, 1.1); }
    for (let n = 0; n < 6; n++) { const a = (n / 6) * Math.PI * 2; put(`disc${cx}`, cx + Math.cos(a) * 0.85, -1.9 + Math.sin(a) * 0.85, z, 1, 0.95, 0.96); }
    put('hub', cx, -1.9, z, 0.8, 0.8, 1.3);
  }
  for (let n = 0; n < 9; n++) for (const z of [-5.6, 5.6]) put('dash', n * 4, -4.1, z, 2.2, 0.25, 0.5);
});
const truck = thing(truckBits, { width: 8.6, height: 6.4, tilt: [0.2, -0.56, 0], pitch: 0.33, lift: -0.6 }, (b, t, o) => {
  const S: Record<string, number> = { box: 0.94, cab: 0.8, glass: 0.06, under: 0.12, hub: 0.85, dash: 0.5, lamp: 1 };
  o.shade = S[b.part] ?? 0.08;
  if (b.part === 'band') o.glow = 1;
  const wheel = /^(tread|disc)(.+)$/.exec(b.part);
  if (wheel) {
    const cx = Number(wheel[2]), a = Math.atan2(b.y + 1.9, b.x - cx) - t * 3.4, r = wheel[1] === 'tread' ? 1.75 : 0.85, p = 0.33;
    o.x = (cx + Math.cos(a) * r) * p; o.y = (-1.9 + Math.sin(a) * r) * p - 0.6; o.rz = a;
    o.shade = wheel[1] === 'tread' ? 0.1 : 0.34;
  } else if (b.part === 'dash') {
    const x = (((b.x - t * 7) % 36) + 36) % 36 - 18;
    o.x = x * 0.33; o.sx *= smooth(18, 13, x) * smooth(-14, -11, x);
  } else if (b.part !== 'hub') o.y += Math.abs(Math.sin(t * 5)) * 0.035;
});

/* ---------- Security: a padlock that is tried, row by row, and holds ---------- */
const HOLE = ['###', '###', '.#.', '.#.'];
const padlockBits = pieces('padlock', (put, solid) => {
  solid([7, 6, 3], (x, y, z) => {
    if (Math.abs(x) > 7 || Math.abs(y) > 6 || Math.abs(z) > 3 || (Math.abs(x) === 7 && Math.abs(y) === 6)) return '';
    return z === 3 && HOLE[2 - y]?.[x + 1] === '#' ? 'hole' : 'body';
  });
  // The shackle: two legs and a half circle, three blocks thick
  for (const d of [4.1, 5.05]) for (const z of [-1, 0, 1]) {
    for (let y = 6.6; y < 9; y++) { put('shackle', -d, y, z); put('shackle', d, y, z); }
    const n = Math.round(Math.PI * d);
    for (let k = 0; k <= n; k++) { const a = (k / n) * Math.PI; put('shackle', Math.cos(a) * d, 9.2 + Math.sin(a) * d, z); }
  }
});
const padlock = thing(padlockBits, { width: 7.4, height: 8.4, tilt: [0.16, -0.48, 0], pitch: 0.34, lift: -1.35 }, (b, t, o) => {
  if (b.part === 'shackle') {
    // Pulled twice, never opens
    const c = (t * 0.32) % 1, pull = Math.exp(-Math.pow((c - 0.8) * 26, 2)) + Math.exp(-Math.pow((c - 0.92) * 26, 2));
    o.y += pull * 0.16; o.shade = 0.42;
    return;
  }
  o.shade = b.part === 'hole' ? 0.05 : 0.9;
  if (b.part === 'hole') { o.sz *= 0.6; o.z -= 0.1; return; }
  const line = 7.5 - ((t * 0.32) % 1) * 21, near = smooth(1.1, 0.2, Math.abs(b.y - line));
  o.glow = near; o.sx *= 1 + near * 0.02; o.z += Math.sign(b.z) * near * 0.05;
});

export const OBJECTS = { shop, burger, heart, truck, padlock };
