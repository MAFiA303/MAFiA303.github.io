// The Vampire, Bursheh's boss: tall, aristocratic, terrifyingly calm dark-crimson velvet & gold vampire lord hovering
// above the stage with an oversized scalloped crimson-lined bat-wing cape, raised Dracula collar, ornate gold & ruby chest
// clasp, blazing amber eyes beneath fierce brows, elongated fangs, independently articulating pale clawed hands with ruby
// rings, melting floating candles, and a dramatic horizontal supernatural flying Bite lunge dissolving into crimson bats.

import * as THREE from './lib/three.module.js';
import { strand, weld, plain } from './jassmin.js?v=2';
import { fetchBeast, glowDot, mix, clamp, ease } from './beast.js?v=5';

const PI = Math.PI;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const [BONE, GUM, GOLD, GEM, WAX, WICK, FLAME_OUT, FLAME_IN] = [0xf2ead6, 0x480812, 0xd49a32, 0xc80d22, 0xdfd0ae, 0x1a1514, 0xffa634, 0xfff5c8];
const horn = (points, r, n = 8) => strand(points, r, r, { n, steps: 8, face: v3(1, 0, 0.02) });
const ball = (x, y, z, a, b = a, c = a) => new THREE.SphereGeometry(1, 14, 10).scale(a, b, c).translate(x, y, z);
const BATS = 38;
const CANDLES = 4;

// Sculpted crimson-winged gothic bat swarm (GPU-animated wingbeat per instance, zero CPU vertex updates).
function swarm() {
  const pos = [];
  const col = [];
  const tri = (a, b, c, color) => {
    const k = new THREE.Color(color);
    for (const p of [a, b, c]) { pos.push(...p); col.push(k.r, k.g, k.b); }
  };
  for (const s of [-1, 1]) {
    const P = (x, y) => [s * x, y, 0];
    // Scalloped gothic bat wing membranes (vivid crimson interior with dark charcoal leading edge)
    for (const [a, b, c, color] of [
      [P(0.03, 0.07), P(0.24, 0.19), P(0.18, -0.14), 0x8a1022],
      [P(0.03, 0.07), P(0.18, -0.14), P(0.03, -0.10), 0x5c0814],
      [P(0.24, 0.19), P(0.54, 0.07), P(0.36, -0.13), 0xa2182c],
      [P(0.24, 0.19), P(0.36, -0.13), P(0.18, -0.14), 0x700c1a],
    ]) tri(a, b, c, color);
    // Dark leading wing spar + pointed bat ear + glowing amber eyes
    tri(P(0, 0.10), P(0.25, 0.22), P(0.23, 0.16), 0x160a10);
    tri(P(0.23, 0.22), P(0.56, 0.07), P(0.24, 0.16), 0x160a10);
    tri(P(0.014, 0.13), P(0.06, 0.22), P(0.065, 0.10), 0x160a10);
    tri([s * 0.018, 0.118, 0.055], [s * 0.044, 0.126, 0.05], [s * 0.03, 0.102, 0.055], 0xffb838);
  }
  const body = plain(ball(0, 0, 0, 0.055, 0.10, 0.05));
  const head = plain(ball(0, 0.10, 0.015, 0.058, 0.052, 0.046));
  for (const g of [body, head]) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i += 1) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      col.push(0.015, 0.008, 0.012);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const time = { value: 0 };
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = time;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uT;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat beat = sin(uT * 22.0 + float(gl_InstanceID) * 1.9); float wing = abs(transformed.x); float lift = (beat * 0.88 + 0.12) * smoothstep(0.03, 0.42, wing); transformed.z += sin(lift) * wing; transformed.x *= cos(lift); transformed.y += beat * 0.032;');
  };
  m.customProgramCacheKey = () => 'bats';
  const all = new THREE.InstancedMesh(g, m, BATS);
  all.frustumCulled = false;
  all.count = 0;
  all.matrixWorldAutoUpdate = false;
  all.matrixWorld.identity();
  return { all, time };
}

