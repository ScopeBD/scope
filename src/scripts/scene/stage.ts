import {
  ACESFilmicToneMapping, Color, DirectionalLight, DynamicDrawUsage, Euler, Fog, HemisphereLight,
  InstancedMesh, Matrix4, MeshLambertMaterial, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PMREMGenerator,
  Quaternion, Scene, Texture, Vector3, WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { COUNT, hash as rand, HOME, type Block, type Formation } from './formations';
import { MORE } from './more';
import { createNotes } from './notes';
import { OBJECTS } from './objects';
import { TALL } from './tall';

const LIBRARY: Record<string, Formation> = { ...HOME, ...MORE, ...OBJECTS };

const GROUND = '#0d0e10';
const FOV = 30;

export interface StageState {
  /** Position in the story. Whole numbers are finished shapes, fractions are transitions. */
  at: number;
  /** 0 to 1, blocks arriving on first load. */
  arrival: number;
}

const blank = (): Block => ({ x: 0, y: 0, z: 0, sx: 0, sy: 0, sz: 0, rx: 0, ry: 0, rz: 0, shade: 0, glow: 0 });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Leaves quickly, lands softly. */
const settle = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

export interface StageOptions {
  /** Formation names, in the order the page tells them. */
  story: string[];
  /** Reduced motion: draw on request only. */
  still: boolean;
  /** Phones and modest machines: simple light, no shadows, 30 frames a second. */
  lite: boolean;
  /** True while the canvas is a band above the words rather than behind them. */
  banded: () => boolean;
}

/** Phones have no shadows, so each block carries its own: darker towards its edges and its foot. */
function shaded(material: MeshLambertMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBlock;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBlock = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBlock;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 q = abs(vBlock);
        float high = max(q.x, max(q.y, q.z)), low = min(q.x, min(q.y, q.z));
        float rim = q.x + q.y + q.z - high - low;
        diffuseColor.rgb *= (1.0 - 0.42 * smoothstep(0.34, 0.5, rim)) * mix(0.8, 1.14, vBlock.y + 0.5);`);
  };
  return material;
}

export function createStage(canvas: HTMLCanvasElement, state: StageState, { story, still, lite, banded }: StageOptions) {
  let names = story;
  let portrait = banded();
  /** Upright screens get upright shapes where there is one. */
  const pick = (name: string) => (portrait && TALL[name]) || LIBRARY[name];
  let shapes = names.map(pick);
  const notes = createNotes(canvas.parentElement!);
  /** Shape left over from the previous page, and how far it has turned into this one. */
  let previous: Formation | null = null;
  const carry = { k: 1 };
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: lite ? 'low-power' : 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !lite;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(GROUND);

  const scene = new Scene();
  scene.fog = new Fog(GROUND, 10, 40);
  let env: { texture: Texture; dispose(): void } | null = null;
  if (!lite) {
    const pmrem = new PMREMGenerator(renderer), room = new RoomEnvironment();
    env = pmrem.fromScene(room, 0.04);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.22;
    room.dispose();
    pmrem.dispose();
  }

  const camera = new PerspectiveCamera(FOV, 1, 0.1, 90);
  const key = new DirectionalLight('#fff6ea', 3.3);
  key.position.set(-7, 10, 11);
  key.castShadow = !lite;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
  key.shadow.radius = 5;
  key.shadow.normalBias = 0.03;
  const rim = new DirectionalLight('#dfe6ec', 0.7);
  rim.position.set(8, 3, -6);
  scene.add(key, rim, new HemisphereLight('#e8e8e6', '#141517', lite ? 0.9 : 0.35));

  const geometry = new RoundedBoxGeometry(1, 1, 1, lite ? 1 : 2, 0.09);
  const material = lite ? shaded(new MeshLambertMaterial()) : new MeshStandardMaterial({ roughness: 0.62, metalness: 0.04 });
  const mesh = new InstancedMesh(geometry, material, COUNT);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.castShadow = mesh.receiveShadow = !lite;
  mesh.frustumCulled = false;
  scene.add(mesh);

  const dark = new Color('#1b1d20'), bone = new Color('#efede8'), spark = new Color('#ff4500');
  const a = blank(), b = blank();
  const m = new Matrix4(), e = new Euler(), pos = new Vector3(), other = new Vector3(), scale = new Vector3();
  const qa = new Quaternion(), qb = new Quaternion(), local = new Quaternion(), spin = new Quaternion();
  const axis = new Vector3(), colour = new Color();
  const tilts = new Map([...Object.values(LIBRARY), ...Object.values(TALL)].map((f) => [f, new Quaternion().setFromEuler(new Euler(...f.tilt))]));

  // Fixed per-block character
  const delay = new Float32Array(COUNT), arc = new Float32Array(COUNT), axes = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    delay[i] = rand(i + 50);
    arc[i] = 0.7 + rand(i + 90) * 2.6;
    axis.set(rand(i + 11) - 0.5, rand(i + 12) - 0.5, rand(i + 13) - 0.5).normalize().toArray(axes, i * 3);
  }

  const push = new Float32Array(COUNT * 2);
  const pointer = { x: 0, y: 0, active: false };
  const lean = { x: 0, y: 0 };
  const ray = new Vector3(), hit = new Vector3();
  /** How far a finger has turned the shape. It springs back when let go. */
  const hand = { y: 0, v: 0, held: false };
  const wave = { x: 0, y: 0, age: 9 };
  const project = (x: number, y: number) => {
    ray.set(x, y, 0.5).unproject(camera).sub(camera.position).normalize();
    return hit.copy(camera.position).addScaledVector(ray, -camera.position.z / ray.z);
  };

  let width = 1, height = 1, ratio = Math.min(devicePixelRatio, lite ? 2 : 1.5);

  function resize() {
    width = canvas.clientWidth || innerWidth;
    height = canvas.clientHeight || innerHeight;
    if (banded() !== portrait) { portrait = !portrait; shapes = names.map(pick); notes.hide(); }
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    notes.measure();
  }

  /** Distance at which a formation fits the space it is given. */
  function distance(f: Formation) {
    const half = Math.tan((FOV * Math.PI) / 360);
    const aspect = width / height;
    if (!f.aside && f.fill !== false) return portrait ? 12.5 : 17;
    const roomy = portrait || !f.aside;
    const wide = roomy ? 0.97 : 0.54, tall = roomy ? 0.82 : 0.84;
    return Math.max(f.width / (2 * half * aspect * wide), f.height / (2 * half * tall));
  }

  function draw(time: number, dt: number) {
    const at = Math.min(shapes.length - 1, Math.max(0, state.at));
    const from = Math.min(shapes.length - 2, Math.floor(at));
    let raw = at - from;
    let A = shapes[from], B = shapes[from + 1];
    if (previous && carry.k < 1) { A = previous; B = shapes[0]; raw = carry.k; }
    const tiltA = tilts.get(A)!, tiltB = tilts.get(B)!, gentle = B.gentle && A.gentle;
    const cam = settle(raw);
    const t = still ? 1 : time;

    const aside = mix(A.aside, B.aside, cam);
    camera.position.set(0, 0, mix(distance(A), distance(B), cam) + (gentle ? 0 : Math.sin(raw * Math.PI) * 1.4));
    camera.setViewOffset(width, height, portrait ? 0 : -width * 0.175 * aside, portrait ? -height * 0.04 : 0, width, height);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // Fog starts behind the subject, wherever the camera had to stand.
    (scene.fog as Fog).near = camera.position.z + 1;
    (scene.fog as Fog).far = camera.position.z + mix(13, 20, aside);

    const ease = 1 - Math.exp(-dt * 4);
    lean.x += ((pointer.active ? pointer.x : 0) - lean.x) * ease;
    lean.y += ((pointer.active ? pointer.y : 0) - lean.y) * ease;
    const idle = still ? 0 : Math.sin(t * (portrait ? 0.6 : 0.25)) * (portrait ? 0.13 : 0.035);
    if (!hand.held) {
      hand.v += (-hand.y * 16 - hand.v * 4.5) * dt;
      hand.y += hand.v * dt;
    }
    scene.rotation.set(-lean.y * 0.05, lean.x * 0.08 + idle + hand.y, 0);
    scene.updateMatrixWorld();

    // Where the pointer meets the subject's plane
    project(pointer.x, pointer.y);

    wave.age += dt;
    const back = 1 - Math.exp(-dt * 7);
    for (let i = 0; i < COUNT; i++) {
      A.write(i, t, a);
      qa.copy(tiltA);
      pos.set(a.x, a.y, a.z).applyQuaternion(qa);
      local.copy(qa).multiply(qb.setFromEuler(e.set(a.rx, a.ry, a.rz)));
      let k = 0;

      if (raw > 0.0005) {
        B.write(i, t, b);
        other.set(b.x, b.y, b.z).applyQuaternion(tiltB);
        // The change sweeps across the subject instead of happening all at once.
        const sweep = gentle ? clamp01((other.y + 4) / 8) : clamp01((other.x + 4.5) / 9) * 0.82 + delay[i] * 0.18;
        k = settle(clamp01((raw - sweep * 0.6) / 0.4));
        const lift = gentle ? 0 : Math.sin(k * Math.PI);
        pos.lerp(other, k);
        pos.z += lift * arc[i];
        pos.y += lift * (delay[i] - 0.4) * 1.3;
        qb.copy(tiltB).multiply(spin.setFromEuler(e.set(b.rx, b.ry, b.rz)));
        local.slerp(qb, k);
        spin.setFromAxisAngle(axis.fromArray(axes, i * 3), k * Math.PI * 2);
        if (!gentle && k > 0 && k < 1) local.multiply(spin);
        a.sx = mix(a.sx, b.sx, k); a.sy = mix(a.sy, b.sy, k); a.sz = mix(a.sz, b.sz, k);
        a.shade = mix(a.shade, b.shade, k); a.glow = mix(a.glow, b.glow, k);
      }

      if (state.arrival < 1) {
        const land = clamp01((state.arrival - delay[i] * 0.55) / 0.45);
        const s = 1 - Math.pow(1 - land, 4);
        pos.z -= (1 - s) * 16; pos.x += (1 - s) * 5; pos.y -= (1 - s) * 2;
        a.sx *= s; a.sy *= s; a.sz *= s;
      }

      // The cursor raises a soft ripple; blocks part slightly and spring back
      let px = 0, py = 0;
      if (pointer.active && !still) {
        const dx = pos.x - hit.x, dy = pos.y - hit.y, d = Math.hypot(dx, dy);
        if (d < 2 && d > 0.001) {
          const f = Math.sin(Math.PI * Math.pow(d / 2, 0.8)) * 0.16;
          px = (dx / d) * f; py = (dy / d) * f;
        }
      }
      push[i * 2] += (px - push[i * 2]) * back;
      push[i * 2 + 1] += (py - push[i * 2 + 1]) * back;
      const ox = push[i * 2], oy = push[i * 2 + 1];
      pos.x += ox; pos.y += oy; pos.z += Math.hypot(ox, oy) * 3.4;

      // A click sends a ring through everything
      if (wave.age < 1.5) {
        const d = Math.hypot(pos.x - wave.x, pos.y - wave.y), near = Math.exp(-Math.pow((d - wave.age * 8) * 1.5, 2));
        const force = near * (1 - wave.age / 1.5);
        pos.z += force * 1.5;
        a.glow = Math.max(a.glow, force * (portrait ? 0.3 : 0.9));
      }

      mesh.setMatrixAt(i, m.compose(pos, local, scale.set(a.sx, a.sy, a.sz)));
      colour.copy(dark).lerp(bone, a.shade * a.shade * 0.65 + a.shade * 0.35).lerp(spark, a.glow);
      mesh.setColorAt(i, colour);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    renderer.render(scene, camera);
    label(at, t);
  }

  /** Once a shape is finished, its labels appear and follow it. */
  function label(at: number, t: number) {
    const n = Math.round(at);
    if (Math.abs(at - n) > 0.05 || state.arrival < 1 || carry.k < 1) { notes.hide(); return; }
    const tilt = tilts.get(shapes[n])!;
    for (const { note, el, chip, half } of notes.show(portrait && TALL[names[n]] ? `tall:${names[n]}` : names[n])) {
      other.set(...note.at).applyQuaternion(tilt).applyMatrix4(scene.matrixWorld).project(camera);
      const x = (other.x + 1) * width / 2, y = (1 - other.y) * height / 2;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      // Slide the label along rather than let it leave the screen
      const slide = note.side === 'right' ? Math.min(0, width - 39 - half * 2 - x) : Math.min(width - 12 - half, Math.max(12 + half, x)) - x;
      chip.style.setProperty('--slide', `${slide.toFixed(0)}px`);
      el.toggleAttribute('data-on', !note.shown || note.shown(t));
    }
  }

  /* ---- Loop: runs only while something is visible, at a pace the device can keep ---- */
  let frame = 0, last = 0, clock = 0, awake = false, slow = 0, seenAt = -1;
  /** 0 full pace, 1 lighter, 2 only move when the visitor does. */
  let pace = 0;
  function tick(now: number) {
    frame = awake ? requestAnimationFrame(tick) : 0;
    const moving = Math.abs(state.at - seenAt) > 0.0004 || state.arrival < 1 || carry.k < 1 || wave.age < 1.5 || hand.held || Math.abs(hand.v) > 0.02;
    const gap = last ? now - last : 34;
    // Phones: 30fps in motion, 20 while a shape is simply being held.
    const wait = !lite ? 0 : moving ? 30 : pace > 0 ? 62 : 46;
    if (last && gap < wait) return;
    if (pace === 2 && !moving) { last = now; return; }
    last = now;
    const dt = Math.min(gap / 1000, 0.07);
    clock += dt;
    const limit = lite ? wait + 22 : 22;
    slow = gap > limit && gap < 400 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 24 && pace < 2) {
      slow = 0;
      if (ratio > 1) { ratio = ratio > 1.5 ? 1.5 : 1; resize(); }
      else if (lite) pace++;
    }
    seenAt = state.at;
    draw(clock, dt);
  }

  resize();
  return {
    resize() { resize(); if (still || !awake) draw(clock, 0.016); },
    render() { draw(clock, 1); },
    run(on: boolean) {
      if (still) { if (on) draw(clock, 1); return; }
      if (on === awake) return;
      awake = on;
      if (on) { last = 0; frame = requestAnimationFrame(tick); }
      else cancelAnimationFrame(frame);
    },
    point(x: number, y: number) { pointer.x = (x / width) * 2 - 1; pointer.y = 1 - (y / height) * 2; pointer.active = true; },
    /** A new page tells a new story, starting from whatever shape is on screen. */
    retell(story: string[], next: StageState) {
      const at = Math.min(shapes.length - 1, Math.round(state.at));
      previous = shapes[at];
      carry.k = still ? 1 : 0;
      names = story;
      shapes = names.map(pick);
      state = next;
      resize();
      return carry;
    },
    /** A finger turns the shape; past a point it resists. */
    turn(px: number) {
      hand.held = true;
      hand.v = 0;
      hand.y += (px / width) * 2.6 * Math.max(0.12, 1 - Math.abs(hand.y) / 1.1);
    },
    release() { hand.held = false; },
    /** A small push that shows the shape can be turned. */
    nudge() { if (!still) hand.v = 2.6; },
    /** Rebuilds the opening shape into another one. */
    swap(name: string) {
      previous = shapes[0];
      names = [name, ...names.slice(1)];
      shapes = names.map(pick);
      carry.k = still ? 1 : 0;
      return carry;
    },
    burst(x: number, y: number) {
      if (still) return;
      project((x / width) * 2 - 1, 1 - (y / height) * 2);
      Object.assign(wave, { x: hit.x, y: hit.y, age: 0 });
    },
    unpoint() { pointer.active = false; },
    destroy() {
      awake = false;
      cancelAnimationFrame(frame);
      notes.destroy();
      geometry.dispose(); material.dispose(); mesh.dispose(); env?.dispose(); key.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
export type Stage = ReturnType<typeof createStage>;