export async function makeVampire(steps) {
  const beast = await fetchBeast('./assets/vampire.glb?v=2', steps, {
    shine: 0x7c2a3a,
    line: 0.0092,
    behind: 0.06,
    shade: { depth: 0.56, color: 0x200816, top: 0.20, gloss: 0.86, spec: 0xffdf9a, rimPow: 0.95 },
  });
  const { root, den, bones, home, put, toon, flash } = beast;

  // Deep-set narrow predatory glowing amber-gold eyes with dark recessed lid framing and controlled ember glint
  const socketDark = new THREE.MeshBasicMaterial({ color: 0x0b050a });
  const amber = new THREE.MeshBasicMaterial({ color: 0xffa820, toneMapped: false });
  const pupilHot = new THREE.MeshBasicMaterial({ color: 0xfff5c0, toneMapped: false });
  put('Head', weld(...[-1, 1].map((s) => ball(0, 0, 0, 0.044, 0.022, 0.014).rotateZ(s * 0.28).translate(s * 0.064, 1.773, 0.312))), socketDark, false);
  put('Head', weld(...[-1, 1].map((s) => ball(0, 0, 0, 0.034, 0.0125, 0.014).rotateZ(s * 0.28).translate(s * 0.064, 1.773, 0.324))), amber, false);
  put('Head', weld(...[-1, 1].map((s) => ball(0, 0, 0, 0.014, 0.0085, 0.009).rotateZ(s * 0.28).translate(s * 0.062, 1.773, 0.335))), pupilHot, false);
  const glares = [-1, 1].map((s) => {
    const g = glowDot(0xff8818, 0.14);
    g.position.set(s * 0.064, 1.773, 0.352).sub(home.Head);
    bones.Head.add(g);
    return g;
  });

  // Prominent, clearly visible elongated razor-sharp ivory fangs + snarling dark crimson mouth cavity
  put('Head', weld(
    ...[-1, 1].map((s) => horn([[s * 0.037, 1.694, 0.362], [s * 0.038, 1.648, 0.372], [s * 0.034, 1.572, 0.360]], [0.0145, 0.012, 0.001])),
    ...[-0.017, -0.0058, 0.0058, 0.017].map((x) => horn([[x, 1.688, 0.364], [x, 1.662, 0.367]], [0.0068, 0.0042], 6)),
  ), toon(BONE, 0.42), false);
  put('Jaw', weld(
    ...[-1, 1].map((s) => horn([[s * 0.028, 1.616, 0.338], [s * 0.029, 1.658, 0.346]], [0.010, 0.001])),
    ...[-0.012, 0, 0.012].map((x) => horn([[x, 1.618, 0.340], [x, 1.640, 0.343]], [0.0055, 0.0035], 6)),
  ), toon(BONE, 0.42), false);
  put('Jaw', plain(ball(0, 1.632, 0.275, 0.052, 0.018, 0.068)), toon(GUM, 0.4), false);
  put('Head', plain(ball(0, 1.674, 0.275, 0.062, 0.024, 0.082)), toon(0x200409, 0.15), false);

  // Large ornate burnished-gold & glowing faceted ruby medallion clasp centered right below his pointed beard!
  const goldMat = new THREE.MeshPhongMaterial({ color: GOLD, emissive: 0x482c08, emissiveIntensity: 0.38, specular: 0xfff0b0, shininess: 85 });
  const rubyMat = new THREE.MeshPhongMaterial({ color: GEM, emissive: 0xa80a1c, emissiveIntensity: 0.62, specular: 0xffd0d4, shininess: 120 });
  const claspY = 1.285;
  const claspZ = 0.278;
  const claspParts = [
    new THREE.TorusGeometry(0.072, 0.018, 10, 24).scale(0.92, 1.08, 0.72).translate(0, claspY, claspZ),
    new THREE.CylinderGeometry(0.066, 0.070, 0.022, 18).rotateX(PI / 2).scale(0.92, 1.08, 1).translate(0, claspY, claspZ - 0.008),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const a = (i / 8) * PI * 2;
      return ball(Math.cos(a) * 0.074, claspY + Math.sin(a) * 0.086, claspZ + 0.008, 0.012);
    }),
  ];
  put('Chest', weld(...claspParts), goldMat);
  put('Chest', plain(ball(0, claspY, claspZ + 0.018, 0.044, 0.056, 0.024)), rubyMat, false);
  // Subtle ruby glint dot
  const rubyGlint = glowDot(0xff2c3a, 0.16);
  rubyGlint.position.set(0, claspY, claspZ + 0.05).sub(home.Chest);
  bones.Chest.add(rubyGlint);

  // Ornate gold & ruby rings on his pale articulated fingers
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const w = home[`Paw${n}`];
    const k = home[`Fing${n}`];
    const d = k.clone().sub(w).normalize();
    const ringTurn = new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), d);
    for (const [z, far] of [[-0.028, 0.048], [0.080, 0.044]]) {
      const p = k.clone().addScaledVector(d, far);
      p.z += z * 1.08;
      put(`Fing${n}`, new THREE.TorusGeometry(0.027, 0.0085, 6, 14).applyQuaternion(ringTurn).translate(p.x, p.y, p.z), goldMat, false);
      put(`Fing${n}`, plain(ball(p.x + s * 0.026, p.y + 0.016, p.z, 0.015)), rubyMat, false);
    }
  }

  // Sculpted floating melting ivory wax candles with drips, wicks, and dual-layer warm teardrop flames
  const waxGeo = weld(
    new THREE.CylinderGeometry(0.048, 0.054, 0.22, 12),
    new THREE.TorusGeometry(0.040, 0.013, 6, 14).rotateX(PI / 2).translate(0, 0.11, 0),
    ...[0.3, 1.9, 3.6, 5.1].map((a, i) => new THREE.CapsuleGeometry(0.010, 0.045 + (i % 3) * 0.025, 3, 6).translate(Math.cos(a) * 0.050, 0.055 - (i % 3) * 0.016, Math.sin(a) * 0.050)),
  );
  const wickGeo = new THREE.CylinderGeometry(0.004, 0.005, 0.028, 6).translate(0, 0.122, 0);
  const flameOuterGeo = new THREE.LatheGeometry([[0, 0], [0.022, 0.022], [0.026, 0.048], [0.016, 0.090], [0.005, 0.125], [0, 0.148]].map(([x, y]) => new THREE.Vector2(x, y)), 10);
  const flameInnerGeo = new THREE.LatheGeometry([[0, 0.005], [0.011, 0.022], [0.013, 0.042], [0.007, 0.070], [0, 0.088]].map(([x, y]) => new THREE.Vector2(x, y)), 8);

  const wax = new THREE.InstancedMesh(waxGeo, toon(WAX, 0.28), CANDLES);
  const wick = new THREE.InstancedMesh(wickGeo, new THREE.MeshBasicMaterial({ color: WICK }), CANDLES);
  const fire = new THREE.InstancedMesh(flameOuterGeo, new THREE.MeshBasicMaterial({ color: FLAME_OUT, toneMapped: false }), CANDLES);
  const fireCore = new THREE.InstancedMesh(flameInnerGeo, new THREE.MeshBasicMaterial({ color: FLAME_IN, toneMapped: false }), CANDLES);
  wax.frustumCulled = wick.frustumCulled = fire.frustumCulled = fireCore.frustumCulled = false;
  root.add(wax, wick, fire, fireCore);
  const shines = Array.from({ length: CANDLES }, () => { const g = glowDot(0xff8424, 0.44); root.add(g); return g; });
  const { all: bats, time } = swarm();
  root.add(bats);

  /* ---------- How he moves: supernatural levitation, predatory glide & iconic horizontal Bite lunge ---------- */

  const [_s, _d, _o, _e, _q, _n] = Array.from({ length: 6 }, () => v3());
  const [q0, q1, q2, q3] = Array.from({ length: 4 }, () => new THREE.Quaternion());
  const [m0, m1, back] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()];
  const denTurn = new THREE.Quaternion();

  const arm = (n) => {
    const [a, b, c, k] = ['Arm', 'Fore', 'Paw', 'Fing'].map((p) => home[p + n]);
    const [o1, o2] = [b.clone().sub(a), c.clone().sub(b)];
    const [l1, l2] = [o1.length(), o2.length()];
    o1.normalize(); o2.normalize();
    const f0 = k.clone().sub(c).normalize();
    const n0 = v3().crossVectors(v3(0, 0, 1), f0).normalize();
    const z0 = v3().crossVectors(f0, n0).normalize();
    m0.makeBasis(f0, z0, n0);
    const rest = m0.clone().invert();
    const [top, mid, end] = [bones[`Arm${n}`], bones[`Fore${n}`], bones[`Paw${n}`]];
    return (at, way, flat, out) => {
      top.parent.updateWorldMatrix(true, false);
      top.parent.getWorldQuaternion(q0);
      q0.premultiply(denTurn);
      top.getWorldPosition(_s).applyMatrix4(back);
      _d.subVectors(at, _s);
      const far = clamp(_d.length(), 0.14, (l1 + l2) * 0.996);
      _d.normalize();
      const cos = clamp((l1 * l1 + far * far - l2 * l2) / (2 * l1 * far), -1, 1);
      _o.copy(out).addScaledVector(_d, -out.dot(_d)).normalize();
      _e.copy(_d).multiplyScalar(l1 * cos).addScaledVector(_o, l1 * Math.sqrt(1 - cos * cos));
      q1.setFromUnitVectors(o1, _q.copy(_e).normalize());
      q2.setFromUnitVectors(o2, _q.copy(_d).multiplyScalar(far).sub(_e).normalize());
      top.quaternion.copy(q0).invert().multiply(q1);
      mid.quaternion.copy(q1).invert().multiply(q2);
      _q.copy(way).normalize();
      _n.crossVectors(flat, _q).normalize();
      _o.crossVectors(_q, _n).normalize();
      m1.makeBasis(_q, _o, _n).multiply(rest);
      q3.setFromRotationMatrix(m1);
      end.quaternion.copy(q2).invert().multiply(q3);
    };
  };

  const arms = { L: arm('L'), R: arm('R') };
  const now = { coil: 0, lunge: 0, open: 0, drink: 0, guard: 0, run: 0, air: 0, lit: 1 };
  const spots = Array.from({ length: BATS }, (_, i) => {
    const q = (k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
    return { lag: (i / BATS) * 0.40, x: (q(1) - 0.5) * 1.75, y: 0.30 + q(2) * 3.0, z: (q(3) - 0.5) * 0.9, turn: q(4) * PI * 2, size: 0.64 + q(5) * 0.54, lean: (q(6) - 0.5) * 1.2, speed: 0.72 + q(7) * 0.68 };
  });
  const tangent = Array.from({ length: 6 }, (_, i) => {
    const a = ((i + 0.5) / 6) * PI * 2;
    return v3(Math.cos(a), 0, -Math.sin(a));
  });
  const dummy = new THREE.Object3D();
  const [at, way, flat, out, here, dest] = Array.from({ length: 6 }, () => v3());
  let last = 0;
  let after = 0;
  const curl = { L: 0, R: 0 };
  const tilt = new THREE.Quaternion();

  const update = (t, { jaw = 0, hit = 0, how = {} } = {}) => {
    const {
      pull: drawn = 0, blow = 0, which = 0, big = false, go = 0, rise = 1,
      wind = 0, flight = null, sip = 0, guard = 0, air = false, vy = 0, stun = 0, face = 1, still = false,
    } = how || {};
    const pull = wind ? 0 : drawn;
    const beat = still ? 0 : t;
    const dt = clamp(t - last, 0, 0.1);
    last = t;
    const soon = (k, want, fast) => {
      now[k] += (want - now[k]) * (still ? 1 : 1 - Math.exp(-dt * fast));
      return now[k];
    };

    flash(hit);
    // Two-stage Bite signature (concept top-right!): first predatory coil (0..0.42), then explosive horizontal flying lunge (0.42..1.0)!
    const wantCoil = wind > 0 ? clamp(wind / 0.42) * (1 - clamp((wind - 0.42) / 0.25)) : 0;
    const wantLunge = wind > 0.36 ? ease(clamp((wind - 0.36) / 0.38)) : 0;
    const coil = soon('coil', wantCoil, 26);
    const lunge = soon('lunge', wantLunge, 24);
    const drink = soon('drink', sip ? 1 : 0, 22);
    const shut = soon('guard', guard ? 1 : 0, 20);
    const run = soon('run', air ? 0 : go * (1 - blow) * (1 - lunge), 10);
    const fall = soon('air', air && !sip ? 1 : 0, 12);
    const sleep = clamp((0.72 - rise) / 0.3);
    const open = soon('open', rise < 1 && rise > 0.58 ? 1 : 0, rise < 1 ? 22 : 3.2);

    if (flight) after = 0.32; else after = Math.max(0, after - dt);
    den.visible = !flight && !(after > 0.26);
    const wake = after > 0 ? after / 0.32 : 0;

    const up = big ? pull * (1 - blow) : 0;
    const down = big ? blow : 0;
    const slash = big ? 0 : blow;
    const near = face > 0 ? 'L' : 'R';
    const side = which < 0 ? (near === 'L' ? 'R' : 'L') : near;
    const sgn = side === 'L' ? -1 : 1;
    const breath = Math.sin(beat * 1.45);
    const hover = Math.sin(beat * 1.25) * 0.042;
    const calm = clamp(1 - Math.max(up, down, slash, coil, lunge, drink, open, sleep, shut));

    // Levitating body: glides calmly ~0.10m above ground, pitches horizontally into the flying Bite lunge!
    bones.Body.position.set(
      Math.sin(beat * 0.75) * 0.022 * calm,
      home.Body.y + 0.09 + hover + up * 0.16 - down * 0.15 - coil * 0.14 + lunge * 0.22 + open * 0.12 - shut * 0.10 + drink * 0.12 + fall * 0.05,
      home.Body.z - pull * 0.14 * (1 - blow) + slash * (side === near ? 0.78 : 1.18) + down * 1.18 - coil * 0.14 + lunge * 0.42 + drink * 0.10,
    );
    bones.Body.rotation.set(
      0.06 + run * 0.24 - up * 0.16 + down * 0.30 + slash * 0.18 + coil * 0.18 + lunge * 0.92 - open * 0.10 + drink * 0.32 - stun * 0.26 + (air ? clamp(vy * 0.03, -0.2, 0.25) : 0),
      sgn * (pull * (big ? 0 : 0.22) * (1 - blow) - slash * 0.08),
      0,
    );
    bones.Spine.rotation.set(0.06 * calm + down * 0.18 + slash * 0.10 + coil * 0.18 - lunge * 0.14 + drink * 0.26 - open * 0.12 - up * 0.10, sgn * -slash * 0.05, 0);
    bones.Chest.rotation.set(0.05 * calm + coil * 0.14 - lunge * 0.24 + drink * 0.20 - open * 0.10 + breath * 0.015, sgn * (pull * (big ? 0 : 0.2) * (1 - blow) - slash * 0.10), 0);

    // Head: predatory downward brow gaze in idle; arches cleanly UP during horizontal Bite lunge so glowing eyes & open fangs lock onto the target!
    const bow = 0.14 * calm + coil * 0.26 - lunge * 0.46 + drink * 0.28 + sleep * 0.28 - open * 0.32 - slash * 0.12 - down * 0.28 - up * 0.10 - run * 0.14 - stun * 0.38;
    const look = Math.sin(beat * 0.52) * 0.09 * calm;
    bones.Neck.rotation.set(bow, look * 0.5, 0);
    bones.Head.rotation.set(bow * 0.48 + calm * 0.05 - lunge * 0.22, look + drink * 0.28 * (face > 0 ? 1 : -1) + sgn * slash * 0.18, Math.sin(beat * 0.42) * 0.05 * calm + drink * 0.30 + stun * 0.28);

    // Jaw opens dramatically in snarl/hiss on Bite coil, horizontal lunge, and feeding
    bones.Jaw.rotation.x = sleep > 0.5 ? 0 : 0.06 + jaw * 0.48 + coil * 0.26 + lunge * 0.52 + open * 0.22 + drink * (0.28 + Math.abs(Math.sin(beat * 15)) * 0.14);
    bones.Beard.rotation.set(-bow * 0.45 - run * 0.24 - lunge * 0.35 + Math.sin(beat * 1.9) * 0.04 - fall * clamp(vy * 0.05, -0.3, 0.5) - jaw * 0.18, 0, Math.sin(beat * 1.3) * 0.04 - sgn * slash * 0.18);

    // Flowing black hair streams dramatically BACKWARD in long undulating horizontal waves during Bite lunge!
    const lean = bones.Body.rotation.x + bones.Spine.rotation.x + bones.Chest.rotation.x;
    for (const [n, s] of [['L', -1], ['R', 1]]) {
      const lag = Math.sin(beat * 1.45 + s) * 0.04;
      bones[`Hair${n}`].rotation.set(-(bow * 1.1 + lean * 0.55) * 0.5 + run * 0.30 + lunge * 1.18 - fall * clamp(vy * 0.04, -0.2, 0.3) + lag, s * lunge * 0.24, s * (fall * clamp(vy * 0.05, 0, 0.4) + open * 0.22 + lunge * 0.26) - sgn * slash * 0.14);
      bones[`Hair${n}2`].rotation.set(-(bow * 1.0 + lean * 0.45) * 0.2 + run * 0.36 + lunge * 0.65 + lag * 1.4, 0, s * open * 0.24 - sgn * slash * 0.16);
    }
    bones.HairB.rotation.set(-bow * 1.0 + run * 0.40 + lunge * 1.28 + Math.sin(beat * 1.2) * 0.03, 0, 0);
    bones.HairB2.rotation.set(run * 0.45 + lunge * 0.58 + open * 0.32 + fall * 0.32 + Math.sin(beat * 2.6) * 0.07 * lunge, 0, Math.sin(beat * 1.1) * 0.05);

    // Articulated clawed arms & hands: wide commanding gothic poise in idle, reaching far ahead in horizontal Bite lunge!
    den.updateMatrixWorld(true);
    back.copy(den.matrixWorld).invert();
    den.getWorldQuaternion(denTurn).invert();

    for (const [n, s] of [['L', -1], ['R', 1]]) {
      const mine = s === sgn;
      const drift = Math.sin(beat * 1.35 + s * 1.1);
      // Iconic concept top-left idle: arms held wide & commanding with clawed hands raised asymmetrically like an ancient sorcerer!
      at.set(s * (0.76 + drift * 0.025), 1.16 + (s < 0 ? 0.10 : -0.05) + drift * 0.04, 0.34);
      way.set(s * 0.58, 0.32 + (s < 0 ? 0.16 : -0.08), 0.72);
      flat.set(s * 0.45, 0.78, -0.35);
      out.set(s * 0.88, -0.52, -0.45);
      // Subtle eerie independent finger curl rhythm
      let fist = 0.28 + Math.sin(beat * 2.1 + s * 1.3) * 0.14;

      const go2 = (k, x, y, z, wx, wy, wz, f = fist, fx = null) => {
        if (k < 0.002) return;
        at.lerp(here.set(x, y, z), k);
        way.lerp(here.set(wx, wy, wz), k);
        if (fx) flat.lerp(here.set(...fx), k);
        fist = mix(fist, f, k);
      };

      go2(run, s * 0.68, 1.06, 0.16, s * 0.18, -0.72, 0.55);
      go2(fall, s * 0.96, 1.40, 0.16, s * 0.72, -0.38, 0.28, 0.10);
      go2(shut, -s * 0.12, 1.32 + s * 0.05, 0.44, -s * 0.90, 0.32, 0.22, 0.32, [0, 0.3, 1]);
      // Stage 1 Bite Coil: pulls claws inward darkly before exploding forward
      go2(coil, -s * 0.10, 1.28 + s * 0.05, 0.42, -s * 0.72, 0.42, 0.25, 0.52, [0, 0.35, 1]);
      // Stage 2 Bite Horizontal Lunge (concept top-right!): BOTH pale clawed hands thrust fiercely forward, talons splayed!
      go2(lunge, s * 0.30, 1.04 + (s < 0 ? 0.08 : -0.06), 1.66, -s * 0.08, -0.14, 1.0, 0.12, [s * 0.55, 0.72, -0.2]);

      go2(big ? up : 0, s * 0.66, 2.24, 0.04, s * 0.16, 0.85, 0.45, 0.24, [s * 0.9, -0.2, 0.1]);
      go2(down, s * 0.26, 0.68, 2.22, -s * 0.05, -0.30, 0.95, 0.05, [s, 0.1, 0]);
      if (mine && !big) {
        const k = pull * (1 - blow);
        go2(k, s * 0.88, 1.88, -0.10, s * 0.22, 0.82, -0.28, 0.38, [s * 0.5, 0.2, 0.9]);
        go2(blow, -s * 0.02, 1.16 + Math.sin(blow * PI) * 0.34, (side === near ? 1.98 : 2.32), -s * 0.12, -0.14, 1, 0.04, [s * 0.7, 0.7, 0]);
      } else if (!big) {
        go2(slash, s * 0.72, 1.06, -0.14, s * 0.34, -0.46, -0.48);
      }
      go2(drink, s * 0.28, 1.18 + Math.sin(beat * 15 + s) * 0.018, 0.72, -s * 0.48, -0.52, 0.66, 0.76, [s * 0.5, 0.1, 0.85]);
      go2(sleep, -s * 0.16, 1.38, 0.38, -s * 0.72, 0.68, 0.10, 0.15, [0, 0, 1]);
      go2(open, s * 1.08, 1.76, 0.22, s * 0.64, 0.56, 0.42, 0.04, [s * 0.4, -0.5, 0.75]);
      go2(stun, s * 0.78, 1.54, 0.36, s * 0.52, 0.62, 0.42, 0.20);

      arms[n](at, way, flat, out);
      curl[n] += (fist - curl[n]) * (still ? 1 : 1 - Math.exp(-dt * 24));
      // Independent subtle finger/tip/thumb phase motion so his hands feel supernaturally alive
      const flexWave = Math.sin(beat * 2.8 + s * 1.6) * 0.16 * calm;
      const axis = here.set(0, 0, -s);
      bones[`Fing${n}`].quaternion.setFromAxisAngle(axis, clamp(curl[n] + flexWave, 0, 1) * 0.88);
      bones[`Tip${n}`].quaternion.setFromAxisAngle(axis, clamp(curl[n] - flexWave * 0.8, 0, 1) * 1.05);
      bones[`Thumb${n}`].quaternion.setFromAxisAngle(axis, clamp(curl[n] * 0.65 + flexWave * 0.7, 0, 1));

      // Colossal scalloped bat-wing cape: spread DRAMATICALLY wide in idle & open, billowing dramatically upward & backward on Bite lunge!
      const wingSpread = 0.24 * calm + Math.max(up, open, fall * 0.7, coil * 0.55) * 0.34;
      const lungeSweep = lunge * 0.52;
      bones[`Cape${n}`].quaternion.setFromEuler(dummy.rotation.set(
        run * 0.48 + lungeSweep + fall * clamp(vy * 0.06, -0.2, 0.5) + Math.sin(beat * 1.65 + s) * 0.055 - shut * 0.44 - drink * 0.48,
        (shut + drink) * -s * 0.46 + lunge * s * 0.34,
        s * (wingSpread + Math.sin(beat * 1.25 + s) * 0.045 + lunge * 0.22),
      ));
      bones[`Cape${n}2`].quaternion.setFromEuler(dummy.rotation.set(
        run * 0.42 + lunge * 0.35 + Math.sin(beat * 2.3 + s * 2) * (0.08 + lunge * 0.11) + fall * 0.30 - shut * 0.38,
        0,
        s * (wingSpread * 0.62 + lunge * 0.16 + Math.sin(beat * 1.8 + s) * 0.04),
      ));
    }
    bones.CapeC.rotation.set(run * 0.52 + lunge * 0.64 + Math.sin(beat * 1.5) * 0.05 + slash * 0.28 + down * 0.38 + fall * 0.35, 0, 0);
    bones.CapeC2.rotation.set(run * 0.48 + lunge * 0.38 + Math.sin(beat * 2.1 - 0.8) * (0.08 + lunge * 0.12) + open * 0.30 + fall * 0.30, 0, 0);

    // Flowing crimson velvet robe skirt: streams backward in horizontal S-curves during glide & Bite lunge!
    for (let i = 0; i < 6; i += 1) {
      const wave = Math.sin(beat * 1.9 - i * 1.05);
      const back2 = bones.Body.rotation.x;
      const q = bones[`Skirt${i}`].quaternion.setFromAxisAngle(tangent[i], -(wave * 0.042 + fall * 0.16 + up * 0.10 + open * 0.14 - coil * 0.05));
      q.premultiply(tilt.setFromAxisAngle(here.set(1, 0, 0), run * 0.34 + lunge * 0.46 + slash * 0.16 + down * 0.12 - back2 * (0.68 - lunge * 0.35)));
      bones[`Hem${i}`].quaternion.setFromAxisAngle(tangent[i], -(Math.sin(beat * 1.9 - i * 1.05 - 0.9) * (0.075 + lunge * 0.07) + fall * 0.20 + open * 0.10))
        .premultiply(tilt.setFromAxisAngle(here.set(1, 0, 0), run * 0.38 + lunge * 0.52 + slash * 0.14));
    }

    // Eyes intensify cleanly during coil, lunge, strike, and feeding (crisp glowing amber, never blowing out the face!)
    const lit = Math.max(coil, lunge, blow, open, drink);
    amber.color.setHex(0xffa820).lerp(dummy.userData.c ||= new THREE.Color(0xffe070), lit * 0.55).multiplyScalar(sleep > 0.4 ? 0.1 : 1);
    for (const g of glares) {
      g.visible = Boolean(den.visible && sleep < 0.4);
      g.material.opacity = 0.28 + breath * 0.04 + lit * 0.34;
      g.scale.setScalar(0.14 + lit * 0.10);
    }
    rubyGlint.visible = Boolean(den.visible && sleep < 0.5);
    rubyGlint.material.opacity = 0.24 + breath * 0.04 + lit * 0.22;

    // Floating melting candles flank cleanly OUTSIDE his bat-wing cape and arms (asymmetrical heights like concept art, zero overlap with body/arms, fading cleanly as he lunges into bats!)
    const burn = soon('lit', flight || sleep > 0.2 || lunge > 0.55 ? 0 : 1, flight || lunge > 0.55 ? 36 : 7);
    const CANDLE_SLOTS = [
      { sx: -1.48, y: 1.92, z: -0.22, ph: 0.2 },
      { sx: -1.92, y: 1.02, z: 0.24, ph: 1.8 },
      { sx: 1.46, y: 1.66, z: -0.18, ph: 3.3 },
      { sx: 1.84, y: 0.78, z: 0.28, ph: 4.9 },
    ];
    for (let i = 0; i < CANDLES; i += 1) {
      const slot = CANDLE_SLOTS[i];
      const swayX = Math.sin(beat * 0.55 + slot.ph) * 0.12;
      const bobY = Math.sin(beat * 1.15 + slot.ph * 1.3) * 0.09;
      const spread = 1 + open * 0.18 + (1 - burn) * 0.20;
      const cx = (slot.sx * spread + swayX) * (1 - coil * 0.08);
      const y = slot.y + bobY - sleep * 0.6;
      const z = slot.z + Math.cos(beat * 0.5 + slot.ph) * 0.14 - run * 0.12 - lunge * 0.45;
      const size = clamp(burn * 1.25) * (rise < 1 ? clamp(rise * 1.6) : 1) + 0.0001;

      dummy.position.set(cx, y, z);
      dummy.rotation.set(run * 0.18 + lunge * 0.22, 0, Math.sin(beat * 1.5 + i) * 0.05);
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
      wax.setMatrixAt(i, dummy.matrix);
      wick.setMatrixAt(i, dummy.matrix);

      const f = still ? 1 : 0.88 + Math.sin(t * 17 + i * 5) * 0.09 + Math.sin(t * 29 + i) * 0.05;
      dummy.position.set(cx, y + 0.125 * size, z);
      dummy.rotation.set(run * -0.5 - lunge * 0.4, 0, Math.sign(slot.sx) * coil * 0.65 + Math.sin(t * 9 + i) * 0.09);
      dummy.scale.set(size * f, size * (f + lit * 0.42), size * f);
      dummy.updateMatrix();
      fire.setMatrixAt(i, dummy.matrix);
      fireCore.setMatrixAt(i, dummy.matrix);

      shines[i].position.set(cx, y + 0.18 * size, z);
      shines[i].material.opacity = burn * (0.24 + f * 0.08);
      shines[i].scale.setScalar((0.44 + f * 0.10 + lit * 0.14) * clamp(size));
    }
    wax.instanceMatrix.needsUpdate = wick.instanceMatrix.needsUpdate = fire.instanceMatrix.needsUpdate = fireCore.instanceMatrix.needsUpdate = true;

    // Crimson-winged bats peel off behind his cape during Bite lunge, swarm along the flight arc, and disperse on arrival!
    time.value = still ? 0 : t;
    const preBats = Math.round(Math.max(coil * 8, lunge * 16));
    const many = flight ? BATS : wake > 0 ? BATS : preBats;
    bats.count = many;
    bats.visible = many > 0;
    if (many) {
      root.updateWorldMatrix(true, false);
      const size = root.matrixWorld.getMaxScaleOnAxis();
      const path = (k, v) => {
        const e = ease(clamp(k));
        return v.set(mix(flight.from[0], flight.to[0], e), mix(flight.from[1], flight.to[1], e) + flight.arc * 4 * k * (1 - k), flight.z);
      };
      if (!flight) dest.setFromMatrixPosition(root.matrixWorld);
      for (let i = 0; i < many; i += 1) {
        const q = spots[i];
        const turn = q.turn + beat * 4.6 * q.speed;
        let big2 = q.size;
        if (flight) {
          const k = clamp(flight.k * 1.42 - q.lag);
          path(k, here);
          const mid = Math.sin(k * PI);
          const rSwarm = mix(1, 0.62, mid);
          here.x += q.x * rSwarm + Math.cos(turn) * 0.3 * mid;
          here.y += mix(q.y, 1.5 + Math.sin(turn) * 0.55, mid * 0.8);
          here.z += q.z * rSwarm + Math.sin(turn) * 0.3;
        } else if (wake > 0) {
          const gone = 1 - wake;
          here.copy(dest);
          here.x += q.x * (1 + gone * 1.65) + Math.cos(turn) * 0.22;
          here.y += q.y + gone * (1.1 + q.speed);
          here.z += q.z * (1 + gone) + 0.4;
          big2 *= wake;
        } else {
          // Trail behind the lunging Vampire cape like the top-right concept!
          const trail = lunge > 0.15 ? 1 : 0;
          const rPre = (1.35 - coil * 0.25) * 1.25;
          here.copy(dest);
          if (trail) {
            here.x += -face * (1.2 + (i / Math.max(1, many)) * 2.1) + Math.cos(turn) * 0.35;
            here.y += 1.45 + (q.y - 1.5) * 0.55 + Math.sin(turn) * 0.28;
            here.z += q.z * 0.7;
          } else {
            here.x += Math.cos(turn) * rPre;
            here.y += q.y * 0.85 + 0.4;
            here.z += Math.sin(turn) * rPre * 0.75;
          }
          big2 *= clamp(Math.max(coil, lunge) * 1.8);
        }
        dummy.position.copy(here);
        dummy.rotation.set(-0.35 + q.lean * 0.4, Math.sin(turn) * 0.7, q.lean * 0.6 + Math.cos(turn) * 0.3);
        dummy.scale.setScalar((big2 * 0.62 * size) / 1.69);
        dummy.updateMatrix();
        bats.setMatrixAt(i, dummy.matrix);
      }
      bats.instanceMatrix.needsUpdate = true;
    }
  };
  return { root, bones: {}, mats: [], look: { update } };
}
