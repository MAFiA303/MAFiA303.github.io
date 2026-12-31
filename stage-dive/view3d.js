// Real 2.5D Three.js PBR renderer for Stage Dive:
// - Ori-inspired multi-depth 3D backlit Orphic forest, glowing arched spirit-gate, volumetric god-rays, and 3D drifting embers
// - Smash-crisp 3D concert stage with PBR walnut planks, glowing footlights, riveted steel edge end-caps, collapsing 3D planks & glowing fracture seams
// - 3D Marshall amp stacks with vibrating recessed speaker cones, 3D brushed-steel box-truss balconies & swinging overhead light rig with spring-dip bounce & volumetric cones
// - 3D J-curved wall-jump speaker towers with illuminated grip rails, 3D cheering crowd pit, 3D projectiles/parachutes/fire, real PCF soft shadows & ACES Filmic lighting
// - High-DPI 2D overlay for floating combat callouts & Smash-style off-screen recovery badges.

import * as THREE from './lib/three.module.js';
import { W, H, FLOOR, PIT, COL, COLS, FALLS, WARN, PIECE, FROM, TO, CUT, GEAR, PAW_WARN, SLIDE, edges, fallen, floors, walls, springs, venueLayout, rigAt } from './sim.js?v=16';
import { createFighters3D, TINT, PX, toWorldX, toWorldY, getPortrait3D, TOON_GRADIENT } from './fighters3d.js?v=30';
import { pictures, catPaw, GLOW, BEHIND, softDisc } from './bosses.js?v=8';
import { drawCues } from './power-cues.js?v=8';
import { createGear } from './gear3d.js?v=1';
import { mapleLeaf } from './moose.js?v=3';
import { createAdiFans } from './geese.js?v=1';
import { createJassminFans } from './salon.js?v=1';
import { chili, chiliLook } from './jassmin.js?v=1';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';

export { TINT };

const TINT_HEX = { saad: 0x35e0c0, sharkas: 0xff9234, clem: 0xe64878, adi: 0xd4e83a, jassmin: 0xff6f5e };
const SPOT = { adi: 0xd6e4ff, jassmin: 0xffe6dc }; // ball yellow turns skin green, pepper red turns it raw
const TALL = { adi: 1.45, jassmin: 1.4 }; // how far a boss reaches above a fighter
const LASTING = { pedal: 'Heavy hits', string: 'Triple shots', coffee: 'Double coffee', merch: 'New fans', star: 'Boss ready!' };
const rand = (a, b) => a + Math.random() * (b - a);
const pickOne = (l) => l[Math.floor(Math.random() * l.length)];

// Deterministic seeded PRNG (Mulberry32) for procedural 3D venues
function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 5 Procedural 3D Venue Biomes inspired by Ori + Kvlt worlds!
const VENUE_BIOMES = [
  {
    id: 'forest', name: 'Orphic Spirit Forest',
    sky: ['#04090d', '#0a1c22', '#13312e', '#0c1c1a', '#040709'],
    bgHex: 0x060d10, fogHex: 0x071316, fogDensity: 0.0155,
    hemiTop: 0x6da0b0, hemiBot: 0x16100c, gateHex: 0xffb44c,
    portalCore: [1.0, 0.92, 0.72], portalWarm: [0.92, 0.56, 0.16], portalMist: [0.10, 0.48, 0.44],
    deckTint: 0xffffff, railCol: 0xf4c868, railEmis: 0xd48e24,
    pColA: 0xffd67a, pColB: 0x52f2d2, pDir: 1,
  },
  {
    id: 'volcano', name: 'Volcano Doom Cavern',
    sky: ['#0b0405', '#1d0808', '#3c120a', '#240b08', '#090304'],
    bgHex: 0x0d0405, fogHex: 0x190707, fogDensity: 0.0165,
    hemiTop: 0xc27058, hemiBot: 0x260c06, gateHex: 0xff5a18,
    portalCore: [1.0, 0.88, 0.42], portalWarm: [1.0, 0.30, 0.06], portalMist: [0.58, 0.10, 0.08],
    deckTint: 0xb29086, railCol: 0xff9238, railEmis: 0xe64810,
    pColA: 0xff7828, pColB: 0xffd250, pDir: 1.45,
  },
  {
    id: 'valhalla', name: 'Valhalla Fjord Hall',
    sky: ['#040814', '#08172b', '#0d2e3d', '#0b202b', '#040910'],
    bgHex: 0x050b16, fogHex: 0x081524, fogDensity: 0.0150,
    hemiTop: 0x7cb8e0, hemiBot: 0x141d28, gateHex: 0x42f0d4,
    portalCore: [0.85, 1.0, 0.96], portalWarm: [0.16, 0.88, 0.72], portalMist: [0.14, 0.34, 0.78],
    deckTint: 0xc8d8e4, railCol: 0x7ef2e2, railEmis: 0x18a69e,
    pColA: 0xd8f4ff, pColB: 0x52f5d8, pDir: -0.75, // Gently falling northern snow!
  },
  {
    id: 'cathedral', name: 'Blood Moon Cathedral',
    sky: ['#090410', '#180924', '#2c0d28', '#17081a', '#07030b'],
    bgHex: 0x0a0410, fogHex: 0x14081c, fogDensity: 0.0160,
    hemiTop: 0xaa7cc4, hemiBot: 0x1e0e1c, gateHex: 0xff366e,
    portalCore: [1.0, 0.84, 0.90], portalWarm: [0.96, 0.16, 0.42], portalMist: [0.40, 0.10, 0.56],
    deckTint: 0xc2b2c8, railCol: 0xff9ec2, railEmis: 0xc4225a,
    pColA: 0xff629a, pColB: 0xd8a8ff, pDir: 0.65,
  },
  {
    id: 'cosmic', name: 'Cosmic Mafium Nebula',
    sky: ['#04030c', '#0b0824', '#1a0b34', '#0d0720', '#03020a'],
    bgHex: 0x05030e, fogHex: 0x0a061c, fogDensity: 0.0135,
    hemiTop: 0x9e82e8, hemiBot: 0x160e2a, gateHex: 0xd832ff,
    portalCore: [0.92, 0.96, 1.0], portalWarm: [0.92, 0.18, 0.72], portalMist: [0.16, 0.62, 0.96],
    deckTint: 0xb6c2dc, railCol: 0x62f2ff, railEmis: 0x9e24e0,
    pColA: 0xff4ad2, pColB: 0x4ef6ff, pDir: 0.35,
  },
];

export function describeVenue(seed = 1) {
  const s = (seed >>> 0) || 1;
  const biome = VENUE_BIOMES[Math.floor(s / 6) % VENUE_BIOMES.length];
  const layout = venueLayout({ venue: s }).name;
  return `${biome.name} · ${layout}`;
}

// Authentic Kvlt Following crowd shouts for Saad's goths, Adam's mums/dead/trees/cats & Clem's dark artists!
const SAAD_CRIES = ['SAAAAAD!', 'MARRY ME, LEFTY!', 'THE SKULL OCTOPUS RISES!', 'MY EYELINER!', 'SIGN MY COFFIN!', 'FRESH HAIR DYE!', 'FASTER, SAAD!', '96 NOTES IN ONE BAR!'];
const ADAM_CRIES = ['HAVE YOU EATEN?', 'THAT’S MY BABY!', 'ALL HAIL MEGATRON OF CATS!', 'FLYING KITTENS!', 'THE FOREST MOVES!', 'THE CATS SING BACKING!', 'THE HAT GETS A SOLO!', 'THE DEAD BUY MERCH!', 'MEOW!'];
const CLEM_CRIES = ['ONE MORE NOTE!', 'MY GLASS SHATTERED!', 'ART IS PAIN!', 'CLEEEEEEM!', 'FRAMED IT!', 'THE PAIN CANVAS AWAKENS!', 'EVERY DOG HEARD THAT!', 'MASTERPIECE!'];
const ADI_CRIES = ['SORRY!', 'HONK!', 'NEW PERSONAL BEST!', 'STILL WARMING UP!', 'FORTY LOVE!', 'NICE SERVE, EH?', 'DID YOU STRETCH?', 'HE RAN HERE!'];
const ADI_SAVE = ['SECOND WIND!', 'WALK IT OFF!', 'WATER STATION!', 'HONK!'];
const ADI_CARRY = ['OUT!', 'SORRY, EH!', 'WRONG LANE!'];
const SAAD_SAVE = ['HE LOOKED AT ME!', 'SAAAAAD!', 'BACK ON STAGE, LEFTY!', 'MY EYELINER!'];
const ADAM_SAVE = ['THAT’S MY BABY!', 'HAVE YOU EATEN?', 'FOLLOW THE LANTERN!', 'THE HAT IS SAFE!'];
const CLEM_SAVE = ['DON’T DROP THE MASTERPIECE!', 'CLEEEEEEM!', 'HOLD THAT NOTE!', 'MY WINE GLASS!'];
const SAAD_CARRY = ['SIGN MY COFFIN!', 'KEEP HIM!', 'WRONG HAT!'];
const ADAM_CARRY = ['WASH THAT SHIRT!', 'ELBOWS IN, DARLING!', '60 MISSING FROM CEMETERY!'];
const CLEM_CARRY = ['DERIVATIVE!', 'NEEDS MORE DARKNESS!', 'WRONG GALLERY!'];
const JASSMIN_CRIES = ['JASSMIIIIN!', 'TOO HOT!', 'PAINT ME NEXT!', 'MINE ARE STILL WET!', 'FEED THE CAT!', 'MORE PEPPERS!', 'RED, PLEASE!', 'WHOSE CAT IS THAT?'];
const JASSMIN_SAVE = ['MIND THE NAILS!', 'JASSMIIIIN!', 'NINE LIVES!', 'NOT ON THE FLOOR!'];
const JASSMIN_CARRY = ['NO APPOINTMENT!', 'NEXT, PLEASE!', 'MILK, NOT WATER!'];
// What each side of the pit shouts, and in which colour. boss: over the stage. rise: from the pit.
const PIT_TALK = {
  saad: { tone: '#ff8ab8', cries: SAAD_CRIES, save: SAAD_SAVE, carry: SAAD_CARRY, merch: 'FREE SHIRT! (€45)', boss: 'THE SKULL OCTOPUS!', rise: 'THE SKULL OCTOPUS RISES!' },
  sharkas: { tone: '#ffd878', cries: ADAM_CRIES, save: ADAM_SAVE, carry: ADAM_CARRY, merch: 'THE DEAD BUY MERCH!', boss: 'MEGATRON OF CATS!', rise: 'ALL HAIL MEGATRON OF CATS!' },
  clem: { tone: '#ff6a98', cries: CLEM_CRIES, save: CLEM_SAVE, carry: CLEM_CARRY, merch: 'SIGNED PRINT! (€80)', boss: 'THE PAIN CANVAS!', rise: 'ART IS PAIN!' },
  adi: { tone: '#dff06a', cries: ADI_CRIES, save: ADI_SAVE, carry: ADI_CARRY, merch: 'FREE HEADBAND! (€15)', boss: 'THE MOOSE!', rise: 'SORRY IN ADVANCE!' },
  jassmin: { tone: '#ff9a86', cries: JASSMIN_CRIES, save: JASSMIN_SAVE, carry: JASSMIN_CARRY, merch: 'FREE MANICURE! (€35)', boss: 'THE STREET CAT!', rise: 'IT FOLLOWED HER HOME!' },
};

function makeCanvasTex(w, h, paint, repeatX = 1, repeatY = 1, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

// Procedural weathered walnut concert-stage wood planks (albedo + bump)
function makeWoodTextures() {
  const albedo = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5c452d';
    g.fillRect(0, 0, w, h);
    const tones = ['#6c5237', '#58412a', '#654c33', '#4e3924'];
    for (let i = 0; i < 4; i += 1) {
      const y = i * 64;
      g.fillStyle = tones[i];
      g.fillRect(0, y, w, 62);
      // Wood grain streaks
      for (let k = 0; k < 28; k += 1) {
        g.fillStyle = k % 2 ? 'rgba(255,228,186,0.06)' : 'rgba(18,10,5,0.14)';
        g.fillRect(0, y + (k * 2.2) % 60, w, 1.5);
      }
      // Plank seam
      g.fillStyle = '#1b120a';
      g.fillRect(0, y + 61, w, 3);
      g.fillRect(((i * 97 + 40) % 210), y, 3, 62);
    }
  }, 1, 1, true);

  const bump = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i += 1) {
      const y = i * 64;
      for (let k = 0; k < 24; k += 1) {
        g.fillStyle = k % 2 ? '#989898' : '#686868';
        g.fillRect(0, y + (k * 2.5) % 60, w, 1.5);
      }
      g.fillStyle = '#202020';
      g.fillRect(0, y + 61, w, 3);
    }
  }, 1, 1, false);
  return { albedo, bump };
}

// Woven speaker cabinet grill texture
function makeGrillTex() {
  return makeCanvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#14171c';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.08)';
    g.lineWidth = 2;
    for (let i = -h; i < w + h; i += 8) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke();
      g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke();
    }
  }, 3, 2, true);
}

// Procedural organic emerald hair-dye paint splatter & front-edge drip textures matching Saad's Kvlt green hair!
function makeDyeSplatTex() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.translate(128, 128);
  const drawBlob = (scale, fill) => {
    g.fillStyle = fill;
    g.beginPath();
    const lobes = 14;
    for (let i = 0; i <= lobes * 6; i += 1) {
      const a = (i / (lobes * 6)) * Math.PI * 2;
      const r = (66 + Math.sin(a * 5 + 0.6) * 18 + Math.cos(a * 9 - 1.1) * 12 + Math.sin(a * 13) * 7) * scale;
      const x = Math.cos(a) * r; const y = Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
  };
  drawBlob(1.06, 'rgba(6, 56, 36, 0.92)');
  drawBlob(0.95, '#109c64');
  drawBlob(0.64, '#18cf82');
  g.fillStyle = 'rgba(145, 255, 208, 0.42)';
  g.beginPath(); g.ellipse(-18, -22, 16, 8, -0.5, 0, Math.PI * 2); g.fill();
  const drops = [
    [94, -18, 11], [-88, 34, 9], [42, 96, 10], [-58, -82, 8], [86, 56, 7],
    [-98, -28, 6], [16, -102, 7], [-22, 104, 6], [108, 14, 5], [-78, 78, 5],
  ];
  for (const [dx, dy, dr] of drops) {
    g.fillStyle = '#085c3b';
    g.beginPath(); g.arc(dx, dy, dr * 1.18, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#14ba76';
    g.beginPath(); g.arc(dx, dy, dr, 0, Math.PI * 2); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDyeDripTex() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  // Sleek wavy paint lip + organic tapered teardrops running down the platform edge
  const drawCurtain = (pad, fill) => {
    g.fillStyle = fill;
    g.beginPath();
    g.moveTo(14 - pad, 4);
    g.lineTo(114 + pad, 4);
    g.quadraticCurveTo(116 + pad, 16 + pad, 104 + pad, 17 + pad);
    const tips = [[96, 72, 6.5], [75, 48, 5.5], [56, 98, 7.5], [34, 62, 6.0]];
    for (const [tx, ty, tr] of tips) {
      g.lineTo(tx + tr + pad, 18);
      g.quadraticCurveTo(tx + tr * 0.72 + pad, ty * 0.65, tx + tr * 0.92 + pad, ty - tr);
      g.arc(tx, ty - tr, tr * 0.92 + pad, 0, Math.PI);
      g.quadraticCurveTo(tx - tr * 0.72 - pad, ty * 0.65, tx - tr - pad, 18);
    }
    g.quadraticCurveTo(14 - pad, 16 + pad, 14 - pad, 4);
    g.closePath();
    g.fill();
  };
  drawCurtain(2.2, 'rgba(6, 56, 36, 0.90)');
  drawCurtain(0, '#12ad6e');
  // Wet glossy droplet highlights
  g.fillStyle = 'rgba(155, 255, 212, 0.50)';
  for (const [tx, ty, tr] of [[96, 72, 6.5], [75, 48, 5.5], [56, 98, 7.5], [34, 62, 6.0]]) {
    g.beginPath(); g.ellipse(tx - 1.2, ty - tr - 1, tr * 0.28, tr * 0.45, 0, 0, Math.PI * 2); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Soft radial glow sprite for Ori embers & sparks
const makeGlowSprite = () => softDisc([[0, [255, 255, 255, 255]], [0.28, [255, 236, 180, 184]], [0.65, [255, 180, 80, 46]], [1, [0, 0, 0, 0]]]);

// Glowing Orphic emblem texture for center stage medallion & background moon
function makeOrphicEmblemTex(darkBg = true) {
  return makeCanvasTex(256, 256, (g, w, h) => {
    if (darkBg) {
      const bg = g.createRadialGradient(128, 128, 12, 128, 128, 124);
      bg.addColorStop(0, '#2a2013');
      bg.addColorStop(0.78, '#140f09');
      bg.addColorStop(1, '#080604');
      g.fillStyle = bg;
      g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
      g.lineWidth = 8; g.strokeStyle = '#d4a34a'; g.stroke();
    }
    // Orphic broken ring + vertical light blade
    g.strokeStyle = '#ffebb4';
    g.lineWidth = 14;
    g.lineCap = 'round';
    g.beginPath(); g.arc(128, 128, 72, -Math.PI * 0.42, Math.PI * 0.08); g.stroke();
    g.beginPath(); g.arc(128, 128, 72, Math.PI * 0.22, Math.PI * 0.78); g.stroke();
    g.beginPath(); g.arc(128, 128, 72, Math.PI * 0.92, Math.PI * 1.42); g.stroke();
    g.fillStyle = '#fff5d4';
    g.beginPath();
    g.moveTo(128, 24); g.quadraticCurveTo(144, 128, 128, 232); g.quadraticCurveTo(112, 128, 128, 24);
    g.closePath(); g.fill();
  }, 1, 1, true);
}

// Build a real 3D 4-rail brushed-steel concert box-truss platform recessed cleanly behind fighters (z = -0.35),
// with a sleek illuminated landing shelf extending forward to z = +0.58 ONLY at y = 0, and spotlight cones strictly behind!
function buildBoxTruss(widthWorld, isRig, mats) {
  const grp = new THREE.Group();
  const h = 0.38;
  const d = 0.68;
  const barR = 0.036;

  // Illuminated beveled top landing rail flush at exact y=0.0, extending cleanly under foreground fighters (z = +0.44)!
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(widthWorld + 0.12, 0.09, 1.12), mats.goldRail);
  topRail.position.set(0, -0.045, 0.18);
  topRail.castShadow = true;
  topRail.receiveShadow = true;
  grp.add(topRail);

  // 4 longitudinal brushed-steel chord tubes recessed strictly behind fighters
  const tubeGeo = new THREE.CylinderGeometry(barR, barR, widthWorld, 8);
  tubeGeo.rotateZ(Math.PI * 0.5);
  for (const sy of [-0.10, -h]) {
    for (const sz of [-d * 0.42 - 0.24, d * 0.42 - 0.24]) {
      const m = new THREE.Mesh(tubeGeo, mats.steel);
      m.position.set(0, sy, sz);
      m.castShadow = true;
      grp.add(m);
    }
  }

  // Diagonal zigzag steel lattice struts on front & back faces of recessed truss
  const bays = Math.max(4, Math.round(widthWorld / 0.46));
  const bayW = widthWorld / bays;
  const diagLen = Math.hypot(bayW, h - 0.10);
  const diagAng = Math.atan2(h - 0.10, bayW);
  const strutGeo = new THREE.CylinderGeometry(0.022, 0.022, diagLen, 6);
  strutGeo.rotateZ(Math.PI * 0.5);

  for (const sz of [-d * 0.42 - 0.24, d * 0.42 - 0.24]) {
    for (let i = 0; i < bays; i += 1) {
      const x = -widthWorld * 0.5 + (i + 0.5) * bayW;
      const m = new THREE.Mesh(strutGeo, mats.steelDark);
      m.position.set(x, -(h + 0.10) * 0.5, sz);
      m.rotation.z = i % 2 === 0 ? diagAng : -diagAng;
      grp.add(m);
    }
  }

  // Hanging 3D PAR-can stage spotlights & subtle volumetric cones kept strictly BEHIND fighters (z = -0.82, never washing over faces!)
  const lampXs = isRig ? [-widthWorld * 0.30, 0, widthWorld * 0.30] : [-widthWorld * 0.24, widthWorld * 0.24];
  const coneGeo = new THREE.ConeGeometry(isRig ? 0.92 : 0.72, isRig ? 3.8 : 2.9, 14, 1, true);
  coneGeo.translate(0, isRig ? -1.9 : -1.45, 0);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xffe4a0,
    transparent: true,
    opacity: isRig ? 0.045 : 0.036,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  for (const lx of lampXs) {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.22, 10), mats.darkMetal);
    can.position.set(lx, -h - 0.11, -0.58);
    grp.add(can);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.04, 10), mats.lampEmissive);
    lens.position.set(lx, -h - 0.22, -0.58);
    grp.add(lens);
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(lx, -h - 0.23, -0.82);
    grp.add(cone);
  }

  // Suspension steel cables running straight up into ceiling (extra long so vertical elevators stay rigged cleanly!)
  const cableGeo = new THREE.CylinderGeometry(0.020, 0.020, 16, 6);
  const cables = [];
  for (const sx of [-widthWorld * 0.42, widthWorld * 0.42]) {
    const cb = new THREE.Mesh(cableGeo, mats.steelDark);
    cb.position.set(sx, 8.0, -0.24);
    grp.add(cb);
    cables.push(cb);
  }
  grp.userData.cables = cables;
  return grp;
}

// Build a glowing 3D Bass-Drop Subwoofer Bounce Pad (pneumatic metallic base + glowing cyan-gold spring membrane!)
function buildBouncePad(wWorld, mats) {
  const grp = new THREE.Group();
  const r = Math.max(0.55, wWorld * 0.46);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.04, r * 1.12, 0.11, 20), mats.darkMetal);
  base.position.set(0, 0.055, 0.44);
  base.receiveShadow = true;
  grp.add(base);

  const springGrp = new THREE.Group();
  springGrp.position.set(0, 0.11, 0.44);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.90, 0.065, 8, 24).rotateX(Math.PI * 0.5), mats.goldRail);
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.78, r * 0.78, 0.05, 18),
    new THREE.MeshBasicMaterial({ color: 0x38f2d4, toneMapped: false }),
  );
  const inner = new THREE.Mesh(
    new THREE.TorusGeometry(r * 0.45, 0.04, 6, 18).rotateX(Math.PI * 0.5),
    new THREE.MeshBasicMaterial({ color: 0xfff5c0, toneMapped: false }),
  );
  inner.position.y = 0.03;
  springGrp.add(rim, core, inner);
  grp.add(springGrp);
  grp.userData.springGrp = springGrp;
  return grp;
}

// Build a real 3D Marshall-style dual-cab amp stack recessed CLEANLY BEHIND fighters (cabZ = -1.42 -> front at -0.90,
// ZERO overlap with foreground fighters at z = +0.44!) with a sleek cantilevered gold top landing deck at y = hWorld!
function buildAmpStack(wWorld, hWorld, mats) {
  const grp = new THREE.Group();
  const d = 1.05;
  const cabZ = -1.42;

  // Main textured black tolex cabinet (strictly behind combat plane)
  const cab = new THREE.Mesh(new THREE.BoxGeometry(wWorld, hWorld - 0.10, d), mats.tolex);
  cab.position.set(0, (hWorld - 0.10) * 0.5, cabZ);
  cab.castShadow = true;
  cab.receiveShadow = true;
  grp.add(cab);

  // Recessed woven speaker grill front face
  const grill = new THREE.Mesh(new THREE.BoxGeometry(wWorld - 0.24, Math.max(0.4, hWorld - 0.48), 0.06), mats.grill);
  grill.position.set(0, (hWorld - 0.34) * 0.5, cabZ + d * 0.5 + 0.01);
  grp.add(grill);

  // 8 recessed 3D concave speaker cones (2 rows of 4) that pulse outward on heavy hits!
  const cones = [];
  const coneGeo = new THREE.CylinderGeometry(0.22, 0.085, 0.11, 14, 1, true);
  coneGeo.rotateX(Math.PI * 0.5);
  const capGeo = new THREE.SphereGeometry(0.08, 10, 8);
  const baseConeZ = cabZ + d * 0.5 + 0.04;
  for (const ry of [hWorld * 0.28, hWorld * 0.60]) {
    for (let k = 0; k < 4; k += 1) {
      const cx = -wWorld * 0.36 + k * (wWorld * 0.24);
      const coneGrp = new THREE.Group();
      coneGrp.position.set(cx, ry, baseConeZ);
      const cone = new THREE.Mesh(coneGeo, mats.speakerCone);
      const cap = new THREE.Mesh(capGeo, mats.darkMetal);
      cap.scale.set(1, 1, 0.45);
      cap.position.z = -0.02;
      const ringM = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.020, 8, 16), mats.steelDark);
      coneGrp.add(cone, cap, ringM);
      grp.add(coneGrp);
      cones.push(coneGrp);
    }
  }

  // Warm brass vacuum-tube amp control strip + knobs + glowing red power jewel LED!
  const panel = new THREE.Mesh(new THREE.BoxGeometry(wWorld - 0.22, 0.22, 0.08), mats.brass);
  panel.position.set(0, hWorld - 0.24, cabZ + d * 0.5 + 0.02);
  grp.add(panel);
  const knobGeo = new THREE.CylinderGeometry(0.034, 0.040, 0.06, 10);
  knobGeo.rotateX(Math.PI * 0.5);
  for (let k = 0; k < 6; k += 1) {
    const kb = new THREE.Mesh(knobGeo, mats.goldRail);
    kb.position.set(-wWorld * 0.36 + k * (wWorld * 0.12), hWorld - 0.24, cabZ + d * 0.5 + 0.06);
    grp.add(kb);
  }
  const jewel = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), mats.redLed);
  jewel.position.set(wWorld * 0.38, hWorld - 0.24, cabZ + d * 0.5 + 0.06);
  grp.add(jewel);

  // Sleek cantilevered upper riser landing deck flush at exact y = hWorld extending cleanly under foreground fighters!
  const deckDepth = 2.52; // spans z = -1.90 to z = +0.62
  const deckCenterZ = -0.64;
  const lip = new THREE.Mesh(new THREE.BoxGeometry(wWorld + 0.10, 0.10, deckDepth), mats.goldRail);
  lip.position.set(0, hWorld - 0.05, deckCenterZ);
  lip.castShadow = true;
  lip.receiveShadow = true;
  grp.add(lip);

  // Steel underside truss brackets supporting the cantilevered lip cleanly above fighter head-height!
  const brGeo = new THREE.BoxGeometry(0.10, 0.10, 1.05);
  for (const bx of [-wWorld * 0.42, wWorld * 0.42]) {
    const br = new THREE.Mesh(brGeo, mats.steelDark);
    br.position.set(bx, hWorld - 0.14, -0.36);
    grp.add(br);
  }

  grp.userData.cones = cones;
  grp.userData.baseConeZ = baseConeZ;
  return grp;
}

// Build a real 3D J-curved concert line-array speaker tower with a STANDABLE illuminated top landing cap
// flush at exact y=0.0, plus glowing vertical wall-jump grip rails on both sides!
function buildWallTower(leftSide, wWorld, hWorld, mats) {
  const grp = new THREE.Group();

  // Illuminated flat beveled top landing deck flush at exact y = 0.0 (players can jump & stand solidly on top!)
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(wWorld + 0.14, 0.11, 1.04), mats.goldRail);
  topCap.position.set(0, -0.055, 0);
  topCap.castShadow = true;
  topCap.receiveShadow = true;
  grp.add(topCap);

  const count = Math.max(6, Math.round((hWorld - 0.16) / 0.50));
  const stepY = (hWorld - 0.18) / count;
  for (let i = 0; i < count; i += 1) {
    const f = i / Math.max(1, count - 1);
    const curveX = (f * f) * 0.14 * (leftSide ? 1 : -1);
    const y = -0.14 - (i + 0.5) * stepY;
    const box = new THREE.Mesh(new THREE.BoxGeometry(wWorld, stepY * 0.86, 0.94), mats.tolex);
    box.position.set(curveX, y, 0);
    box.rotation.z = f * 0.12 * (leftSide ? 1 : -1);
    box.castShadow = true;
    box.receiveShadow = true;
    grp.add(box);

    const grill = new THREE.Mesh(new THREE.BoxGeometry(wWorld + 0.02, stepY * 0.62, 0.78), mats.grill);
    grill.position.set(curveX, y, 0);
    grp.add(grill);

    const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.08), i % 3 === 0 ? mats.goldRail : mats.cyanLed);
    led.position.set(curveX + (leftSide ? wWorld * 0.48 : -wWorld * 0.48), y, 0.40);
    grp.add(led);
  }

  // Illuminated brushed-steel + gold vertical wall-cling grip rails on BOTH solid climbable edges!
  const railH = Math.max(1.0, hWorld - 0.24);
  for (const [sx, primary] of [[leftSide ? wWorld * 0.52 : -wWorld * 0.52, true], [leftSide ? -wWorld * 0.52 : wWorld * 0.52, false]]) {
    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(primary ? 0.045 : 0.032, primary ? 0.045 : 0.032, railH, 8),
      primary ? mats.goldRail : mats.steel,
    );
    bar.position.set(sx, -0.12 - railH * 0.5, 0.22);
    grp.add(bar);
  }

  // Suspension steel cables to rafters
  const cbGeo = new THREE.CylinderGeometry(0.022, 0.022, 11, 6);
  for (const sx of [-wWorld * 0.34, wWorld * 0.34]) {
    const cb = new THREE.Mesh(cbGeo, mats.steelDark);
    cb.position.set(sx, 5.5, 0);
    grp.add(cb);
  }
  return grp;
}

// Procedurally build 1 of 5 rich 3D venues deterministically from s.venue!
function buildProceduralVenue(venueSeed, glowTex) {
  const s = (venueSeed >>> 0) || 1;
  const biome = VENUE_BIOMES[Math.floor(s / 6) % VENUE_BIOMES.length];
  const rng = makeRng(s * 2654435761);
  const env = new THREE.Group();

  // Giant curved twilight/biome sky cyclorama backdrop far behind everything
  const skyTex = makeCanvasTex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, biome.sky[0]);
    gr.addColorStop(0.35, biome.sky[1]);
    gr.addColorStop(0.68, biome.sky[2]);
    gr.addColorStop(0.88, biome.sky[3]);
    gr.addColorStop(1, biome.sky[4]);
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    if (biome.id === 'cosmic' || biome.id === 'valhalla') {
      const nStars = biome.id === 'cosmic' ? 180 : 90;
      for (let i = 0; i < nStars; i += 1) {
        g.fillStyle = `rgba(255,255,255,${0.25 + rng() * 0.7})`;
        const r = 0.8 + rng() * 1.8;
        g.beginPath(); g.arc(rng() * w, rng() * h * 0.78, r, 0, Math.PI * 2); g.fill();
      }
    }
  }, 1, 1, true);
  const skyPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 75),
    new THREE.MeshBasicMaterial({ map: skyTex, fog: false, depthWrite: false }),
  );
  skyPlane.position.set(0, 10, -48);
  env.add(skyPlane);

  // Radiant Custom-GLSL Smooth Volumetric Biome Portal Archway pushed cleanly back (Z = -24) with balanced depth glow so fighters pop!
  const gateGroup = new THREE.Group();
  gateGroup.position.set((rng() - 0.5) * 1.6, -1.8, -24);

  const portalMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uDim: { value: 0 },
      uCore: { value: new THREE.Vector3(...biome.portalCore) },
      uWarm: { value: new THREE.Vector3(...biome.portalWarm) },
      uMist: { value: new THREE.Vector3(...biome.portalMist) },
      uMode: { value: biome.id === 'valhalla' ? 1.0 : (biome.id === 'cosmic' ? 2.0 : 0.0) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uDim;
      uniform vec3 uCore;
      uniform vec3 uWarm;
      uniform vec3 uMist;
      uniform float uMode;
      void main() {
        vec2 p = (vUv - vec2(0.5, 0.28)) * vec2(2.35, 1.48);
        float archPinch = mix(1.0, 1.55, smoothstep(0.15, 0.92, vUv.y));
        float wave = uMode > 0.5 && uMode < 1.5 ? sin(vUv.x * 12.0 + uTime * 1.3) * 0.14 : 0.0;
        float d = length(vec2((p.x + wave) * archPinch, max(0.0, p.y - 0.08) * 0.92));
        if (uMode > 1.5) {
          // Circular glowing Cosmic Nebula & Ringed Planet halo!
          d = length((vUv - vec2(0.5, 0.52)) * vec2(2.1, 2.1));
        }
        float bottomFade = smoothstep(0.0, 0.18, vUv.y);
        float pulse = 1.0 + 0.05 * sin(uTime * 1.5 + vUv.y * 3.5);

        float core = exp(-d * d * 8.0) * 0.66;
        float warm = exp(-d * d * 2.7) * 0.70;
        float mist = exp(-d * d * 0.92) * 0.46;

        vec3 col = uCore * core + uWarm * warm + uMist * mist;
        float alpha = clamp((core + warm * 0.80 + mist * 0.65) * bottomFade * pulse, 0.0, 0.56);
        alpha *= (1.0 - uDim * 0.88);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const portalQuad = new THREE.Mesh(new THREE.PlaneGeometry(25, 22), portalMat);
  portalQuad.position.set(0, 8.2, 0.4);
  gateGroup.add(portalQuad);

  // Soft volumetric god-rays fanning subtly from the portal
  const rayMat = new THREE.MeshBasicMaterial({
    map: glowTex, color: biome.gateHex, transparent: true, opacity: 0.045, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, fog: false,
  });
  for (let i = -2; i <= 2; i += 1) {
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 22), rayMat);
    ray.position.set(i * 2.6, 8.2, 2.2 + Math.abs(i) * 0.5);
    ray.rotation.z = -i * 0.22;
    gateGroup.add(ray);
  }

  // Biome-specific monumental center architectural frame + procedural multi-depth structures!
  const nearMat = new THREE.MeshStandardMaterial({
    color: biome.id === 'volcano' ? 0x1b0e0e : (biome.id === 'valhalla' ? 0x101c28 : (biome.id === 'cathedral' ? 0x170e20 : (biome.id === 'cosmic' ? 0x15112c : 0x091618))),
    roughness: 0.86, metalness: biome.id === 'cosmic' ? 0.35 : 0.08,
  });
  const farMat = new THREE.MeshStandardMaterial({
    color: biome.id === 'volcano' ? 0x261210 : (biome.id === 'valhalla' ? 0x162738 : (biome.id === 'cathedral' ? 0x221430 : (biome.id === 'cosmic' ? 0x1f1640 : 0x0c2124))),
    roughness: 0.90,
  });
  const accentMat = new THREE.MeshBasicMaterial({ color: biome.gateHex, transparent: true, opacity: 0.82 });

  if (biome.id === 'forest') {
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 1.12, 16, 10), nearMat);
      pillar.position.set(side * 4.5, 6.2, 0.9); pillar.rotation.z = side * -0.09;
      gateGroup.add(pillar);
      const archBranch = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.44, 8, 22, Math.PI * 0.52), nearMat);
      archBranch.position.set(side * 0.2, 11.4, 0.9); archBranch.rotation.z = side < 0 ? Math.PI * 0.48 : 0;
      gateGroup.add(archBranch);
    }
    for (const gx of [-11.5, -6.2, 6.4, 11.8]) {
      const flora = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex, color: 0x36e6c4, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      flora.scale.set(5.5, 4.2, 1); flora.position.set(gx + (rng() - 0.5) * 2.0, 0.8, -11.5);
      env.add(flora);
    }
    for (let i = 0; i < 34; i += 1) {
      const zLayer = i % 3;
      const z = -12 - zLayer * 9 - rng() * 4;
      const x = (rng() - 0.5) * 68;
      if (Math.abs(x) < 5.5 && z > -22) continue;
      const r = (0.35 + rng() * 0.65) * (1 + zLayer * 0.25);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 1.15, 32, 7), zLayer === 0 ? nearMat : farMat);
      trunk.position.set(x, 8, z); trunk.rotation.z = (rng() - 0.5) * 0.09;
      env.add(trunk);
    }
  } else if (biome.id === 'volcano') {
    // Jagged basalt cave arch + glowing lava fissure veins + ceiling stalactites & floor stalagmites!
    for (const side of [-1, 1]) {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(1.75, 18, 6), nearMat);
      spire.position.set(side * 5.2, 5.5, 0.9); spire.rotation.z = side * -0.14;
      gateGroup.add(spire);
      const vein = new THREE.Mesh(new THREE.BoxGeometry(0.18, 12, 0.18), accentMat);
      vein.position.set(side * 4.4, 5.0, 1.5); vein.rotation.z = side * -0.14;
      gateGroup.add(vein);
    }
    for (let i = 0; i < 36; i += 1) {
      const zLayer = i % 3;
      const z = -12 - zLayer * 8 - rng() * 4;
      const x = (rng() - 0.5) * 64;
      if (Math.abs(x) < 5.2 && z > -21) continue;
      const topDown = i % 2 === 0;
      const h = 7 + rng() * 14;
      const r = 0.7 + rng() * 1.4;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), zLayer === 0 ? nearMat : farMat);
      cone.position.set(x, topDown ? 15 - h * 0.35 : -2 + h * 0.35, z);
      if (topDown) cone.rotation.z = Math.PI;
      env.add(cone);
    }
    for (const lx of [-10, -4, 4, 10]) {
      const lava = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex, color: 0xff5216, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      lava.scale.set(7.0, 3.8, 1); lava.position.set(lx + (rng() - 0.5) * 2, -0.5, -13);
      env.add(lava);
    }
  } else if (biome.id === 'valhalla') {
    // Carved Nordic rune monoliths + hanging iron round Viking shields!
    const shieldMat = new THREE.MeshStandardMaterial({ color: 0x3b4858, roughness: 0.45, metalness: 0.65 });
    for (const side of [-1, 1]) {
      const mono = new THREE.Mesh(new THREE.BoxGeometry(1.6, 17, 1.4), nearMat);
      mono.position.set(side * 5.0, 6.5, 0.9);
      gateGroup.add(mono);
      const runeLine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 11, 0.16), accentMat);
      runeLine.position.set(side * 5.0, 6.2, 1.65);
      gateGroup.add(runeLine);
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.18, 14), shieldMat);
      shield.rotation.x = Math.PI * 0.5;
      shield.position.set(side * 5.0, 7.8, 1.75);
      gateGroup.add(shield);
    }
    for (let i = 0; i < 28; i += 1) {
      const zLayer = i % 3;
      const z = -12 - zLayer * 9 - rng() * 4;
      const x = (rng() - 0.5) * 64;
      if (Math.abs(x) < 5.8 && z > -22) continue;
      const w = 0.9 + rng() * 1.1;
      const h = 14 + rng() * 16;
      const colM = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), zLayer === 0 ? nearMat : farMat);
      colM.position.set(x, h * 0.36 - 2, z); colM.rotation.z = (rng() - 0.5) * 0.06;
      env.add(colM);
    }
  } else if (biome.id === 'cathedral') {
    // Gothic stone arches + rose-window ring + floating glowing cathedral candles!
    const roseRing = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.24, 10, 28), nearMat);
    roseRing.position.set(0, 9.2, 1.1);
    gateGroup.add(roseRing);
    const innerRose = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.14, 8, 20), accentMat);
    innerRose.position.set(0, 9.2, 1.2);
    gateGroup.add(innerRose);
    for (let i = -3; i <= 3; i += 1) {
      if (i === 0) continue;
      const px = i * 4.4 + (rng() - 0.5) * 0.8;
      const colM = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 24, 8), Math.abs(i) < 3 ? nearMat : farMat);
      colM.position.set(px, 8, -14 - Math.abs(i) * 2.5);
      env.add(colM);
    }
    const candleGeo = new THREE.CylinderGeometry(0.10, 0.12, 0.65, 8);
    const candleMat = new THREE.MeshStandardMaterial({ color: 0xe8dfd0, roughness: 0.7 });
    const flameGeo = new THREE.ConeGeometry(0.09, 0.24, 6);
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffc864 });
    for (let i = 0; i < 22; i += 1) {
      const cg = new THREE.Group();
      cg.add(new THREE.Mesh(candleGeo, candleMat));
      const fl = new THREE.Mesh(flameGeo, flameMat); fl.position.y = 0.44; cg.add(fl);
      cg.position.set((rng() - 0.5) * 32, 1.5 + rng() * 11, -9 - rng() * 14);
      env.add(cg);
    }
  } else {
    // Cosmic Mafium Nebula: giant glowing ringed planet + floating luminous crystal obelisks & asteroids!
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(3.8, 24, 18),
      new THREE.MeshStandardMaterial({ color: 0x3b1268, emissive: 0x4c1278, emissiveIntensity: 0.45, roughness: 0.5 }),
    );
    planet.position.set(0, 9.0, 0.6);
    gateGroup.add(planet);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(6.2, 0.26, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0x52f2ff, transparent: true, opacity: 0.65 }),
    );
    ring.position.set(0, 9.0, 0.6);
    ring.rotation.set(1.22, 0.25, -0.22);
    gateGroup.add(ring);
    const crysGeo = new THREE.OctahedronGeometry(0.95, 0);
    for (let i = 0; i < 24; i += 1) {
      const isCrystal = i % 3 === 0;
      const cm = new THREE.Mesh(crysGeo, isCrystal ? accentMat : farMat);
      const sc = 0.5 + rng() * 1.4;
      cm.scale.set(sc * 0.7, sc * (isCrystal ? 2.2 : 0.9), sc * 0.7);
      cm.position.set((rng() - 0.5) * 52, 0.5 + rng() * 14, -12 - rng() * 20);
      cm.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      env.add(cm);
    }
  }
  env.add(gateGroup);

  // Glowing Orphic Moon emblem floating in the upper sky
  const moon = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 2.8),
    new THREE.MeshBasicMaterial({ map: makeOrphicEmblemTex(false), transparent: true, opacity: 0.85, depthWrite: false, fog: false }),
  );
  moon.position.set((rng() > 0.5 ? -1 : 1) * (9.5 + rng() * 3.0), 9.2 + rng() * 1.5, -24);
  env.add(moon);

  // 160 Floating 3D Biome Particles (Fireflies / Magma Embers / Falling Frost / Violet Ash / Cosmic Stardust!)
  const COUNT = 160;
  const ePos = new Float32Array(COUNT * 3);
  const eCol = new Float32Array(COUNT * 3);
  const eMeta = [];
  const cA = new THREE.Color(biome.pColA);
  const cB = new THREE.Color(biome.pColB);
  for (let i = 0; i < COUNT; i += 1) {
    const x = (rng() - 0.5) * 44;
    const y = -2 + rng() * 17;
    const z = i < 28 ? (2.5 + rng() * 6.5) : (-22 + rng() * 20);
    ePos[i * 3] = x; ePos[i * 3 + 1] = y; ePos[i * 3 + 2] = z;
    const c = i % 3 === 0 ? cB : cA;
    eCol[i * 3] = c.r; eCol[i * 3 + 1] = c.g; eCol[i * 3 + 2] = c.b;
    eMeta.push({ x, y, z, sp: (0.35 + rng() * 0.65) * biome.pDir, ph: rng() * 6.28 });
  }
  const eGeo = new THREE.BufferGeometry();
  eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
  eGeo.setAttribute('color', new THREE.BufferAttribute(eCol, 3));
  const embers = new THREE.Points(eGeo, new THREE.PointsMaterial({
    size: biome.id === 'valhalla' ? 0.36 : 0.42, map: glowTex, vertexColors: true, transparent: true, opacity: 0.84,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
  }));
  env.add(embers);

  // Subtle dark atmospheric depth veil right behind the stage & amps (z = -6.2) so foreground fighters never blur into bright biomes!
  const veil = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 42),
    new THREE.MeshBasicMaterial({ color: biome.bgHex, transparent: true, opacity: 0.34, depthWrite: false, fog: false }),
  );
  veil.position.set(0, 6.5, -6.2);
  env.add(veil);

  return {
    group: env,
    biome,
    update(t, dim) {
      const pAttr = eGeo.attributes.position;
      for (let i = 0; i < COUNT; i += 1) {
        const m = eMeta[i];
        const yy = ((((m.y + t * m.sp + 2) % 17) + 17) % 17) - 2;
        const xx = m.x + Math.sin(t * 0.9 + m.ph) * 0.65;
        pAttr.setXYZ(i, xx, yy, m.z);
      }
      pAttr.needsUpdate = true;
      portalMat.uniforms.uTime.value = t;
      portalMat.uniforms.uDim.value = dim;
      rayMat.opacity = 0.045 * (1 - dim * 0.85);
      embers.material.opacity = 0.84 * (1 - dim * 0.75);
    },
    dispose() {
      env.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const list = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of list) { if (m.map && m.map !== glowTex) m.map.dispose(); m.dispose(); }
        }
      });
    },
  };
}

const clamp1 = (k) => Math.max(-1, Math.min(1, k));
export function createView(canvas, sharp, still = () => false) {
  const screen = sharp.getContext('2d');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060d10);
  scene.fog = new THREE.FogExp2(0x071316, 0.0155);

  const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.5, 120);
  camera.position.set(0, 3.2, 26);

  // ---------- PBR SHARED MATERIALS ----------
  const wood = makeWoodTextures();
  const grillTex = makeGrillTex();
  const glowTex = makeGlowSprite();

  const mats = {
    woodDeck: new THREE.MeshStandardMaterial({ map: wood.albedo, bumpMap: wood.bump, bumpScale: 0.04, roughness: 0.44, metalness: 0.04 }),
    fascia: new THREE.MeshStandardMaterial({ color: 0x161a1f, roughness: 0.52, metalness: 0.45 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x8d9aa4, roughness: 0.28, metalness: 0.85 }),
    steelDark: new THREE.MeshStandardMaterial({ color: 0x384148, roughness: 0.42, metalness: 0.78 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x15181e, roughness: 0.45, metalness: 0.65 }),
    tolex: new THREE.MeshStandardMaterial({ color: 0x171a20, roughness: 0.68, metalness: 0.08 }),
    grill: new THREE.MeshStandardMaterial({ map: grillTex, roughness: 0.85, metalness: 0.05 }),
    speakerCone: new THREE.MeshStandardMaterial({ color: 0x262d36, roughness: 0.58, metalness: 0.15 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xb88b3a, roughness: 0.28, metalness: 0.88 }),
    goldRail: new THREE.MeshStandardMaterial({ color: 0xf4c868, emissive: 0xd48e24, emissiveIntensity: 0.35, roughness: 0.26, metalness: 0.75 }),
    lampEmissive: new THREE.MeshStandardMaterial({ color: 0xfff5d4, emissive: 0xffe49e, emissiveIntensity: 2.2, roughness: 0.1 }),
    crackGlow: new THREE.MeshStandardMaterial({ color: 0xffd26a, emissive: 0xff7b1c, emissiveIntensity: 2.8, roughness: 0.2 }),
    redLed: new THREE.MeshStandardMaterial({ color: 0xff4028, emissive: 0xff3218, emissiveIntensity: 2.4, roughness: 0.2 }),
    cyanLed: new THREE.MeshStandardMaterial({ color: 0x35e0c0, emissive: 0x35e0c0, emissiveIntensity: 1.8, roughness: 0.2 }),
  };

  // ---------- LIGHTING RIG (Balanced Deep-Blacks + Warm Key Shadows + Vibrant Team Rim Spotlights!) ----------
  const hemi = new THREE.HemisphereLight(0x6da0b0, 0x16100c, 0.56);
  scene.add(hemi);

  // Main key light casting crisp soft shadows onto the 3D timber deck & amp tops!
  const keyLight = new THREE.DirectionalLight(0xfff0d6, 2.05);
  keyLight.position.set(3.5, 14, 11);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 1024);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 36;
  keyLight.shadow.camera.left = -16;
  keyLight.shadow.camera.right = 16;
  keyLight.shadow.camera.top = 12;
  keyLight.shadow.camera.bottom = -8;
  keyLight.shadow.bias = -0.0008;
  scene.add(keyLight);

  // Warm golden Ori spirit-portal rim backlight behind fighters!
  const gateLight = new THREE.PointLight(0xffb44c, 26, 32, 1.3);
  gateLight.position.set(0, 4.2, -6.5);
  scene.add(gateLight);

  // Dedicated soft warm/teal crowd-pit lights so cute chibi goths, mums & skeletons read clearly!
  const pitLightL = new THREE.PointLight(0x98f0e0, 14, 24, 1.3);
  pitLightL.position.set(-10.5, -0.6, 5.2);
  scene.add(pitLightL);
  const pitLightR = new THREE.PointLight(0xffcb8c, 14, 24, 1.3);
  pitLightR.position.set( 10.5, -0.6, 5.2);
  scene.add(pitLightR);

  // Two tracking concert spotlights (Saad emerald-teal, Adam fiery amber) from high-side for crisp silhouette rims!
  const spots = [0, 1].map((i) => {
    const sl = new THREE.SpotLight(i === 0 ? 0x35e0c0 : 0xff9234, 18, 28, Math.PI * 0.24, 0.55, 1.2);
    sl.position.set(i === 0 ? -7.5 : 7.5, 11.0, 4.2);
    const tgt = new THREE.Object3D();
    scene.add(tgt);
    sl.target = tgt;
    scene.add(sl);
    return { sl, tgt };
  });

  // Dynamic hit-impact flash light
  const bangLight = new THREE.PointLight(0xffe0a0, 0, 12, 1.6);
  scene.add(bangLight);

  // ---------- PROCEDURAL 3D VENUE & STAGE LAYOUT MANAGER ----------
  let curVenueSeed = -1;
  let oriEnv = null;
  const fighters = createFighters3D(scene, (o) => renderer.compile(o, camera, scene));

  // 16 Main Stage 3D planks (x = 160..800, PIECE = 40 -> 1.28m wide each, shifted cleanly to z = +0.16 under foreground fighters!)
  const plankCount = Math.round((TO - FROM) / PIECE);
  const plankW = PIECE * PX;
  const stageDepth = 2.75;
  const stageZ = 0.16;
  const fallingDeck = new THREE.BoxGeometry(plankW, 0.75, stageDepth);
  const plankMeshes = [];

  for (let idx = 0; idx < plankCount; idx += 1) {
    const pGrp = new THREE.Group();
    const wx = toWorldX(FROM + (idx + 0.5) * PIECE);
    pGrp.position.set(wx, 0, stageZ);

    // Top beveled walnut timber slab (top face at EXACT y = 0.0!)
    const topDeck = new THREE.Mesh(new THREE.BoxGeometry(plankW - 0.025, 0.24, stageDepth), mats.woodDeck);
    topDeck.position.set(0, -0.12, 0);
    topDeck.receiveShadow = true;
    topDeck.castShadow = true;
    pGrp.add(topDeck);

    // Glowing gold front stage trim strip
    const trim = new THREE.Mesh(new THREE.BoxGeometry(plankW, 0.06, 0.06), mats.goldRail);
    trim.position.set(0, -0.24, stageDepth * 0.5 + 0.01);
    pGrp.add(trim);

    // Steel stage apron fascia + glowing recessed footlight housings
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(plankW, 0.62, stageDepth - 0.08), mats.fascia);
    fascia.position.set(0, -0.55, 0);
    fascia.receiveShadow = true;
    pGrp.add(fascia);

    for (const fx of [-plankW * 0.26, plankW * 0.26]) {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.12), mats.darkMetal);
      housing.position.set(fx, -0.46, stageDepth * 0.5 - 0.01);
      pGrp.add(housing);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.06), mats.goldRail);
      bulb.position.set(fx, -0.46, stageDepth * 0.5 + 0.03);
      pGrp.add(bulb);
    }

    // Steel under-stage cross-braced truss apron
    const under = new THREE.Mesh(new THREE.BoxGeometry(plankW, 3.8, stageDepth - 0.4), mats.darkMetal);
    under.position.set(0, -2.76, -0.1);
    pGrp.add(under);
    const diagG = new THREE.BoxGeometry(plankW * 1.15, 0.08, 0.08);
    for (const ang of [0.55, -0.55]) {
      const br = new THREE.Mesh(diagG, mats.steelDark);
      br.position.set(0, -1.55, stageDepth * 0.5 - 0.22);
      br.rotation.z = ang;
      pGrp.add(br);
    }

    // Glowing amber pre-collapse fracture seam overlay (hidden until WARN!)
    const crack = new THREE.Mesh(new THREE.BoxGeometry(plankW + 0.03, 0.28, stageDepth + 0.06), mats.crackGlow);
    crack.position.set(0, -0.14, 0);
    crack.visible = false;
    pGrp.add(crack);

    scene.add(pGrp);
    plankMeshes.push({ grp: pGrp, baseX: wx, crack });
  }

  // Heavy riveted brushed-steel stage edge end-caps (follow current edges [a, z] cleanly!)
  const makeCapMesh = () => {
    const g = new THREE.Group();
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.96, stageDepth + 0.14), mats.steel);
    block.position.set(0, -0.44, 0);
    block.castShadow = true;
    block.receiveShadow = true;
    g.add(block);
    const hi = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, stageDepth + 0.18), mats.goldRail);
    hi.position.set(0, -0.02, 0);
    g.add(hi);
    scene.add(g);
    return g;
  };
  const capL = makeCapMesh();
  const capR = makeCapMesh();

  // Live soft ground contact shadows projected directly beneath each fighter onto the platform below them!
  const shadowTex = softDisc([[0.125, [0, 0, 0, 184]], [0.57, [0, 0, 0, 87]], [0.94, [0, 0, 0, 0]], [1, [0, 0, 0, 0]]]);
  const shadows = [0, 1].map(() => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 0.78).rotateX(-Math.PI * 0.5),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }),
    );
    m.visible = false;
    scene.add(m);
    return m;
  });

  // Subtle integrated Orphic center relief mounted into the dark under-stage truss
  const emblemMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.84, 32),
    new THREE.MeshBasicMaterial({ map: makeOrphicEmblemTex(true), transparent: true, opacity: 0.72 }),
  );
  emblemMesh.position.set(0, -1.72, stageZ + stageDepth * 0.5 + 0.04);
  scene.add(emblemMesh);

  // Procedural Stage Props Group (dynamic arrays of amps, balconies, moving rigs & standable towers locked 1:1 to sim.js!)
  const propsStageGrp = new THREE.Group();
  scene.add(propsStageGrp);
  const splatGrp = new THREE.Group();
  scene.add(splatGrp);
  const splatGeo = new THREE.PlaneGeometry(1, 1);
  const dyeSplatMat = new THREE.MeshBasicMaterial({ map: makeDyeSplatTex(), transparent: true, opacity: 0.94, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide });
  const dyeDripMat = new THREE.MeshBasicMaterial({ map: makeDyeDripTex(), transparent: true, opacity: 0.94, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide });
  let splats = [];
  const dyedFx = [0, 0];
  let curLayout = null;
  let ampMeshes = [];
  let balMeshes = [];
  let rigMeshes = [];
  let towerMeshes = [];
  let springMeshes = [];

  function clearSplats() {
    for (const sp of splats) splatGrp.remove(sp.m);
    splats = [];
  }

  function pushSplat(mesh, meta = {}) {
    splatGrp.add(mesh);
    splats.push({ m: mesh, ...meta });
    while (splats.length > 48) {
      const old = splats.shift();
      splatGrp.remove(old.m);
    }
  }

  function addDyeSplat(simX, simY, kind, s) {
    const wx = toWorldX(simX);
    const wy = toWorldY(simY);
    if (kind === 2) {
      // Splashed into the crowd pit!
      const col = Math.max(0, Math.min(COLS - 1, Math.floor(simX / COL)));
      for (let q = Math.max(0, col - 2); q <= Math.min(COLS - 1, col + 2); q += 1) {
        pops[q] = Math.max(pops[q], 1.45);
        hops[q] = Math.max(hops[q], 0.8);
      }
      spawnSparks(wx, wy + 0.15, 18, 0x16f5b0, 4.4, 0.55, 1.1);
      if (cryCD <= 0) { cryCD = 1.6; word(simX, PIT - 38, pickOne(['FRESH HAIR DYE!', 'IT’S PERMANENT!', 'GREEN NOW!']), '#48ffc2', 13, 1.3); }
      return;
    }
    if (kind === 1 || kind === -1) {
      // Vertical splatter plastered on a side speaker tower!
      const m = new THREE.Mesh(splatGeo, dyeSplatMat);
      m.position.set(wx + (kind > 0 ? 0.18 : -0.18), wy, 0.50);
      m.rotation.z = rand(0, Math.PI * 2);
      const sc = rand(0.95, 1.35);
      m.scale.set(sc, sc, 1);
      pushSplat(m, { isTower: true });
      const d = new THREE.Mesh(splatGeo, dyeDripMat);
      d.position.set(wx + (kind > 0 ? 0.18 : -0.18), wy - sc * 0.42, 0.51);
      d.scale.set(sc * 0.72, sc * 0.65, 1);
      pushSplat(d, { isTower: true });
      spawnSparks(wx, wy, 16, 0x16f5b0, 4.0, 0.48, 1.05);
      return;
    }
    // Horizontal splatter on stage deck, moving rig, balcony, amp top, or speaker tower top!
    let meta = {};
    let frontZ = stageZ + stageDepth * 0.5 + 0.04;
    let baseZ = rand(0.15, 0.85);
    const rigHit = rigMeshes.find((rm) => !(s.broken & (1 << (10 + rm.idx))) && Math.abs(simY - rigAt(s, rm.spec)[2]) < 7 && Math.abs(simX - rigAt(s, rm.spec)[0]) < rm.spec.w * 0.65);
    const balHit = !rigHit && balMeshes.find((bm) => !(s.broken & (1 << (4 + bm.idx))) && Math.abs(simY - bm.spec.y) < 6 && Math.abs(simX - bm.spec.cx) < bm.spec.w * 0.65);
    const ampHit = !rigHit && !balHit && ampMeshes.find((am) => !(s.broken & (1 << am.idx)) && Math.abs(simY - am.spec.y) < 6 && Math.abs(simX - am.spec.cx) < am.spec.w * 0.65);
    const towHit = !rigHit && !balHit && !ampHit && towerMeshes.find((tm) => Math.abs(simY - tm.spec.top) < 6 && Math.abs(simX - tm.spec.cx) < tm.spec.w * 0.75);

    if (rigHit) {
      const [rx] = rigAt(s, rigHit.spec);
      meta = { rig: rigHit, offX: simX - rx };
      baseZ = 0.24; frontZ = 0.75;
    } else if (balHit) {
      meta = { bal: balHit };
      baseZ = 0.24; frontZ = 0.75;
    } else if (ampHit) {
      meta = { amp: ampHit };
      baseZ = 0.16; frontZ = 0.64;
    } else if (towHit) {
      meta = { isTower: true };
      baseZ = 0.10; frontZ = 0.66;
    } else {
      meta = { stageX: simX };
    }

    const sc = rand(1.05, 1.55);
    const top = new THREE.Mesh(splatGeo, dyeSplatMat);
    top.position.set(wx, wy + 0.018, baseZ);
    top.rotation.set(-Math.PI * 0.5, 0, rand(0, Math.PI * 2));
    top.scale.set(sc, sc * rand(0.85, 1.15), 1);
    pushSplat(top, meta);

    // Subtle organic edge drips hanging neatly from the platform/stage front lip!
    const dripW = sc * 0.56;
    const dripH = sc * 0.42;
    const drip = new THREE.Mesh(splatGeo, dyeDripMat);
    drip.position.set(wx, wy - dripH * 0.48, frontZ);
    drip.scale.set(dripW, dripH, 1);
    pushSplat(drip, { ...meta, isDrip: true, dripOffY: -dripH * 0.48 });

    spawnSparks(wx, wy + 0.08, 16, 0x14c87e, 4.2, 0.48, 1.05);
  }

  function ensureVenue(s) {
    const vSeed = (s.venue >>> 0) || 1;
    if (vSeed === curVenueSeed && oriEnv) return;
    curVenueSeed = vSeed;

    // 1. Rebuild 3D Procedural Biome Environment
    if (oriEnv) { scene.remove(oriEnv.group); oriEnv.dispose(); }
    oriEnv = buildProceduralVenue(vSeed, glowTex);
    scene.add(oriEnv.group);
    const bm = oriEnv.biome;
    scene.background.setHex(bm.bgHex);
    scene.fog.color.setHex(bm.fogHex);
    scene.fog.density = bm.fogDensity;
    hemi.color.setHex(bm.hemiTop);
    hemi.groundColor.setHex(bm.hemiBot);
    gateLight.color.setHex(bm.gateHex);
    mats.woodDeck.color.setHex(bm.deckTint);
    mats.goldRail.color.setHex(bm.railCol);
    mats.goldRail.emissive.setHex(bm.railEmis);

    // 2. Rebuild Dynamic Procedural Platform Meshes 1:1 with sim.js venueLayout(s)!
    clearSplats();
    const owned = new Set();
    const shared = new Set(Object.values(mats));
    propsStageGrp.traverse((o) => {
      if (o.geometry) owned.add(o.geometry);
      if (o.material) {
        const list = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of list) if (!shared.has(m)) owned.add(m);
      }
    });
    propsStageGrp.clear();
    for (const resource of owned) resource.dispose();
    const ly = venueLayout(s);
    curLayout = ly;
    ampMeshes = []; balMeshes = []; rigMeshes = []; towerMeshes = []; springMeshes = [];

    ly.amps.forEach((am, idx) => {
      const m = buildAmpStack(am.w * PX, (FLOOR - am.y) * PX, mats);
      m.position.set(toWorldX(am.cx), 0, 0);
      propsStageGrp.add(m);
      ampMeshes.push({ mesh: m, spec: am, idx });
    });
    ly.balconies.forEach((bl, idx) => {
      const m = buildBoxTruss(bl.w * PX, false, mats);
      m.position.set(toWorldX(bl.cx), toWorldY(bl.y), 0);
      propsStageGrp.add(m);
      balMeshes.push({ mesh: m, spec: bl, dip: 0, idx });
    });
    ly.rigs.forEach((r, idx) => {
      const m = buildBoxTruss(r.w * PX, true, mats);
      m.position.set(toWorldX(r.cx), toWorldY(r.y), 0);
      propsStageGrp.add(m);
      rigMeshes.push({ mesh: m, spec: r, dip: 0, idx });
    });
    for (let ti = 0; ti < ly.towers.length; ti += 1) {
      const tw = ly.towers[ti];
      const m = buildWallTower(ti === 0, tw.w * PX, (tw.low - tw.top) * PX, mats);
      m.position.set(toWorldX(tw.cx), toWorldY(tw.top), 0.12);
      propsStageGrp.add(m);
      towerMeshes.push({ mesh: m, spec: tw });
    }
    for (const sp of (ly.springs || [])) {
      const m = buildBouncePad(sp.w * PX, mats);
      m.position.set(toWorldX(sp.cx), toWorldY(sp.y), 0);
      propsStageGrp.add(m);
      springMeshes.push({ mesh: m, spec: sp, pop: 0 });
    }
  }
  ensureVenue({ venue: 1 });

  // Glowing EXIT signs at far pit boundaries
  const exitTex = makeCanvasTex(128, 64, (g, w, h) => {
    g.fillStyle = '#0e6a36'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#6dffb0'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#eafff0'; g.font = '800 34px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('EXIT', w / 2, h / 2 + 2);
  });
  const exitMat = new THREE.MeshStandardMaterial({ map: exitTex, emissive: 0x16a854, emissiveIntensity: 0.7, roughness: 0.3 });
  for (const ex of [26, W - 26]) {
    const em = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.72, 0.18), exitMat);
    em.position.set(toWorldX(ex), toWorldY(PIT - 34), -0.8);
    scene.add(em);
  }

  // ---------- KVLT SPECIAL CHIBI AUDIENCE PIT ----------
  // Saad's side: 6 iconic Goth Girls from kvlt/goths.js (long black/purple, crimson-tip pigtails, half black/white hair,
  // purple curls, teal bob, pink mohawk) holding SAAD ♥ / LEFTY ♥ / MARRY ME signs, glowing phones & teal glowsticks!
  // Adam's side: Your Mum (purple/pink/teal cardigans, glasses & swinging brown gold-clasp handbag!), Risen Dead
  // chibi skeletons with skull dirt-clump, Walking Pine Trees with glowing golden eyes ('tape'), & Orphic Backing Cats!
  const crowdGroup = new THREE.Group();
  const fanMeshes = [];
  const cTexLoader = new THREE.TextureLoader();
  const loadCrowdTex = (name) => {
    const tex = cTexLoader.load(`./assets/${name}?v=10`);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  const texGothPale = loadCrowdTex('crowd_goth.png');
  const texGothTan = loadCrowdTex('crowd_goth_tan.png');
  const texGothBrown = loadCrowdTex('crowd_goth_brown.png');
  const texMum = loadCrowdTex('crowd_mum.png');
  const texSkull = loadCrowdTex('crowd_skull.png');
  const texCat = loadCrowdTex('crowd_cat.png');
  const texArtist = cTexLoader.load('./assets/crowd_artist.png?v=13');
  texArtist.colorSpace = THREE.SRGBColorSpace;
  const texArts = [0, 1, 2].map((idx) => {
    const tx = cTexLoader.load(`./assets/art_shot_${idx}.png?v=13`);
    tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  });

  // Hand-lettered fan signs directly from kvlt/goths.js ('SAAD ♥', 'LEFTY ♥', 'MARRY ME')!
  function makeSignMat(topText, botText) {
    const tex = makeCanvasTex(256, 128, (g, w, h) => {
      g.fillStyle = '#f8f2f5';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#18101c';
      g.lineWidth = 12;
      g.strokeRect(6, 6, w - 12, h - 12);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '800 44px "Lexend", system-ui, sans-serif';
      g.fillStyle = '#160e1a';
      g.fillText(topText, w / 2, 42);
      g.fillStyle = '#e01f4c';
      g.font = botText === '♥' ? '800 50px system-ui, sans-serif' : '800 42px "Lexend", system-ui, sans-serif';
      g.fillText(botText, w / 2, 92);
    }, 1, 1, true);
    return new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
  }
  const SIGN_MATS = [
    makeSignMat('SAAD', '♥'),
    makeSignMat('LEFTY', '♥'),
    makeSignMat('MARRY', 'ME'),
  ];
  const CLEM_SIGN_MATS = [
    makeSignMat('CLEM', '♥'),
    makeSignMat('ART IS', 'PAIN'),
    makeSignMat('ONE', 'NOTE!'),
  ];

  function makeChibiHeadGeo(radius) {
    const g = new THREE.SphereGeometry(radius, 14, 12);
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i += 1) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      if (vz > 0.01) {
        const u = Math.max(0.02, Math.min(0.98, 0.5 + vx / (radius * 1.92)));
        const v = Math.max(0.02, Math.min(0.98, 0.5 + vy / (radius * 1.92)));
        uv.setXY(i, u, v);
      } else {
        uv.setXY(i, 0.04, 0.96);
      }
    }
    uv.needsUpdate = true;
    return g;
  }

  const cHeadGeo = makeChibiHeadGeo(0.28);
  const cCatHeadGeo = makeChibiHeadGeo(0.24);
  const cBodyGeo = new THREE.CapsuleGeometry(0.19, 0.30, 6, 10);
  const cDressGeo = new THREE.ConeGeometry(0.26, 0.44, 10);
  const cArmGeo = new THREE.CapsuleGeometry(0.066, 0.28, 4, 8);
  const cStickGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.36, 6);
  const cBunGeo = new THREE.SphereGeometry(0.125, 10, 8);
  const cHairCapGeo = new THREE.SphereGeometry(0.296, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const cSideHairGeo = new THREE.CapsuleGeometry(0.088, 0.24, 4, 8);
  const cSpikeGeo = new THREE.ConeGeometry(0.085, 0.24, 6);
  const cRibGeo = new THREE.BoxGeometry(0.22, 0.035, 0.05);
  const cSignGeo = new THREE.PlaneGeometry(0.74, 0.38);
  const cPhoneGeo = new THREE.BoxGeometry(0.13, 0.20, 0.03);
  const cBagGeo = new THREE.BoxGeometry(0.26, 0.20, 0.12);
  const cClaspGeo = new THREE.BoxGeometry(0.07, 0.05, 0.04);
  const cCatEarGeo = new THREE.ConeGeometry(0.08, 0.18, 4);
  const cTreeTierA = new THREE.ConeGeometry(0.36, 0.44, 8);
  const cTreeTierB = new THREE.ConeGeometry(0.29, 0.40, 8);
  const cTreeTierC = new THREE.ConeGeometry(0.20, 0.36, 8);
  const cTrunkGeo = new THREE.CylinderGeometry(0.09, 0.12, 0.34, 8);
  const cEyeGlowGeo = new THREE.SphereGeometry(0.045, 8, 6);

  const toonMat = (color, map = null) => new THREE.MeshToonMaterial({ color, map, gradientMap: TOON_GRADIENT });
  const cMatGothHeads = [toonMat(0xffffff, texGothPale), toonMat(0xffffff, texGothTan), toonMat(0xffffff, texGothBrown)];
  const cMatMumHead = toonMat(0xffffff, texMum);
  const cMatSkullHead = toonMat(0xffffff, texSkull);
  const cMatCatHead = toonMat(0xffffff, texCat);
  const cMatArtistHead = toonMat(0xffffff, texArtist);
  const cMatBeretA = toonMat(0xb8183e);
  const cMatBeretB = toonMat(0x521c68);
  const cMatCrimsonGlow = new THREE.MeshBasicMaterial({ color: 0xff3b6e });
  const cBeretGeo = new THREE.CylinderGeometry(0.29, 0.25, 0.11, 12);
  const cPaletteGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.03, 12);
  const cMatBlack = toonMat(0x14121c);
  const cMatWhite = toonMat(0xf0ecf5);
  const cMatCrimson = toonMat(0xe02650);
  const cMatPurpleHair = toonMat(0x6e34b8);
  const cMatTealHair = toonMat(0x14828a);
  const cMatPinkHair = toonMat(0xff549c);
  const cMatGothDresses = [toonMat(0x36224e), toonMat(0x4e1424), toonMat(0x222c42), toonMat(0x282034), toonMat(0x1a1924), toonMat(0x3e1a34)];
  const cMatMumCoats = [toonMat(0x8a5ae0), toonMat(0xd0587f), toonMat(0x2f9a95)];
  const cMatMumHairs = [toonMat(0xc8c2d2), toonMat(0x8a5a3a), toonMat(0xe6dcc4)];
  const cMatBag = toonMat(0x6e3c1e);
  const cMatGoldClasp = new THREE.MeshBasicMaterial({ color: 0xffd23f });
  const cMatSkelBody = toonMat(0x16141a);
  const cMatBone = toonMat(0xf0ead8);
  const cMatDirt = toonMat(0x4c4434);
  const cMatPineA = toonMat(0x1e5434);
  const cMatPineB = toonMat(0x286b40);
  const cMatPineC = toonMat(0x35824c);
  const cMatBark = toonMat(0x5c3c26);
  const cMatCatBody = toonMat(0x1c1a24);
  const cMatTealGlow = new THREE.MeshBasicMaterial({ color: 0x4ef6d6 });
  const cMatAmberGlow = new THREE.MeshBasicMaterial({ color: 0xffb844 });
  const cMatPhoneGlow = new THREE.MeshBasicMaterial({ color: 0xd6eeff });

  function buildChibiFan(kind, variant, colIdx) {
    const g = new THREE.Group();
    const headGrp = new THREE.Group();
    headGrp.position.y = 0.62;
    let bodyMat = cMatBlack;
    let holdSign = false;

    if (kind === 'tape') {
      // WALKING PINE TREE WITH GLOWING GOLDEN EYES ('tape' from kvlt/crowd.js & stage-dive/fans.js!)
      const trunk = new THREE.Mesh(cTrunkGeo, cMatBark);
      trunk.position.y = 0.14;
      g.add(trunk);
      const t1 = new THREE.Mesh(cTreeTierA, cMatPineA); t1.position.y = 0.44;
      const t2 = new THREE.Mesh(cTreeTierB, cMatPineB); t2.position.y = 0.68;
      const t3 = new THREE.Mesh(cTreeTierC, cMatPineC); t3.position.y = 0.90;
      headGrp.position.y = 0;
      headGrp.add(t1, t2, t3);
      // Glowing golden forest eyes peeking from the pine branches!
      for (const ex of [-0.085, 0.085]) {
        const eye = new THREE.Mesh(cEyeGlowGeo, cMatGoldClasp);
        eye.position.set(ex, 0.56, 0.25);
        headGrp.add(eye);
      }
      g.add(headGrp);
      const dummyL = new THREE.Group(); const dummyR = new THREE.Group();
      g.userData = { headGrp, armLPivot: dummyL, armRPivot: dummyR, isTree: true };
      return g;
    }

    if (kind === 'cat') {
      // ADORABLE ORPHIC BACKING-SINGER CAT (kvlt/bands.js & economy.js: "The cats sing backing!")
      headGrp.position.y = 0.52;
      const head = new THREE.Mesh(cCatHeadGeo, cMatCatHead);
      headGrp.add(head);
      for (const sgn of [-1, 1]) {
        const ear = new THREE.Mesh(cCatEarGeo, cMatCatBody);
        ear.position.set(sgn * 0.15, 0.22, 0.0);
        ear.rotation.z = -sgn * 0.24;
        headGrp.add(ear);
      }
      g.add(headGrp);
      const body = new THREE.Mesh(cBodyGeo, cMatCatBody);
      body.scale.set(0.84, 0.78, 0.84);
      body.position.y = 0.18;
      g.add(body);
      const tail = new THREE.Mesh(cSideHairGeo, cMatCatBody);
      tail.scale.set(0.55, 1.1, 0.55);
      tail.position.set(0.20, 0.22, -0.14);
      tail.rotation.z = -0.55;
      g.add(tail);
      const armLPivot = new THREE.Group(); armLPivot.position.set(-0.18, 0.28, 0);
      const armL = new THREE.Mesh(cArmGeo, cMatCatBody); armL.scale.setScalar(0.75); armL.position.set(-0.04, 0.10, 0.04); armL.rotation.z = 0.35; armLPivot.add(armL);
      const armRPivot = new THREE.Group(); armRPivot.position.set(0.18, 0.28, 0);
      const armR = new THREE.Mesh(cArmGeo, cMatCatBody); armR.scale.setScalar(0.75); armR.position.set(0.04, 0.10, 0.04); armR.rotation.z = -0.35; armRPivot.add(armR);
      const stick = new THREE.Mesh(cStickGeo, cMatAmberGlow); stick.scale.setScalar(0.72); stick.position.set(0.10, 0.24, 0.06); armRPivot.add(stick);
      g.add(armLPivot, armRPivot);
      g.userData = { headGrp, armLPivot, armRPivot };
      return g;
    }

    if (kind === 'goth') {
      // ALL 6 CANONICAL GOTH GIRLS FROM kvlt/goths.js!
      const look = variant % 6;
      const headMat = look === 2 ? cMatGothHeads[1] : (look === 3 ? cMatGothHeads[2] : cMatGothHeads[0]);
      headGrp.add(new THREE.Mesh(cHeadGeo, headMat));
      bodyMat = cMatGothDresses[look];

      if (look === 0) {
        // Long jet-black hair + purple goth dress
        const cap = new THREE.Mesh(cHairCapGeo, cMatBlack); cap.position.set(0, 0.03, -0.02); cap.rotation.x = -0.25; headGrp.add(cap);
        for (const sgn of [-1, 1]) {
          const lk = new THREE.Mesh(cSideHairGeo, cMatBlack); lk.position.set(sgn * 0.24, -0.08, -0.02); headGrp.add(lk);
        }
      } else if (look === 1) {
        // Twin pigtails with bright crimson-red tips!
        const cap = new THREE.Mesh(cHairCapGeo, cMatBlack); cap.position.set(0, 0.03, -0.02); cap.rotation.x = -0.25; headGrp.add(cap);
        for (const sgn of [-1, 1]) {
          const tail = new THREE.Mesh(cSideHairGeo, cMatBlack); tail.position.set(sgn * 0.28, -0.04, -0.03); tail.rotation.z = sgn * 0.22; headGrp.add(tail);
          const tip = new THREE.Mesh(cBunGeo, cMatCrimson); tip.scale.set(0.72, 0.95, 0.72); tip.position.set(sgn * 0.31, -0.19, -0.03); headGrp.add(tip);
        }
      } else if (look === 2) {
        // Half-black / half-white Cruella split hair!
        const capL = new THREE.Mesh(new THREE.SphereGeometry(0.296, 10, 8, Math.PI * 0.5, Math.PI, 0, Math.PI * 0.58), cMatWhite);
        const capR = new THREE.Mesh(new THREE.SphereGeometry(0.296, 10, 8, -Math.PI * 0.5, Math.PI, 0, Math.PI * 0.58), cMatBlack);
        capL.position.set(0, 0.03, -0.02); capR.position.set(0, 0.03, -0.02);
        headGrp.add(capL, capR);
        const lkL = new THREE.Mesh(cSideHairGeo, cMatWhite); lkL.position.set(-0.24, -0.08, -0.02);
        const lkR = new THREE.Mesh(cSideHairGeo, cMatBlack); lkR.position.set( 0.24, -0.08, -0.02);
        headGrp.add(lkL, lkR);
      } else if (look === 3) {
        // Fluffy purple curly hair cloud!
        const cap = new THREE.Mesh(cHairCapGeo, cMatPurpleHair); cap.position.set(0, 0.04, -0.02); headGrp.add(cap);
        for (const [px, py] of [[-0.24, 0.14], [0.24, 0.14], [-0.26, -0.04], [0.26, -0.04], [0, 0.26]]) {
          const puff = new THREE.Mesh(cBunGeo, cMatPurpleHair); puff.position.set(px, py, -0.03); headGrp.add(puff);
        }
      } else if (look === 4) {
        // Teal-cyan goth bob!
        const cap = new THREE.Mesh(cHairCapGeo, cMatTealHair); cap.position.set(0, 0.03, -0.02); cap.rotation.x = -0.25; headGrp.add(cap);
        for (const sgn of [-1, 1]) {
          const lk = new THREE.Mesh(cSideHairGeo, cMatTealHair); lk.scale.set(1, 0.78, 1); lk.position.set(sgn * 0.24, -0.04, -0.02); headGrp.add(lk);
        }
      } else {
        // Hot-pink-tipped punk mohawk!
        const cap = new THREE.Mesh(cHairCapGeo, cMatBlack); cap.position.set(0, 0.03, -0.02); headGrp.add(cap);
        for (const [sx, sz, rz] of [[-0.10, 0.02, 0.30], [0, 0.04, 0], [0.10, 0.02, -0.30]]) {
          const sp = new THREE.Mesh(cSpikeGeo, cMatPinkHair); sp.position.set(sx, 0.30, sz); sp.rotation.z = rz; headGrp.add(sp);
        }
      }
      holdSign = (colIdx % 4 === 1);
    } else if (kind === 'artist') {
      // CLEM'S DARK-ART GALLERY FANS (black turtleneck, tilted crimson/plum French beret, artist palette & CLEM ♥ signs!)
      headGrp.add(new THREE.Mesh(cHeadGeo, cMatArtistHead));
      bodyMat = cMatBlack;
      const cap = new THREE.Mesh(cHairCapGeo, cMatBlack); cap.position.set(0, 0.03, -0.02); headGrp.add(cap);
      const beret = new THREE.Mesh(cBeretGeo, variant % 2 === 0 ? cMatBeretA : cMatBeretB);
      beret.position.set(0.05, 0.28, 0.0);
      beret.rotation.z = -0.24;
      headGrp.add(beret);
      holdSign = (colIdx % 4 === 1);
    } else if (kind === 'mum') {
      // YOUR MUM (kvlt/crowd.js: purple/pink/teal cardigan, hair bun, gold glasses & swinging brown handbag!)
      const mv = variant % 3;
      headGrp.add(new THREE.Mesh(cHeadGeo, cMatMumHead));
      bodyMat = cMatMumCoats[mv];
      const hMat = cMatMumHairs[mv];
      const cap = new THREE.Mesh(cHairCapGeo, hMat); cap.position.set(0, 0.04, -0.02); cap.rotation.x = -0.28; headGrp.add(cap);
      const bun = new THREE.Mesh(cBunGeo, hMat); bun.position.set(0, 0.32, -0.04); headGrp.add(bun);
    } else {
      // THE RISEN DEAD (cute chibi skeleton with graveyard dirt-clump tuft on skull & white ribcage!)
      headGrp.add(new THREE.Mesh(cHeadGeo, cMatSkullHead));
      bodyMat = cMatSkelBody;
      const dirt = new THREE.Mesh(cBunGeo, cMatDirt);
      dirt.scale.set(0.85, 0.42, 0.72);
      dirt.position.set(-0.08, 0.27, 0.02);
      headGrp.add(dirt);
    }
    g.add(headGrp);

    // Flared goth dress OR cozy chibi body
    if (kind === 'goth') {
      const dress = new THREE.Mesh(cDressGeo, bodyMat);
      dress.position.y = 0.20;
      g.add(dress);
      const choker = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.024, 6, 12), cMatTealGlow);
      choker.rotation.x = Math.PI * 0.5;
      choker.position.y = 0.38;
      g.add(choker);
    } else {
      const body = new THREE.Mesh(cBodyGeo, bodyMat);
      body.position.y = 0.20;
      g.add(body);
      if (kind === 'skull') {
        for (const ry of [0.28, 0.20, 0.12]) {
          const rib = new THREE.Mesh(cRibGeo, cMatBone);
          rib.position.set(0, ry, 0.18);
          g.add(rib);
        }
      } else if (kind === 'mum') {
        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 6, 12), cMatWhite);
        collar.rotation.x = Math.PI * 0.5;
        collar.position.y = 0.37;
        g.add(collar);
      }
    }

    // Articulated cheering arms + special kvlt props (Fan Signs, Glowing Phones, Mum's Brown Handbag, Glowsticks!)
    const armLPivot = new THREE.Group();
    armLPivot.position.set(-0.22, 0.34, 0);
    const armL = new THREE.Mesh(cArmGeo, bodyMat);
    armL.position.set(-0.05, 0.15, 0.05);
    armL.rotation.z = holdSign ? 0.12 : 0.36;
    armLPivot.add(armL);

    const armRPivot = new THREE.Group();
    armRPivot.position.set(0.22, 0.34, 0);
    const armR = new THREE.Mesh(cArmGeo, bodyMat);
    armR.position.set(0.05, 0.15, 0.05);
    armR.rotation.z = holdSign ? -0.12 : -0.36;
    armRPivot.add(armR);

    if (holdSign) {
      // Iconic SAAD ♥ / LEFTY ♥ / MARRY ME or CLEM ♥ / ART IS PAIN concert fan sign held high overhead!
      const pool = kind === 'artist' ? CLEM_SIGN_MATS : SIGN_MATS;
      const signMesh = new THREE.Mesh(cSignGeo, pool[(colIdx >> 1) % pool.length]);
      signMesh.position.set(0, 1.12, 0.16);
      g.add(signMesh);
      g.userData = { headGrp, armLPivot, armRPivot, signMesh };
    } else if (kind === 'artist') {
      // Wooden artist palette + glowing crimson paintbrush waved proudly!
      const pal = new THREE.Mesh(cPaletteGeo, cMatBag);
      pal.rotation.x = Math.PI * 0.45;
      pal.position.set(0.14, 0.34, 0.10);
      const brush = new THREE.Mesh(cStickGeo, cMatCrimsonGlow);
      brush.position.set(-0.08, 0.36, 0.08);
      brush.rotation.z = 0.22;
      armRPivot.add(pal);
      armLPivot.add(brush);
      g.userData = { headGrp, armLPivot, armRPivot };
    } else if (kind === 'goth' && variant % 4 === 2) {
      // Glowing smartphone held up recording Saad's solo!
      const phone = new THREE.Mesh(cPhoneGeo, cMatPhoneGlow);
      phone.position.set(0.12, 0.34, 0.10);
      armRPivot.add(phone);
      g.userData = { headGrp, armLPivot, armRPivot };
    } else if (kind === 'mum') {
      // Iconic brown leather handbag with gleaming gold clasp swung overhead! (kvlt/crowd.js!)
      const bagGrp = new THREE.Group();
      bagGrp.position.set(0.14, 0.38, 0.10);
      const bag = new THREE.Mesh(cBagGeo, cMatBag);
      const clasp = new THREE.Mesh(cClaspGeo, cMatGoldClasp);
      clasp.position.set(0, 0.03, 0.065);
      bagGrp.add(bag, clasp);
      armRPivot.add(bagGrp);
      g.userData = { headGrp, armLPivot, armRPivot };
    } else {
      const stick = new THREE.Mesh(cStickGeo, kind === 'goth' ? cMatTealGlow : cMatAmberGlow);
      stick.position.set(0.14, 0.36, 0.08);
      stick.rotation.z = -0.25;
      armRPivot.add(stick);
      g.userData = { headGrp, armLPivot, armRPivot };
    }

    g.add(armLPivot, armRPivot);
    return g;
  }

  // Sleek team-colored glowing pit LED strip along the front barrier so fan territory & conversions read instantly!
  const lampAt = new THREE.Object3D();
  const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.54, 0.06, 0.06), new THREE.MeshBasicMaterial({ toneMapped: false }), COLS);
  lamps.frustumCulled = false;
  lamps.count = 0;
  const lampCol = new THREE.Color();
  crowdGroup.add(lamps);

  const adiFan = createAdiFans({ steps: TOON_GRADIENT, face: cMatArtistHead, head: cHeadGeo, sign: makeSignMat });
  for (let row = 0; row < 2; row += 1) {
    for (let c = 0; c < COLS; c += 1) {
      const slot = new THREE.Group();
      const idx = c * 2 + row;
      const gothMesh = buildChibiFan('goth', idx, c + row * 3);
      // Canonical Adam pit mix: Mums + Risen Dead + Walking Pine Trees ('tape') + Orphic Backing Cats!
      const adamKind = idx % 11 === 5 ? 'tape' : (idx % 9 === 4 ? 'cat' : (idx % 3 === 1 ? 'skull' : 'mum'));
      const adamMesh = buildChibiFan(adamKind, idx, c);
      adamMesh.visible = false;
      // Clem's pit: Dark-Art Beret Painters + Crimson Choir Goths!
      const clemMesh = buildChibiFan('artist', idx, c + row * 2);
      clemMesh.visible = false;
      const adiMesh = adiFan(idx, c); adiMesh.visible = false;
      slot.add(gothMesh, adamMesh, clemMesh, adiMesh);

      const sx = c * COL + (row === 1 ? COL : COL / 2);
      const baseZ = row === 0 ? 0.55 : 1.75;
      const sc = 0.92 + ((c * 7 + row * 3) % 5) * 0.04;
      slot.scale.setScalar(sc);
      slot.position.set(toWorldX(sx), toWorldY(PIT) - 1.05 - row * 0.36, baseZ);
      crowdGroup.add(slot);
      fanMeshes.push({ grp: slot, saad: gothMesh, sharkas: adamMesh, clem: clemMesh, adi: adiMesh, col: c, row, sx, baseY: slot.position.y });
    }
  }
  scene.add(crowdGroup);

  // ---------- DYNAMIC 3D FX POOLS (Shots, Fireballs, Parachute Gear, Floor Hands, Notes, Sparks, Falling Planks) ----------
  const fxGroup = new THREE.Group();
  scene.add(fxGroup);

  const pickGeo = new THREE.ConeGeometry(0.18, 0.30, 3);
  const fireGeo = new THREE.SphereGeometry(0.24, 12, 10);
  const noteGeo = new THREE.OctahedronGeometry(0.18, 0);
  const ringGeo = new THREE.TorusGeometry(1.0, 0.055, 8, 28);
  const rushGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0.5, 0, 0, -0.5, 0, -1, 0, 0], 3));
  const sparkGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
  const handGeo = new THREE.CylinderGeometry(0.09, 0.11, 0.68, 8);

  const fireCoreMat = new THREE.MeshBasicMaterial({ color: 0xffc84a });
  const fireOuterMat = new THREE.MeshBasicMaterial({ color: 0xff4c12, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending });
  const noteMat = new THREE.MeshBasicMaterial({ color: 0x35e0c0 });
  const handMat = new THREE.MeshStandardMaterial({ color: 0xaab892, emissive: 0x455236, emissiveIntensity: 0.35, roughness: 0.65 });

  const drawGear = createGear(scene, { glow: glowTex, emblem: makeOrphicEmblemTex(false) });
  const shotGroup = new THREE.Group();
  scene.add(shotGroup);

  // Reusable dynamic FX state (including kvlt roses & floating hearts tossed by Saad's goths!)
  const pops = new Float32Array(COLS);
  const hops = new Float32Array(COLS);
  const dips = { balL: 0, balR: 0, rig: 0, ampPulse: 0 };
  let sparks = [];
  let rings = [];
  let rushes = [];
  let falling = [];
  let props3d = []; // Tossed roses & floating hearts from Saad's goths!
  let words = [];
  let t = 0;
  let cryCD = 0;
  let soloFxCD = 0;
  let shake = 0;
  let flash = 0;
  let dark = 0;
  const css = (hex) => `#${hex.toString(16).padStart(6, '0')}`;
  const marks = { clem: pictures('./assets/art_shot_1.png?v=13', 4) }; for (const id in marks) scene.add(marks[id]); const markAt = new THREE.Object3D();
  const mapleTex = mapleLeaf();
  const mapleGeo = new THREE.PlaneGeometry(0.56, 0.56);
  const mapleMat = new THREE.MeshBasicMaterial({ map: mapleTex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const behind = [0, 1].map(() => { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); h.scale.set(8.5, 7, 1); scene.add(h); return h; }); const tone = new THREE.Color();

  // ---------- TRUE 3D VOLUMETRIC ACTIVE BOSS SPECIAL FX (Zero per-frame allocations!) ----------
  const HOOK_SEGS = 16;
  const HOOK_SIDES = 6;
  function makeBossFxSlot() {
    const grp = new THREE.Group();
    scene.add(grp);

    // 1. Adam's 3D Fusion Cannon Plasma Beam (blazing core + pulsing molten outer sheath + muzzle flare ring)
    const beamGrp = new THREE.Group();
    const beamCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 1, 12).rotateZ(Math.PI * 0.5),
      new THREE.MeshBasicMaterial({ color: 0xfff8cc, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    );
    const beamOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.40, 0.34, 1, 14).rotateZ(Math.PI * 0.5),
      new THREE.MeshBasicMaterial({ color: 0xff6a14, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    );
    const beamMuzzle = new THREE.Mesh(
      new THREE.TorusGeometry(0.44, 0.08, 8, 20).rotateY(Math.PI * 0.5),
      new THREE.MeshBasicMaterial({ color: 0xffcf52, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    );
    beamGrp.add(beamOuter, beamCore, beamMuzzle);
    beamGrp.visible = false;
    grp.add(beamGrp);

    // 2. Clem's 3D Volumetric Screaming Rift (GLSL acoustic wave ribbon + soft feathered edges + two shattered anchor rings)
    const riftMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
      uniforms: { uTime: { value: 0 }, uPower: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uPower;
        void main() {
          float edgeX = smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.90, vUv.x);
          float edgeY = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
          float w1 = sin(vUv.x * 26.0 - uTime * 28.0) * 0.11 * uPower;
          float w2 = sin(vUv.x * 48.0 + uTime * 36.0) * 0.055 * uPower;
          float d1 = abs(vUv.y - 0.5 - w1);
          float d2 = abs(vUv.y - 0.5 + w2);
          float core = exp(-d1 * 18.0) * 1.15 + exp(-d2 * 24.0) * 0.72;
          float aura = exp(-abs(vUv.y - 0.5) * 4.2) * 0.58;
          vec3 col = mix(vec3(0.88, 0.08, 0.34), vec3(1.0, 0.88, 0.94), clamp(core * 0.78, 0.0, 1.0));
          float alpha = clamp((core + aura) * edgeX * edgeY * uPower, 0.0, 0.94);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const riftMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), riftMat);
    riftMesh.visible = false;
    const riftFlareMat = new THREE.MeshBasicMaterial({ color: 0xff5a8a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const riftRingA = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 8, 20), riftFlareMat);
    const riftRingB = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 8, 20), riftFlareMat);
    riftRingA.visible = riftRingB.visible = false;
    grp.add(riftMesh, riftRingA, riftRingB);

    // 3. Saad's 3D Whipping Neon Hook Tentacle (live-curved 6-sided tapered 3D tube + glowing grapple orb)
    const hVerts = (HOOK_SEGS + 1) * HOOK_SIDES;
    const hPos = new Float32Array(hVerts * 3);
    const hIdx = [];
    for (let s = 0; s < HOOK_SEGS; s += 1) {
      for (let k = 0; k < HOOK_SIDES; k += 1) {
        const a = s * HOOK_SIDES + k;
        const b = s * HOOK_SIDES + ((k + 1) % HOOK_SIDES);
        hIdx.push(a, b, a + HOOK_SIDES, b, b + HOOK_SIDES, a + HOOK_SIDES);
      }
    }
    const hookGeo = new THREE.BufferGeometry();
    hookGeo.setAttribute('position', new THREE.BufferAttribute(hPos, 3));
    hookGeo.setIndex(hIdx);
    const hookMesh = new THREE.Mesh(hookGeo, new THREE.MeshBasicMaterial({ color: 0xe63580, transparent: true, opacity: 0.94, toneMapped: false }));
    hookMesh.frustumCulled = false;
    hookMesh.visible = false;
    const hookTip = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffa6d2, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    );
    hookTip.visible = false;
    grp.add(hookMesh, hookTip);

    return { beamGrp, beamCore, beamOuter, beamMuzzle, riftMesh, riftMat, riftRingA, riftRingB, riftFlareMat, hookMesh, hookGeo, hookTip };
  }
  const bossFx = [makeBossFxSlot(), makeBossFxSlot()];
  const _hx = new THREE.Vector3(); const _hy = new THREE.Vector3(); const _ht = new THREE.Vector3(); const _hn = new THREE.Vector3(); const _hb = new THREE.Vector3();

  // ---------- 3D GUARD SHIELD & STATUS HALOS (Block Bubble, Bruised/Break Stars, Clem Ink-Daze Halo!) ----------
  const shieldGeo = new THREE.SphereGeometry(1.06, 16, 12);
  const shieldRimGeo = new THREE.TorusGeometry(1.06, 0.036, 8, 28);
  const starGeo = new THREE.OctahedronGeometry(0.11, 0);
  const dazeRingGeo = new THREE.TorusGeometry(0.56, 0.032, 6, 22);
  const inkOrbGeo = new THREE.SphereGeometry(0.085, 8, 6);

  // ---------- 3D GUARD SHIELD, EMPTY-GUARD RING, DYE-HARD PICK MARK & STATUS HALOS ----------
  const dyePickShape = new THREE.Shape();
  dyePickShape.moveTo(0, -0.26);
  dyePickShape.bezierCurveTo(0.24, -0.02, 0.24, 0.20, 0.12, 0.24);
  dyePickShape.bezierCurveTo(0.04, 0.26, -0.04, 0.26, -0.12, 0.24);
  dyePickShape.bezierCurveTo(-0.24, 0.20, -0.24, -0.02, 0, -0.26);
  const dyePickGeo = new THREE.ShapeGeometry(dyePickShape, 10);
  const emptyGuardGeo = new THREE.RingGeometry(0.46, 0.56, 18).rotateX(-Math.PI * 0.5);

  const combatFx = [0, 1].map(() => {
    const shieldGrp = new THREE.Group();
    const shieldFill = new THREE.Mesh(shieldGeo, new THREE.MeshBasicMaterial({ color: 0x35e0c0, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const shieldRim = new THREE.Mesh(shieldRimGeo, new THREE.MeshBasicMaterial({ color: 0x9ef8e8, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    shieldGrp.add(shieldFill, shieldRim);
    shieldGrp.visible = false;
    scene.add(shieldGrp);

    // Visibly empty guard floor ring when crouched with depleted/rearming shield
    const emptyRing = new THREE.Mesh(emptyGuardGeo, new THREE.MeshBasicMaterial({ color: 0xff6a54, transparent: true, opacity: 0.52, depthWrite: false, side: THREE.DoubleSide }));
    emptyRing.visible = false;
    scene.add(emptyRing);

    // Saad Dye Hard: floating emerald guitar-pick mark on a direct-dye-hit rival (2s window!)
    const markGrp = new THREE.Group();
    const markPick = new THREE.Mesh(dyePickGeo, new THREE.MeshBasicMaterial({ color: 0x26ffba, transparent: true, opacity: 0.92, side: THREE.DoubleSide, toneMapped: false }));
    const markRing = new THREE.Mesh(new THREE.RingGeometry(0.29, 0.35, 18), new THREE.MeshBasicMaterial({ color: 0x8effdc, transparent: true, opacity: 0.75, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    markGrp.add(markPick, markRing);
    markGrp.visible = false;
    scene.add(markGrp);

    // Orbiting cartoon Bruise / Guard-Break stars
    const starGrp = new THREE.Group();
    const stars = [0, 1, 2].map((k) => {
      const m = new THREE.Mesh(starGeo, new THREE.MeshBasicMaterial({ color: k % 2 ? 0xffe45e : 0xb882ff, toneMapped: false }));
      starGrp.add(m);
      return m;
    });
    starGrp.visible = false;
    scene.add(starGrp);

    // Swirling dark-crimson Clem Ink-Daze halo
    const dazeGrp = new THREE.Group();
    const dazeRingA = new THREE.Mesh(dazeRingGeo, new THREE.MeshBasicMaterial({ color: 0xe62058, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    const dazeRingB = new THREE.Mesh(dazeRingGeo, new THREE.MeshBasicMaterial({ color: 0x260814, transparent: true, opacity: 0.88, depthWrite: false }));
    dazeRingA.rotation.x = Math.PI * 0.44;
    dazeRingB.rotation.x = Math.PI * 0.56;
    dazeRingB.scale.setScalar(1.12);
    const orbs = [0, 1, 2].map(() => {
      const om = new THREE.Mesh(inkOrbGeo, new THREE.MeshBasicMaterial({ color: 0xff3b74, toneMapped: false }));
      dazeGrp.add(om);
      return om;
    });
    dazeGrp.add(dazeRingA, dazeRingB);
    dazeGrp.visible = false;
    scene.add(dazeGrp);

    return { shieldGrp, shieldFill, shieldRim, shieldFlash: 0, emptyRing, markGrp, markPick, markRing, starGrp, stars, dazeGrp, dazeRingA, dazeRingB, orbs };
  });

  const paws = Array.from({ length: 6 }, () => { const m = catPaw(); m.visible = false; scene.add(m); return m; });
  const strides = [0, 0]; // how far each boss has walked since its last footfall
  // Embers rise around a boss for as long as it is there. All of them are one drawing.
  const EMBERS = 70; const emberGeo = new THREE.BufferGeometry(); emberGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(EMBERS * 3).fill(-99), 3)); emberGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(EMBERS * 3), 3));
  const embers = Array.from({ length: EMBERS }, () => ({ left: 0, full: 1, x: 0, y: -99, z: 0, vx: 0, vy: 0, hex: 0 })); const emberCloud = new THREE.Points(emberGeo, new THREE.PointsMaterial({ size: 0.13, map: glowTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); emberCloud.frustumCulled = false; scene.add(emberCloud);
  const ember = (x, y, hex, up = 1) => { const e = embers.find((q) => q.left <= 0); if (e) Object.assign(e, { left: rand(0.7, 1.6), x: x + rand(-1.5, 1.5), y: y + rand(0, 1.2), z: rand(-0.8, 1.2), vx: rand(-0.4, 0.4), vy: rand(1.2, 3) * up, hex }), e.full = e.left; };
  let slow = 0;
  let bang = { x: 0, y: 0, left: 0, col: 0xffe0a0, k: 0 };
  let dots = 1;
  let inked = false;
  const camState = { x: 0, y: 2.2, z: 24, covered: 0 };
  let covered = 0; let barred = 0; let beside = 0; let touchPad = false;
  const _proj = new THREE.Vector3();

  // Cute 3D heart & tossed-rose meshes for Saad's goth fans (kvlt/goths.js!)
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, -0.14);
  heartShape.bezierCurveTo(0.22, 0.02, 0.22, 0.22, 0.08, 0.22);
  heartShape.bezierCurveTo(0.02, 0.22, 0, 0.14, 0, 0.12);
  heartShape.bezierCurveTo(0, 0.14, -0.02, 0.22, -0.08, 0.22);
  heartShape.bezierCurveTo(-0.22, 0.22, -0.22, 0.02, 0, -0.14);
  const heartGeo = new THREE.ShapeGeometry(heartShape, 10);
  const heartMats = [
    new THREE.MeshBasicMaterial({ color: 0xff3b68, side: THREE.DoubleSide }),
    new THREE.MeshBasicMaterial({ color: 0xff8ab8, side: THREE.DoubleSide }),
    new THREE.MeshBasicMaterial({ color: 0x9c78d8, side: THREE.DoubleSide }),
  ];
  // ---------- SIGNATURE PROJECTILES & BOSS HAZARD GEOMETRIES ----------
  // 1. Saad's Hair Color Dye Squeeze Bottle (emerald-teal bottle + white label + nozzle + glowing paint aura!)
  const dyeBottleGeo = new THREE.CylinderGeometry(0.13, 0.145, 0.36, 12);
  const dyeLabelGeo = new THREE.CylinderGeometry(0.138, 0.142, 0.15, 12);
  const dyeNozzleGeo = new THREE.ConeGeometry(0.085, 0.22, 10);
  const dyeSplashGeo = new THREE.SphereGeometry(0.24, 10, 8);
  const dyeMatGreen = new THREE.MeshToonMaterial({ color: 0x0ee89e, emissive: 0x068c60, emissiveIntensity: 0.45, gradientMap: TOON_GRADIENT });
  const dyeMatBack = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const dyeMatLabel = new THREE.MeshBasicMaterial({ color: 0xf4faf8 });
  const dyeMatNozzle = new THREE.MeshToonMaterial({ color: 0x12161c, gradientMap: TOON_GRADIENT });
  const dyeMatAura = new THREE.MeshBasicMaterial({ color: 0x18f5b2, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending });

  // 2. Adam's Flying Chibi Kittens (crowd_cat.png head + pointy ears + plump body + outstretched flying paws + curled tail!)
  const kitHeadGeo = makeChibiHeadGeo(0.22);
  const kitBodyGeo = new THREE.CapsuleGeometry(0.13, 0.20, 6, 10);
  const kitEarGeo = new THREE.ConeGeometry(0.075, 0.16, 4);
  const kitPawGeo = new THREE.SphereGeometry(0.055, 8, 6);
  const kitTailGeo = new THREE.CapsuleGeometry(0.032, 0.20, 4, 6);
  const kitHeadMats = [
    toonMat(0xffffff, texCat), // Classic black Orphic kitten
    toonMat(0xffbe74, texCat), // Ginger tabby kitten
    toonMat(0xe8eef4, texCat), // Tuxedo / silver kitten
    toonMat(0xffe0b8, texCat), // Cream kitten
  ];
  const kitBodyMats = [toonMat(0x181620), toonMat(0xe47a28), toonMat(0x282c38), toonMat(0xf4ebe0)];

  function buildFlyingKitten(variant) {
    const kg = new THREE.Group();
    const v = Math.abs(variant) % kitHeadMats.length;
    const bm = kitBodyMats[v];
    const head = new THREE.Mesh(kitHeadGeo, kitHeadMats[v]);
    head.position.set(0.15, 0.08, 0);
    kg.add(head);
    for (const ez of [-0.11, 0.11]) {
      const ear = new THREE.Mesh(kitEarGeo, bm);
      ear.position.set(0.15, 0.28, ez);
      ear.rotation.x = ez > 0 ? 0.28 : -0.28;
      kg.add(ear);
    }
    const body = new THREE.Mesh(kitBodyGeo, bm);
    body.rotation.z = Math.PI * 0.5;
    body.position.set(-0.08, 0.0, 0);
    kg.add(body);
    for (const [px, py, pz] of [[0.06, -0.11, 0.09], [0.06, -0.11, -0.09], [-0.22, -0.10, 0.09], [-0.22, -0.10, -0.09]]) {
      const paw = new THREE.Mesh(kitPawGeo, bm);
      paw.position.set(px, py, pz);
      kg.add(paw);
    }
    const tail = new THREE.Mesh(kitTailGeo, bm);
    tail.position.set(-0.28, 0.12, 0);
    tail.rotation.z = 0.72;
    kg.add(tail);
    return kg;
  }

  // 3. Clem's Flying Framed Dark-Art Projectiles (gold ornate 3D picture frames + 3 hand-painted gothic artworks!)
  const artFrameGeo = new THREE.BoxGeometry(0.56, 0.64, 0.07);
  const artFaceGeo = new THREE.PlaneGeometry(0.46, 0.54);
  const artFrameMat = new THREE.MeshStandardMaterial({ color: 0xd4a23e, roughness: 0.28, metalness: 0.72 });
  const artFaceMats = texArts.map((tx) => new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide }));
  const artHaloMat = new THREE.MeshBasicMaterial({ color: 0xe62052, transparent: true, opacity: 0.40, blending: THREE.AdditiveBlending });

  const tennisGeo = new THREE.SphereGeometry(0.17, 18, 14); const tennisMat = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#b9d615'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#f8f8ec'; g.lineWidth = 5; g.beginPath(); for (let x = 0; x <= 128; x += 2) g[x ? 'lineTo' : 'moveTo'](x, 32 + Math.sin((x / 128) * Math.PI * 4) * 17); g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshToonMaterial({ map: t, gradientMap: TOON_GRADIENT, emissive: 0x7f9a00, emissiveIntensity: 0.35 }); })(); const tennisTail = new THREE.MeshBasicMaterial({ color: 0xd4e83a, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false });
  const chunkGeo = new THREE.BoxGeometry(0.42, 0.12, 0.2);
  // Jassmin's pepper, the fire it starts, and what the street cat leaves in the air
  const pepperGeo = chili().map((g) => g.translate(-0.42, 0.04, 0).scale(0.6, 0.72, 0.72)); const pepperMats = chiliLook(); const pepperTail = new THREE.MeshBasicMaterial({ color: 0xff5a1c, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const flameTex = makeCanvasTex(64, 96, (g) => { for (const [k, c] of [[1, 'rgba(214,28,4,.85)'], [0.7, 'rgba(255,106,10,.95)'], [0.4, 'rgba(255,222,110,1)']]) { g.fillStyle = c; g.beginPath(); g.moveTo(32 + 6 * k, 92 - 86 * k); g.bezierCurveTo(32 + 34 * k, 92 - 44 * k, 32 + 26 * k, 92, 32, 92); g.bezierCurveTo(32 - 28 * k, 92, 32 - 30 * k, 92 - 38 * k, 32 + 6 * k, 92 - 86 * k); g.fill(); } });
  const flames = [0, 1].map(() => Array.from({ length: 9 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, transparent: true, depthWrite: false, toneMapped: false })); m.visible = false; scene.add(m); return m; }));
  const clawTex = makeCanvasTex(128, 128, (g) => { for (const [w, c] of [[13, '#4a0508'], [8, '#ff5a3c'], [3.6, '#fff6e6']]) for (let i = 0; i < 3; i += 1) { const x = 34 + i * 27; g.fillStyle = c; g.beginPath(); g.moveTo(x + 24, 6 + i * 5); g.quadraticCurveTo(x + 14 + w, 62, x - 20, 120 - (2 - i) * 5); g.quadraticCurveTo(x + 6 - w, 58, x + 24, 6 + i * 5); g.fill(); } }); const clawGeo = new THREE.PlaneGeometry(1, 1); let claws = [];
  function spawnClaws(wx, wy, way, size) { const m = new THREE.Mesh(clawGeo, new THREE.MeshBasicMaterial({ map: clawTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.position.set(wx, wy, 1.35); m.rotation.z = rand(-0.35, 0.35); m.userData.size = size; m.scale.set(way * size, size, 1); fxGroup.add(m); claws.push({ m, left: 0.36, max: 0.36 }); }
  // A rose: petals wrapped round each other, a stem with thorns and two leaves.
  const petal = (r, tilt, turn, y) => new THREE.SphereGeometry(r, 7, 6, 0, Math.PI * 0.95, 0, Math.PI * 0.62).rotateX(Math.PI + tilt).rotateY(turn).translate(0, y, 0);
  const roseBudGeo = mergeGeometries([...[0, 2.1, 4.2].map((a) => petal(0.09, 0.05, a, 0.02)), ...[0.9, 2.5, 4.0, 5.5].map((a) => petal(0.135, 0.38, a, 0))]);
  const roseStemGeo = mergeGeometries([new THREE.CylinderGeometry(0.014, 0.018, 0.5, 5).translate(0, -0.1, 0), ...[-0.2, -0.02].map((y, k) => new THREE.ConeGeometry(0.012, 0.05, 4).rotateZ(k ? 1.4 : -1.4).translate(k ? -0.03 : 0.03, y, 0)), ...[-1, 1].map((d) => new THREE.SphereGeometry(0.075, 6, 5).scale(1.35, 0.18, 0.62).rotateZ(d * 0.55).translate(d * 0.1, -0.12 + d * 0.05, 0))]);
  const roseStemMat = new THREE.MeshToonMaterial({ color: 0x2f5a2c, gradientMap: TOON_GRADIENT });
  const roseBudMats = [0x8e0f1e, 0x6d0a18].map((color) => new THREE.MeshToonMaterial({ color, gradientMap: TOON_GRADIENT, emissive: color, emissiveIntensity: 0.25, side: THREE.DoubleSide }));

  function spawnHeart(wx, wy) {
    if (still() || props3d.length > 48) return;
    const m = new THREE.Mesh(heartGeo, pickOne(heartMats));
    m.position.set(wx + rand(-0.8, 0.8), wy + rand(0.2, 0.9), rand(0.3, 1.4));
    m.scale.setScalar(rand(0.75, 1.25));
    fxGroup.add(m);
    props3d.push({ m, kind: 'heart', vx: rand(-0.5, 0.5), vy: rand(1.6, 2.8), ph: rand(0, 6.28), life: rand(1.1, 1.8), max: 1.8 });
  }

  function spawnRose(fromX, toX) {
    if (still() || props3d.length > 48) return;
    const g = new THREE.Group();
    const stem = new THREE.Mesh(roseStemGeo, roseStemMat);
    const bud = new THREE.Mesh(roseBudGeo, pickOne(roseBudMats));
    bud.position.y = 0.16; g.scale.setScalar(1.5);
    g.add(stem, bud);
    g.position.set(fromX, toWorldY(PIT) - 0.1, rand(0.2, 1.0));
    fxGroup.add(g);
    const dx = toX - fromX;
    props3d.push({ m: g, kind: 'rose', vx: dx * 1.15, vy: rand(7.8, 10.2), spin: rand(-7, 7), life: 2.2, max: 2.2 });
  }

  function spawnMaple(wx, wy, vxBase = 0) {
    if (still() || props3d.length > 56) return;
    const m = new THREE.Mesh(mapleGeo, mapleMat);
    m.position.set(wx + rand(-0.6, 0.6), wy + rand(0.3, 1.8), rand(-0.2, 0.9));
    m.scale.setScalar(rand(0.75, 1.35));
    fxGroup.add(m);
    props3d.push({ m, kind: 'maple', vx: vxBase + rand(-1.4, 1.4), vy: rand(1.1, 3.0), spin: rand(-6, 6), ph: rand(0, 6.28), life: rand(0.85, 1.45), max: 1.45 });
  }

  function spawnSparks(wx, wy, count, hex, speed = 4.2, life = 0.55, big = 1) {
    if (still()) count = Math.min(count, 4);
    const mat = new THREE.MeshBasicMaterial({ color: hex });
    for (let i = 0; i < count && sparks.length < 180; i += 1) {
      const m = new THREE.Mesh(sparkGeo, mat);
      m.position.set(wx, wy, rand(-0.3, 0.5));
      m.scale.setScalar(big * rand(0.6, 1.4));
      fxGroup.add(m);
      const a = rand(0, Math.PI * 2);
      const v = rand(0.25, 1) * speed;
      sparks.push({ m, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1.4, vz: rand(-1.5, 2.0), life: rand(0.3, 1) * life, max: life });
    }
  }

  function spawnRing(wx, wy, hex, flat = false) {
    const mat = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    const m = new THREE.Mesh(ringGeo, mat);
    m.position.set(wx, wy, 0.35);
    if (flat) m.rotation.x = Math.PI * 0.48;
    m.scale.setScalar(0.2);
    fxGroup.add(m);
    rings.push({ m, left: 0.34, max: 0.34, flat });
  }

  // One thin line left hanging in the air behind somebody who dashes: thick at the front, a point at the back.
  function spawnRush(wx, wy, way, hex) {
    const mat = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const m = new THREE.Mesh(rushGeo, mat);
    m.userData.rush = true;
    m.position.set(wx - way * rand(0.35, 0.8), wy, rand(-0.35, 0.45));
    m.scale.set(way * rand(1.0, 2.1), rand(0.05, 0.12), 1);
    fxGroup.add(m);
    rushes.push({ m, left: 0.2, max: 0.2 });
  }

  function word(x, y, text, c, size = 16, life = 1.0) {
    words.push({ x, y, text, c, size, life, full: life });
    if (words.length > 8) words.shift();
  }

  function projectToScreen(wx, wy, wz = 0) {
    _proj.set(wx, wy, wz).project(camera);
    return [(0.5 + _proj.x * 0.5) * sharp.width, (0.5 - _proj.y * 0.5) * sharp.height];
  }

  // Player indicator triangle mesh floating smoothly over own fighter
  const meArrow = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.32, 3),
    new THREE.MeshBasicMaterial({ color: 0x35e0c0 }),
  );
  meArrow.rotation.x = Math.PI;
  meArrow.visible = false;
  scene.add(meArrow);

  let maxRatio = 1; let tier = 0; let samples = 0; let slowFrames = 0; let elapsed = 0;
  const applyQuality = () => {
    renderer.setPixelRatio(Math.min(maxRatio, [2, 1.5, 1][tier]));
    const want = tier === 0 && !touchPad ? 2048 : 1024;
    if (keyLight.shadow.mapSize.x !== want) {
      keyLight.shadow.mapSize.set(want, want / 2);
      keyLight.shadow.map?.dispose();
      keyLight.shadow.map = null;
    }
    keyLight.castShadow = tier !== 2;
  };
  function keepUp(dt) {
    if (dt <= 0 || dt > 0.25) return;
    elapsed += dt;
    samples += 1;
    if (dt > 0.020) slowFrames += 1;
    if (elapsed < 2) return;
    if (slowFrames > samples * 0.22 && tier < 2) tier += 1;
    else if (elapsed < 12 && tier > 0 && slowFrames < samples * 0.03) return;
    else if (slowFrames < samples * 0.03 && tier > 0) tier -= 1;
    else { elapsed = samples = slowFrames = 0; return; }
    elapsed = samples = slowFrames = 0;
    applyQuality();
  }

  return {
    size(cw, ch, k) {
      dots = k;
      sharp.width = Math.max(1, Math.round(cw * k));
      sharp.height = Math.max(1, Math.round(ch * k));
      maxRatio = k;
      applyQuality();
      renderer.setSize(Math.max(1, cw), Math.max(1, ch), false);
      camera.aspect = Math.max(0.2, cw / Math.max(1, ch));
      camera.updateProjectionMatrix();
    },
    get fine() { return renderer.getPixelRatio(); },
    get stats() { return { ...renderer.info.memory, ...renderer.info.render, tier }; },
    keepUp,
    meet: fighters.meet, ready: fighters.ready, lost: fighters.lost,
    get cam() { return camState; },
    // how much of the lower edge lies under the score boxes, of the upper edge under the menu bar, of the right side under the round buttons
    keepClear(px, top = 0, right = 0, pad = false) { covered = px; barred = top; beside = right; if (touchPad !== pad) { touchPad = pad; applyQuality(); } },

    event(what, who, x, y, s, k = 0) {
      fighters.event(what, who, k);
      const wx = toWorldX(x);
      const wy = toWorldY(y);
      const tint = who >= 0 ? TINT[s.who[who]] : '#f3cf7c';
      const tintHex = who >= 0 ? TINT_HEX[s.who[who]] : 0xf3cf7c;
      const foeHex = who >= 0 ? TINT_HEX[s.who[1 - who]] : 0xffffff;
      const c = Math.floor(x / COL);
      const near = (far, h) => {
        for (let q = Math.max(0, c - far); q <= Math.min(COLS - 1, c + far); q += 1) {
          hops[q] = Math.max(hops[q], h - Math.abs(q - c) * 0.08);
        }
      };

      if (what === 'cling') spawnSparks(wx, wy, 7, 0xffd86a, 2.2, 0.4, 0.8);
      if (what === 'jump') spawnSparks(wx, wy, 6, 0xa89f8c, 2.0, 0.35, 0.8);
      if (what === 'land') {
        spawnSparks(wx, wy, 5 + k * 2, 0xa89f8c, 2.5, 0.35, 0.9);
        const amt = 0.09 + k * 0.03;
        for (const bm of balMeshes) {
          if (Math.abs(y - bm.spec.y) < 6 && Math.abs(x - bm.spec.cx) < bm.spec.w * 0.6) bm.dip = Math.max(bm.dip, amt);
        }
        for (const rm of rigMeshes) {
          if (Math.abs(y - rm.spec.y) < 6) rm.dip = Math.max(rm.dip, amt * 1.15);
        }
        for (const am of ampMeshes) {
          if (Math.abs(y - am.spec.y) < 6 && Math.abs(x - am.spec.cx) < am.spec.w * 0.6) dips.ampPulse = Math.max(dips.ampPulse, 0.95);
        }
      }
      if (what === 'flip') { spawnRing(wx, wy, tintHex, true); spawnSparks(wx, wy, 7, tintHex, 2.8, 0.35); }
      if (what === 'roll') spawnSparks(wx, wy, 8, 0xa89f8c, 2.8, 0.4);
      if (what === 'dash' && s.p[who].ground) spawnSparks(wx - s.p[who].way * 0.4, wy + 0.05, 9, 0xa89f8c, 2.6, 0.4, 0.9); // dust where the foot pushed off
      if (what === 'hurt') {
        const isBossAttacker = who >= 0 && !!s.p[1 - who]?.solo;
        spawnSparks(wx, wy, (10 + k * 2) + (isBossAttacker ? 12 : 0), foeHex, 5.2 + k * 0.3 + (isBossAttacker ? 1.8 : 0), 0.55 + (isBossAttacker ? 0.15 : 0), k > 8 || isBossAttacker ? 1.55 : 1.0);
        spawnSparks(wx, wy, isBossAttacker ? 10 : 6, 0xffffff, 4.8, 0.38, isBossAttacker ? 1.35 : 1.1);
        spawnRing(wx, wy, isBossAttacker ? foeHex : 0xffffff, false);
        if (isBossAttacker) spawnRing(wx, wy, 0xffffff, false);
        shake = Math.max(shake, (isBossAttacker ? 0.36 : 0.10) + k * 0.04);
        bang = { x: wx, y: wy, left: isBossAttacker ? 0.25 : 0.18, col: foeHex, k: Math.min(14, k + (isBossAttacker ? 4 : 0)) };
        if (k > 6 || isBossAttacker) dips.ampPulse = Math.max(dips.ampPulse, isBossAttacker ? 1.35 : 1.0);
      }
      if (what === 'spring') {
        const hitPad = springMeshes.find((sm) => Math.abs(sm.spec.cx - x) < 28 && Math.abs(sm.spec.y - y) < 8);
        if (hitPad) hitPad.pop = 1.0;
        spawnSparks(wx, wy + 0.16, 16, 0x38f2d4, 5.2, 0.45, 1.05);
        spawnRing(wx, wy + 0.14, 0x38f2d4, true);
        dips.ampPulse = Math.max(dips.ampPulse, 0.9);
      }
      if (what === 'smash') {
        // Boss shattered a platform into flying 3D steel & gold debris chunks!
        shake = still() ? 0 : 0.65;
        dips.ampPulse = 1.4;
        spawnSparks(wx, wy, 30, 0xffc850, 7.2, 0.72, 1.35);
        spawnRing(wx, wy, 0xffb84a, false);
        word(x, y - 34, 'SMASHED!', '#ffd86a', 19, 1.0);
        if (!still()) {
          for (let q = 0; q < 9; q += 1) {
            const mat = q % 3 === 0 ? mats.goldRail : (q % 2 === 0 ? mats.steel : mats.tolex);
            const block = new THREE.Mesh(chunkGeo, mat);
            block.position.set(wx + rand(-1.8, 1.8), wy + rand(-0.3, 0.3), rand(-0.2, 0.8));
            block.scale.set(rand(0.9, 1.9), rand(0.9, 1.8), rand(0.8, 1.6));
            fxGroup.add(block);
            falling.push({ m: block, vx: rand(-6.5, 6.5), vy: rand(3.5, 9.5), rx: rand(-10, 10), rz: rand(-10, 10) });
          }
        }
      }
      if (what === 'block') {
        if (who >= 0 && combatFx[who]) combatFx[who].shieldFlash = 0.22;
        spawnSparks(wx, wy, 12, 0x9cf4ff, 4.4, 0.36, 0.95);
        spawnRing(wx, wy, 0x8ef2ff, false);
        shake = Math.max(shake, 0.14);
        word(x, y - 34, 'BLOCK!', '#9ef4ff', 13, 0.65);
      }
      if (what === 'break') {
        spawnSparks(wx, wy, 26, 0xff5a48, 6.4, 0.65, 1.3);
        spawnRing(wx, wy, 0xff5a48, false);
        shake = 0.56;
        bang = { x: wx, y: wy, left: 0.24, col: 0xff5a48, k: 12 };
        word(x, y - 42, 'GUARD BREAK!', '#ff6252', 20, 1.25);
      }
      if (what === 'empty') {
        spawnSparks(wx, wy, 10, 0xff7058, 3.2, 0.35, 0.85);
        word(x, y - 34, 'SHIELD EMPTY', '#ff8e7a', 12, 0.75);
      }
      if (what === 'dyePop') {
        spawnSparks(wx, wy, 24, 0x26ffba, 5.8, 0.55, 1.15);
        spawnRing(wx, wy, 0x26ffba, false);
        shake = Math.max(shake, 0.18);
        near(3, 0.85);
        word(x, y - 34, 'DYE HARD! +9%', '#4affc8', 15, 0.95);
      }
      if (what === 'ko') {
        flash = still() ? 0 : 0.72; shake = 0.95; slow = 0.75;
        spawnSparks(wx, wy, 42, 0xffd85a, 8.8, 1.0, 1.6);
        spawnRing(wx, wy, 0xffffff, false);
        spawnRing(wx, wy, tintHex, false);
        word(x, y - 48, 'K.O.!', '#ffe46a', 30, 1.4);
      }
      if (what === 'miss') {
        spawnSparks(wx, wy, 16, 0xd8184c, 4.2, 0.45, 1.0);
        spawnSparks(wx, wy, 8, 0x1a0812, 3.6, 0.42, 1.2);
        word(x, y - 24, 'MISSED!', '#ff5c8a', 17, 0.95);
      }
      if (what === 'bleed') {
        spawnSparks(wx, wy, 16, 0xd8182e, 4.5, 0.5, 1.05);
        word(x, y - 34, 'SCRATCHED!', '#ff4e64', 14, 0.95);
      }
      if (what === 'scratch') {
        spawnSparks(wx, wy, 10, 0xe81c36, 3.4, 0.4, 0.9);
      }
      if (what === 'hot') { spawnSparks(wx, wy, 22, 0xff5a1c, 5.4, 0.6, 1.2); spawnSparks(wx, wy, 8, 0xffd25a, 4.4, 0.45, 1); spawnRing(wx, wy, 0xff4a14, false); word(x, y - 34, 'TOO HOT!', '#ff7a4a', 15, 0.95); }
      if (what === 'sear') spawnSparks(wx, wy, 7, 0xff6a1c, 3.4, 0.4, 0.9);
      if (what === 'douse') { spawnSparks(wx, wy, 18, 0xd8dcd8, 3.2, 0.7, 1.5); word(x, y - 44, 'PUT OUT', '#dfe8e4', 14, 0.9); }
      if (what === 'chili') spawnSparks(wx, wy, 9, 0xe8321c, 3, 0.4, 0.8);
      if (what === 'eat') { spawnSparks(wx, wy, 9, 0xff4a2a, 2.4, 0.4, 0.7); word(x, y - 26, 'YUM', '#8df0a8', 16, 1); }
      if (what === 'paint') { spawnSparks(wx, wy, 14, 0xd00e2c, 4.6, 0.55, 1.25); const said = { 1: 'FIRST COAT', 2: 'SECOND COAT', 6: 'FULL SET' }[k]; if (said) word(x, y - 40, said, '#ff6a7c', k === 6 ? 19 : 14, 0.95); }
      if (what === 'pounce') { shake = Math.max(shake, 0.2); spawnSparks(wx, wy + 0.1, 16, 0x8a8072, 4.2, 0.5, 1.2); }
      if (what === 'claw') { spawnClaws(wx, wy, s.p[who].face * (k & 1 ? 1 : -1), rand(1.9, 2.4)); spawnSparks(wx, wy, 10, 0xffe2c4, 5, 0.35, 0.9); shake = Math.max(shake, 0.24); }
      if (what === 'bruise') {
        spawnSparks(wx, wy, 16, 0xd8b8ff, 4.6, 0.48, 1.05);
        spawnRing(wx, wy, 0xffe45e, false);
        word(x, y - 34, 'BRUISED!', '#e6ceff', 14, 0.95);
      }
      if (what === 'daze') {
        spawnSparks(wx, wy, 16, 0xe62058, 4.2, 0.5, 1.05);
        spawnRing(wx, wy, 0xe62058, false);
        word(x, y - 34, 'DAZED!', '#ff6292', 14, 0.95);
      }
      if (what === 'splat') {
        addDyeSplat(x, y, k, s);
      }
      if (what === 'dye') {
        if (k >= 0 && k < 2) dyedFx[k] = 4.8;
        spawnSparks(wx, wy, 24, 0x16f5b0, 5.6, 0.6, 1.2);
        spawnRing(wx, wy, 0x16f5b0, false);
        word(x, y - 34, 'STICKY!', '#42ffbe', 14, 0.95);
        // Also coat a nearby unbroken amp cabinet grill or the stage deck right beneath the splashed victim!
        const hitAmp = fallen(s) < 2 && ampMeshes.find((am) => !(s.broken & (1 << am.idx)) && Math.abs(x - am.spec.cx) < am.spec.w * 0.58 && y >= am.spec.y - 6 && y <= FLOOR + 4);
        if (hitAmp) {
          const m = new THREE.Mesh(splatGeo, dyeSplatMat);
          m.position.set(wx, Math.max(0.45, Math.min(toWorldY(hitAmp.spec.y) - 0.35, wy)), -0.84);
          m.rotation.z = rand(0, Math.PI * 2);
          m.scale.setScalar(rand(1.05, 1.55));
          pushSplat(m, { amp: hitAmp });
        } else {
          const [ea, ez] = edges(s);
          if (x > ea + 8 && x < ez - 8) addDyeSplat(x, FLOOR, 0, s);
        }
      }
      if (what === 'combo') {
        word(x, y, `${k} hits`, tint, 15 + Math.min(10, k), 0.85);
        if (k >= 3 && who >= 0 && cryCD <= 0) {
          cryCD = 1.6;
          const id = s.who[who]; const talk = PIT_TALK[id];
          word(who === 0 ? 140 : W - 140, PIT - 36, pickOne(talk.cries), talk.tone, 14, 1.5);
          if (id === 'saad') { spawnHeart(toWorldX(130), toWorldY(PIT) + 0.5); spawnRose(toWorldX(140), wx); }
        }
      }
      if (what === 'clash') {
        spawnSparks(wx, wy, 28, 0xffe49c, 7.5, 0.65, 1.4);
        spawnRing(wx, wy, 0xffffff, false);
        shake = 0.45; dips.ampPulse = 1.2;
        bang = { x: wx, y: wy, left: 0.24, col: 0xfff0c8, k: 12 };
        word(x, y - 34, 'Clang', '#ffffff', 20, 0.85);
      }
      if (what === 'bat') { spawnSparks(wx, wy, 16, tintHex, 5.5, 0.5); word(x, y - 26, 'Returned!', tint, 16, 0.9); shake = 0.25; }
      if (what === 'burn') {
        spawnSparks(wx, wy, 14, 0xffa634, 4.0, 0.55, 1.2);
        word(x, y - 22, 'MEOW!', '#ffd26a', 13, 0.65);
      }
      if (what === 'bounce') spawnSparks(wx, wy + 0.05, 5, 0xd4e83a, 2.2, 0.28, 0.6);
      if (what === 'quake') {
        spawnSparks(wx, wy, 22, 0xd8c8a8, 5.2, 0.6, 1.3);
        spawnRing(wx, wy + 0.05, tintHex, true);
        shake = 0.5; dips.ampPulse = 1.3;
      }
      if (what === 'shoot') {
        // Saad sprays bright emerald hair dye; Adam launches kittens; Clem throws framed dark art!
        if (k === 0) spawnSparks(wx, wy, 10, 0x16f5b0, 3.8, 0.38, 1.05);
        else if (k === 2) { spawnSparks(wx, wy, 9, 0xe62058, 3.8, 0.42, 1.05); spawnSparks(wx, wy, 4, 0xf2c85c, 3.0, 0.32, 0.85); }
        else spawnSparks(wx, wy, 8, k === 4 ? 0xff4a24 : 0xffb844, 3.4, 0.32, 0.95);
      }
      if (what === 'take') { spawnSparks(wx, wy - 0.8, 20, 0xffd86a, 4.8, 0.65, 1.2); word(x, y, LASTING[GEAR[k]], '#ffd86a', 18, 1.3); }
      if (what === 'fan') {
        pops[Math.max(0, Math.min(COLS - 1, c))] = 1.3;
        if (cryCD <= 0) {
          cryCD = 1.8;
          const talk = PIT_TALK[s.who[who]] || PIT_TALK.sharkas;
          word(x, PIT - 38, talk.merch, talk.tone, 13, 1.4);
        }
      }
      if (what === 'throw') {
        near(3, 1); spawnSparks(wx, wy, 14, tintHex, 4.5, 0.5);
        if (who >= 0 && cryCD <= 0) {
          cryCD = 1.4;
          const id = s.who[who]; const talk = PIT_TALK[id];
          word(x, PIT - 42, pickOne(talk.save), talk.tone, 14, 1.4);
          if (id === 'saad') for (let h = 0; h < 3; h += 1) spawnHeart(wx, toWorldY(PIT) + 0.4);
        }
      }
      if (what === 'caught' || what === 'tug') {
        near(2, 0.7);
        if (what === 'caught' && who >= 0 && cryCD <= 0) {
          cryCD = 1.5;
          const talk = PIT_TALK[s.who[1 - who]];
          word(x, PIT - 42, pickOne(talk.carry), talk.tone, 14, 1.5);
        }
      }
      if (what === 'solo') {
        const id = who >= 0 ? s.who[who] : 'saad';
        const talk = PIT_TALK[id]; const hex = GLOW[id];
        // The floor breaks open under it.
        flash = still() ? 0 : 0.5; shake = 0.9; dips.ampPulse = 1.35;
        for (const r of [0, 1]) spawnRing(wx, wy + 0.05 + r * 0.02, hex, true);
        spawnSparks(wx, wy + 0.3, 26, hex, 8.5, 0.9, 1.3); spawnSparks(wx, wy + 0.1, 22, 0x6b6157, 6.5, 0.8, 2.2);
        if (!still()) for (let q = 0; q < 26; q += 1) ember(wx, wy, hex, 1.6);
        if (!still()) for (let q = 0; q < 7; q += 1) { const block = new THREE.Mesh(chunkGeo, mats.woodDeck); block.position.set(wx + rand(-1.3, 1.3), wy + 0.1, rand(0.2, 1.3)); block.scale.setScalar(rand(0.6, 1.5)); fxGroup.add(block); falling.push({ m: block, vx: rand(-4.5, 4.5), vy: rand(5, 10), rx: rand(-9, 9), rz: rand(-9, 9) }); }
        word(x, y - (TALL[id] ? 176 : 100), talk.boss, css(hex), 24, 1.6);
        word(who === 0 ? 145 : W - 145, PIT - 42, talk.rise, css(hex), 15, 1.8);
      }
      if (what === 'blast' || what === 'scream' || what === 'shatter') {
        shake = still() ? 0 : (what === 'shatter' ? 0.22 : 0.42);
        const col = what === 'blast' ? 0xffb326 : 0xff4571;
        spawnSparks(wx, wy, 20, col, 5.4, 0.5, 1.15);
        spawnRing(wx, wy, col, false);
        bang = { x: wx, y: wy, left: 0.24, col, k: 11 };
      }
      if (what === 'stampede') {
        shake = still() ? 0 : (k ? 0.46 : 0.26);
        spawnSparks(wx, wy, k ? 24 : 14, 0x8adfff, k ? 6.5 : 4.2, 0.55, k ? 1.3 : 1.0);
        spawnRing(wx, wy, 0x9ce6ff, false);
        for (let ml = 0; ml < (k ? 8 : 5); ml += 1) spawnMaple(wx, wy, -(s.p[who]?.aim || 1) * rand(2.5, 5.5));
        bang = { x: wx, y: wy, left: 0.22, col: 0x90deff, k: 10 };
      }
      if (what === 'frame') {
        spawnSparks(wx, wy, 10, 0xf2c85c, 3.2, 0.4, 0.9);
        spawnRing(wx, wy, 0xe64878, false);
      }
      if (what === 'grab') { shake = 0.25; spawnSparks(wx, wy, 14, 0xb8c9a0, 3.5, 0.5); }
      if (what === 'hand') spawnSparks(wx, wy, 9, 0xa89f8c, 3.0, 0.45);
      if (what === 'crack') {
        shake = 0.22;
        const [a, z] = edges(s);
        spawnSparks(toWorldX(a + 20), 0.1, 14, 0xffa836, 4.0, 0.6, 1.2);
        spawnSparks(toWorldX(z - 20), 0.1, 14, 0xffa836, 4.0, 0.6, 1.2);
      }
      if (what === 'fall') {
        shake = 0.65; near(COLS, 1);
        for (let i = CUT[who]; i < CUT[who + 1]; i += 1) {
          for (const px of [FROM + i * PIECE, TO - PIECE - i * PIECE]) {
            const pwx = toWorldX(px + PIECE * 0.5);
            const block = new THREE.Mesh(fallingDeck, mats.woodDeck);
            block.position.set(pwx, -0.35, stageZ);
            fxGroup.add(block);
            falling.push({ m: block, vy: 0, rx: rand(-2.5, 2.5), rz: rand(-2.8, 2.8) });
            spawnSparks(pwx, 0.0, 18, 0xffb84a, 4.8, 0.8, 1.3);
          }
        }
      }
      if (what === 'point') {
        flash = 0.8; shake = 0.8; slow = 0.75;
        spawnSparks(wx, wy, 48, tintHex, 8.5, 1.1, 1.6);
        spawnRing(wx, wy, 0xffffff, false);
        near(COLS, 1);
      }
      if (what === 'over') near(COLS, 1);
    },

    draw(s, dt, me = -1) {
      if (slow > 0) { slow -= dt; dt *= 0.35; }
      t += dt;
      cryCD = Math.max(0, cryCD - dt);
      soloFxCD = Math.max(0, soloFxCD - dt);
      shake = Math.max(0, shake - dt * 1.8);
      flash = Math.max(0, flash - dt * 2.4);
      bang.left = Math.max(0, bang.left - dt);
      const decay = Math.exp(-dt * 11);
      dips.ampPulse *= Math.exp(-dt * 8);
      for (const bm of balMeshes) bm.dip *= decay;
      for (const rm of rigMeshes) rm.dip *= decay;

      // Sync Procedural Venue & Stage Layout whenever s.venue changes!
      ensureVenue(s);

      // Update 3D skeletal fighters & boss transformations!
      fighters.update(s, dt, still());

      // Adam lights-out Solo atmosphere dimming
      const lampIdx = s.p.findIndex((p, i) => p.solo && s.who[i] === 'sharkas');
      const bossUp = s.p.some((p) => p.solo); // Adam's lantern puts out every other lamp, the others only dim them
      dark += ((lampIdx >= 0 ? 1 : bossUp ? 0.7 : 0) - dark) * Math.min(1, dt * (bossUp ? 16 : 4));
      hemi.intensity = 0.56 * (1 - dark * 0.62);
      keyLight.intensity = 2.05 * (1 - dark * 0.8) + flash * 1.4;
      gateLight.intensity = 26 * (1 - dark * 0.8);
      oriEnv.update(still() ? 0 : t, dark);

      // Tracking team spotlights
      for (let i = 0; i < 2; i += 1) {
        const p = s.p[i];
        spots[i].sl.color.setHex(SPOT[s.who[i]] ?? TINT_HEX[s.who[i]]);
        spots[i].sl.intensity = 15 + dark * (p.solo ? -9 : 14);
        spots[i].tgt.position.set(toWorldX(p.x), toWorldY(p.y) + 0.9, 0);
      }
      if (bang.left > 0) {
        bangLight.color.setHex(bang.col);
        bangLight.intensity = bang.left * 55;
        bangLight.position.set(bang.x, bang.y, 1.5);
      } else {
        bangLight.intensity = 0;
      }

      // Update 3D Stage Planks, Collapse Warning Glow, End-Caps, Balconies, Moving Rig & Amp Bass Pulse
      const lost = fallen(s);
      const [a, z] = edges(s);
      const next = FALLS[lost];
      const loose = next && s.round > next - WARN && s.phase === 'fight';
      const cutCount = loose && lost < 4 ? CUT[lost + 1] - CUT[lost] : 0;
      const wob = () => (loose && !still() ? rand(-0.04, 0.04) : 0);

      for (let idx = 0; idx < plankCount; idx += 1) {
        const pm = plankMeshes[idx];
        const px = FROM + idx * PIECE;
        const alive = px >= a && px < z;
        pm.grp.visible = alive;
        if (!alive) continue;
        const activeIdx = Math.round((px - a) / PIECE);
        const totalActive = Math.round((z - a) / PIECE);
        const breaking = Boolean(loose && (lost > 2 || activeIdx < cutCount || activeIdx >= totalActive - cutCount));
        pm.grp.position.x = pm.baseX + (breaking ? wob() : 0);
        pm.grp.position.y = breaking ? -Math.abs(wob()) : 0;
        pm.crack.visible = breaking;
        if (breaking) mats.crackGlow.emissiveIntensity = 1.6 + Math.sin(t * 24) * 1.1;
      }
      const hasDeck = z > a;
      capL.visible = hasDeck; capR.visible = hasDeck;
      if (hasDeck) {
        capL.position.set(toWorldX(a) - 0.14, 0, stageZ);
        capR.position.set(toWorldX(z) + 0.14, 0, stageZ);
      }
      emblemMesh.visible = lost < 4;

      const br = s.broken || 0;
      // Dynamic Procedural Balconies + spring dip (hides cleanly when shattered by a boss!)
      for (const bm of balMeshes) {
        const alive = lost < 1 && !(br & (1 << (4 + bm.idx)));
        bm.mesh.visible = alive;
        if (alive) bm.mesh.position.set(toWorldX(bm.spec.cx) + wob(), toWorldY(bm.spec.y) - bm.dip, 0);
      }
      // Dynamic Procedural Recessed Marshall Amps + 3D speaker cone bass thump!
      const th = dips.ampPulse * 0.08;
      for (const am of ampMeshes) {
        const alive = lost < 2 && !(br & (1 << am.idx));
        am.mesh.visible = alive;
        if (alive) {
          am.mesh.position.x = toWorldX(am.spec.cx) + (lost === 1 ? wob() : 0);
          const bz = am.mesh.userData.baseConeZ;
          for (const cn of am.mesh.userData.cones) cn.position.z = bz + th;
        }
      }
      // Dynamic Procedural Moving Overhead Light Rigs & Vertical Elevators!
      for (const rm of rigMeshes) {
        const alive = lost < 3 && !(br & (1 << (10 + rm.idx)));
        rm.mesh.visible = alive;
        if (alive) {
          const [rx, , ry] = rigAt(s, rm.spec);
          rm.mesh.position.set(toWorldX(rx) + (lost === 2 ? wob() : 0), toWorldY(ry) - rm.dip, 0);
        }
      }
      // Standable solid wall-jump speaker towers
      const showWalls = walls(s).length > 0;
      for (const tm of towerMeshes) tm.mesh.visible = showWalls;

      // Glowing 3D Bass-Drop Subwoofer Bounce Pads!
      const activeSprings = springs(s);
      for (const sm of springMeshes) {
        const alive = activeSprings.some((q) => Math.abs(q.cx - sm.spec.cx) < 2 && Math.abs(q.y - sm.spec.y) < 2);
        sm.mesh.visible = alive;
        sm.pop = Math.max(0, sm.pop - dt * 5.2);
        if (alive && sm.mesh.userData.springGrp) {
          const sg = sm.mesh.userData.springGrp;
          const boing = Math.sin(sm.pop * Math.PI * 2.5) * sm.pop * 0.34;
          sg.position.y = 0.11 + Math.max(-0.04, boing) + Math.sin(t * 5) * 0.015;
          sg.scale.set(1 + sm.pop * 0.16, 1 + Math.max(0, boing) * 1.4, 1 + sm.pop * 0.16);
        }
      }

      // Live soft drop-shadows projected onto whichever floor sits directly beneath each fighter!
      const curFloors = floors(s);
      for (let i = 0; i < 2; i += 1) {
        const fp = s.p[i];
        const sh = shadows[i];
        if (fp.carried || fp.y >= PIT - 2 || !fighters.ready([s.who[i]])) { sh.visible = false; continue; }
        let bestY = null;
        for (const [fl, fr, fy] of curFloors) {
          if (fp.x >= fl - 12 && fp.x <= fr + 12 && fy >= fp.y - 3 && (bestY === null || fy < bestY)) bestY = fy;
        }
        if (bestY === null) { sh.visible = false; continue; }
        const hGap = Math.max(0, bestY - fp.y);
        const k = Math.max(0.22, 1 - hGap / 180);
        sh.visible = true;
        sh.position.set(toWorldX(fp.x), toWorldY(bestY) + 0.022, fp.solo ? 0.82 : 0.44);
        const bMul = fp.solo ? 1.85 : 1.0;
        sh.scale.set(k * bMul, 1, k * bMul);
        sh.material.opacity = 0.78 * k;
      }

      // Keep 3D hair-dye splatters synced with moving rigs, balconies, amps, towers & collapsing stage planks!
      for (const sp of splats) {
        if (sp.rig) {
          sp.m.visible = lost < 3 && !(br & (1 << (10 + sp.rig.idx)));
          if (sp.m.visible) {
            const [rx, , ry] = rigAt(s, sp.rig.spec);
            sp.m.position.x = toWorldX(rx + sp.offX);
            sp.m.position.y = toWorldY(ry) - sp.rig.dip + (sp.isDrip ? sp.dripOffY : 0.018);
          }
        } else if (sp.bal) {
          sp.m.visible = lost < 1 && !(br & (1 << (4 + sp.bal.idx)));
          if (sp.m.visible) sp.m.position.y = toWorldY(sp.bal.spec.y) - sp.bal.dip + (sp.isDrip ? sp.dripOffY : 0.018);
        } else if (sp.amp) {
          sp.m.visible = lost < 2 && !(br & (1 << sp.amp.idx));
        } else if (sp.isTower) {
          sp.m.visible = showWalls;
        } else if (sp.stageX !== undefined) {
          sp.m.visible = sp.stageX >= a && sp.stageX <= z;
        }
      }
      // Dripping emerald hair-dye, crimson bleed droplets, slide dust, 3D Guard Shield & Status Halos!
      for (let i = 0; i < 2; i += 1) {
        const dp = s.p[i];
        const fxC = combatFx[i];
        const px = toWorldX(dp.x);
        const py = toWorldY(dp.y);
        const pz = dp.solo ? 0.82 : 0.44;

        // 3D Guard Shield Bubble (visible for BOTH normal fighters AND bosses — zero invisible defense! Strict Boolean for Three.js)
        fxC.shieldFlash = Math.max(0, fxC.shieldFlash - dt);
        const guarding = Boolean(dp.guard && dp.shield > 0 && !dp.carried && !dp.stun && s.phase === 'fight');
        fxC.shieldGrp.visible = guarding;
        if (guarding) {
          const frac = Math.max(0.18, dp.shield / 100);
          const bossMul = dp.solo ? 1.92 : 1.0;
          const sc = (0.72 + frac * 0.34 + fxC.shieldFlash * 0.55) * bossMul;
          // Steady low-shield amber/crimson warning below 28 shield (no strobe flickering!)
          const lowShield = dp.shield < 28;
          const col = fxC.shieldFlash > 0 ? 0xffffff : (lowShield ? 0xff5a3c : TINT_HEX[s.who[i]]);
          fxC.shieldGrp.position.set(px, py + (dp.solo ? 1.85 : 0.86), pz + 0.06);
          fxC.shieldGrp.scale.setScalar(sc);
          fxC.shieldFill.material.color.setHex(col);
          fxC.shieldFill.material.opacity = (lowShield ? 0.28 : 0.20) + fxC.shieldFlash * 0.85;
          fxC.shieldRim.material.color.setHex(col);
          fxC.shieldRim.rotation.z = t * 1.8;
        }

        // Visibly empty guard floor ring when crouched without active protection (depleted/rearming)
        const emptyGuard = Boolean(dp.low && !dp.guard && !dp.carried && !dp.stun && s.phase === 'fight');
        fxC.emptyRing.visible = emptyGuard;
        if (emptyGuard) {
          const sc = dp.solo ? 1.85 : 1.0;
          fxC.emptyRing.position.set(px, py + 0.035, pz);
          fxC.emptyRing.scale.setScalar(sc);
        }

        // Saad Dye Hard: floating emerald guitar-pick mark on direct-dye-marked rival
        const showMark = Boolean(dp.mark > 0 && !dp.carried && s.phase === 'fight');
        fxC.markGrp.visible = showMark;
        if (showMark) {
          fxC.markGrp.position.set(px, py + (dp.solo ? 3.55 : 1.72) + Math.sin(t * 7) * 0.07, pz + 0.36);
          fxC.markPick.rotation.y = t * 4.2;
          fxC.markRing.rotation.z = -t * 3.0;
          const fade = Math.min(1, dp.mark / 20);
          fxC.markGrp.scale.setScalar((dp.solo ? 1.35 : 0.95) * (0.75 + 0.25 * fade));
        }

        // Orbiting 3D Cartoon Stars when Bruised or Guard-Broken
        const showStars = Boolean((dp.bruise > 0 || dp.guardBreak > 0) && !dp.carried && s.phase === 'fight');
        fxC.starGrp.visible = showStars;
        if (showStars) {
          fxC.starGrp.position.set(px, py + (dp.solo ? 4.2 : 2.12), pz);
          fxC.stars.forEach((st, idx) => {
            const a = t * (dp.guardBreak > 0 ? 7.5 : 4.8) + idx * (Math.PI * 2 / 3);
            st.position.set(Math.cos(a) * 0.56, Math.sin(a * 2) * 0.07, Math.sin(a) * 0.34);
            st.rotation.set(t * 4, t * 5, 0);
          });
        }

        // Swirling Dark-Crimson Ink Daze Halo while Clem's Ink-Miss debuff is active!
        const showDaze = Boolean(dp.daze > 0 && !dp.carried && s.phase === 'fight');
        fxC.dazeGrp.visible = showDaze;
        if (showDaze) {
          fxC.dazeGrp.position.set(px, py + (dp.solo ? 4.0 : 2.08), pz);
          fxC.dazeRingA.rotation.z = t * 3.6;
          fxC.dazeRingB.rotation.z = -t * 2.8;
          fxC.orbs.forEach((om, idx) => {
            const a = -t * 5.2 + idx * (Math.PI * 2 / 3);
            om.position.set(Math.cos(a) * 0.62, Math.sin(a * 1.5) * 0.14, Math.sin(a) * 0.38);
          });
        }

        // On fire: tongues of flame lick up all over them
        flames[i].forEach((m, k) => {
          m.visible = Boolean(dp.hot > 0 && s.phase === 'fight'); if (!m.visible) return; const f = ((still() ? 0.35 : t * (1.5 + (k % 3) * 0.3)) + k / 9) % 1; const big = dp.solo ? 1.7 : 1; const side = Math.sin(k * 2.4 + Math.floor(t * 1.5 + k / 9) * 1.7);
          m.position.set(px + side * 0.42 * big, py + (0.1 + ((k * 0.37) % 1) * 1.35 + f * 0.62) * big, pz + (k % 3 ? 0.42 : -0.3)); const h = (0.72 - f * 0.5) * big; m.scale.set(h * 0.66, h, 1); m.material.opacity = Math.min(1, f * 7) * (1 - f) * 1.1 * Math.min(1, dp.hot / 20); m.material.rotation = side * -0.18;
        });

        // Continuous droplets & slide kick dust!
        if (dyedFx[i] > 0) dyedFx[i] = Math.max(0, dyedFx[i] - dt);
        if (!still() && !s.stop) {
          if ((dyedFx[i] > 0 || dp.sticky > 0) && Math.random() < dt * 16) {
            spawnSparks(px + rand(-0.32, 0.32), py + rand(0.35, 1.55), 1, 0x14c87e, 1.5, 0.38, 0.78);
          }
          if (dp.bleed > 0 && Math.random() < dt * 14) {
            spawnSparks(px + rand(-0.28, 0.28), py + rand(0.4, 1.45), 1, 0xe01c34, 1.6, 0.4, 0.8);
          }
          if (s.who[i] === 'jassmin' && dp.eat > 14 && dp.eat < 30 && Math.random() < dt * 20) spawnSparks(px + dp.face * 0.3, py + 1.75, 1, 0xff3a1c, 1.2, 0.3, 0.5); // crumbs
          if (dp.move === SLIDE && dp.ground && Math.random() < dt * 28) {
            spawnSparks(px - dp.face * 0.3, py + 0.08, 1, 0xcabca4, 2.2, 0.32, 0.85);
          }
        }
      }

      // Cute Chibi Crowd cheer bounce, head bob, waving glowsticks & glowing pit LED territory strip!
      for (let c = 0; c < COLS; c += 1) {
        pops[c] = Math.max(0, pops[c] - dt * 3);
        hops[c] = Math.max(0, hops[c] - dt * 2.4);
      }
      const quiet = s.stop > 0 && s.p.some((p) => p.solo === 479);
      lamps.count = 0;
      for (let c = 0; c < COLS; c += 1) {
        const sx = c * COL + COL / 2;
        if (sx > a && sx < z) continue;
        const ownerId = s.who[s.fans[c]];
        lampAt.position.set(toWorldX(sx), toWorldY(PIT) - 1.67, 2.15);
        lampAt.scale.set(1, 1 + pops[c] * 3, 1);
        lampAt.updateMatrix();
        lamps.setMatrixAt(lamps.count, lampAt.matrix);
        lamps.setColorAt(lamps.count, lampCol.setHex(TINT_HEX[ownerId] || 0xf3cf7c));
        lamps.count += 1;
      }
      lamps.instanceMatrix.needsUpdate = true;
      if (lamps.instanceColor) lamps.instanceColor.needsUpdate = true;

      if (s.who.includes('jassmin') && !fanMeshes[0].jassmin) { // her people come when she does
        const fan = createJassminFans({ steps: TOON_GRADIENT, face: cMatArtistHead, head: cHeadGeo, sign: makeSignMat }); for (const fm of fanMeshes) { fm.jassmin = fan(fm.col * 2 + fm.row, fm.col + fm.row * 3); fm.grp.add(fm.jassmin); }
      }
      for (const fm of fanMeshes) {
        const underStage = fm.sx > a - 6 && fm.sx < z + 6;
        fm.grp.visible = !underStage;
        if (underStage) continue;
        const ownerId = s.who[s.fans[Math.min(COLS - 1, fm.col)]];
        for (const id in TINT_HEX) if (fm[id]) fm[id].visible = ownerId === id;
        const active = fm[ownerId] || fm.saad;
        const ph = fm.col * 1.7 + fm.row * 2.1;
        const hop = still() || quiet ? 0 : Math.max(0, Math.sin(t * 6.5 + ph)) * 0.16 + Math.sin(Math.min(1, hops[fm.col]) * Math.PI) * 0.58;
        const popScale = pops[fm.col] > 0 ? 1 + Math.sin(Math.min(1, pops[fm.col]) * Math.PI) * 0.25 : 1;
        fm.grp.position.y = fm.baseY + hop;
        active.scale.setScalar(popScale);
        if (!still() && !quiet) {
          if (active.userData.isTree) {
            active.userData.headGrp.rotation.z = Math.sin(t * 2.6 + ph) * 0.14;
          } else {
            const cheer = Math.sin(t * 8.5 + ph) * 0.34;
            active.userData.armLPivot.rotation.z = cheer;
            active.userData.armRPivot.rotation.z = -cheer;
            active.userData.headGrp.rotation.z = Math.sin(t * 4.2 + ph) * 0.12;
            if (active.userData.signMesh) {
              active.userData.signMesh.position.y = 1.12 + Math.abs(Math.sin(t * 6.5 + ph)) * 0.08;
              active.userData.signMesh.rotation.z = Math.sin(t * 5.0 + ph) * 0.10;
            }
          }
        }
      }

      // Ongoing Solo crowd frenzy: boss embers, maple leaf flutter behind Adi's Moose, and pit shouts!
      if (soloFxCD <= 0 && !still() && !quiet) {
        const up = s.p.findIndex((p) => p.solo);
        if (up >= 0) {
          soloFxCD = 0.05;
          const upId = s.who[up];
          ember(toWorldX(s.p[up].x), toWorldY(s.p[up].y), rand(0, 1) < 0.5 ? GLOW[upId] : BEHIND[upId]);
          if (upId === 'adi' && (Math.abs(s.p[up].vx) > 0.8 || s.p[up].rush > 0) && Math.random() < (s.p[up].rush > 0 ? 0.9 : 0.32)) {
            spawnMaple(toWorldX(s.p[up].x), toWorldY(s.p[up].y), -s.p[up].face * (s.p[up].rush > 0 ? 4.2 : 1.4));
          }
          if (cryCD <= 0) { cryCD = 1.9; word(up === 0 ? 140 : W - 140, PIT - 42, pickOne(PIT_TALK[upId].cries), css(GLOW[upId]), 14, 1.4); }
        }
      }
      // Every step of a boss is felt.
      s.p.forEach((p, i) => { if (!p.solo || !p.ground || s.stop) return; strides[i] += Math.abs(p.vx) * dt * 60; if (strides[i] < 62) return; strides[i] = 0; shake = Math.max(shake, 0.16); dips.ampPulse = Math.max(dips.ampPulse, 0.7); spawnSparks(toWorldX(p.x), toWorldY(p.y) + 0.05, 7, 0x8a8072, 2.8, 0.4, 1.2); });
      const [ep, ec] = [emberGeo.attributes.position, emberGeo.attributes.color];
      embers.forEach((e, i) => { if (e.left > 0) { e.left -= dt; e.x += (e.vx + Math.sin(t * 5 + i) * 0.5) * dt; e.y += e.vy * dt; } ep.setXYZ(i, e.x, e.left > 0 ? e.y : -99, e.z); tone.setHex(e.hex).multiplyScalar(Math.max(0, e.left / e.full)); ec.setXYZ(i, tone.r, tone.g, tone.b); });
      ep.needsUpdate = true; ec.needsUpdate = true;

      // Update tossed 3D roses, floating hearts & swirling maple leaves
      props3d = props3d.filter((pr) => {
        pr.life -= dt;
        if (pr.kind === 'heart') {
          pr.m.position.y += pr.vy * dt;
          pr.m.position.x += (pr.vx + Math.sin(t * 5 + pr.ph) * 0.6) * dt;
          pr.m.scale.setScalar(Math.max(0.01, Math.min(1.1, pr.life * 1.4)));
        } else if (pr.kind === 'maple') {
          pr.m.position.x += (pr.vx + Math.sin(t * 6 + pr.ph) * 0.8) * dt;
          pr.m.position.y += pr.vy * dt;
          pr.vy -= 2.8 * dt;
          pr.m.rotation.set(Math.sin(t * 5 + pr.ph) * 0.65, t * 4 + pr.ph, pr.m.rotation.z + pr.spin * dt);
          pr.m.scale.setScalar(Math.max(0.01, Math.min(1.15, (pr.life / pr.max) * 1.4)));
        } else {
          pr.m.position.x += pr.vx * dt;
          pr.m.position.y += pr.vy * dt;
          pr.vy -= 14.5 * dt;
          if (pr.m.position.y < 0.08 && pr.vy < 0) {
            pr.m.position.y = 0.08; pr.vy = 0; pr.vx *= 0.6; pr.spin = 0; pr.m.rotation.z = Math.PI * 0.45;
          } else {
            pr.m.rotation.z += pr.spin * dt;
          }
        }
        if (pr.life <= 0) { fxGroup.remove(pr.m); return false; }
        return true;
      });

      // Sync Signature 3D Projectiles (Saad: Hair Dye, Adam: Kittens, Clem: Framed Dark Art!) & Boss Hazards!
      while (shotGroup.children.length) shotGroup.remove(shotGroup.children[0]);
      for (let qi = 0; qi < s.shots.length; qi += 1) {
        const q = s.shots[qi];
        const g = new THREE.Group();
        g.position.set(toWorldX(q.x), toWorldY(q.y), 0.48);
        if (q.fire || q.kind === 1) {
          // ADAM SHOOTS ADORABLE FLYING CHIBI KITTENS!
          const kit = buildFlyingKitten(Math.floor(Math.abs(q.vx * 10 + qi)));
          kit.scale.setScalar(q.back ? 1.30 : 1.15);
          if (q.vx < 0) kit.scale.x *= -1;
          kit.rotation.z = Math.sin(t * 18 + qi) * 0.45 - q.vy * 0.08;
          g.add(kit);
          if (Math.random() < 0.45) spawnSparks(g.position.x, g.position.y, 1, 0xffc854, 1.4, 0.25, 0.65);
        } else if (q.kind === 2) {
          // CLEM SHOOTS FLOATING ORNATE FRAMED DARK ARTWORKS!
          const ag = new THREE.Group();
          const fr = new THREE.Mesh(artFrameGeo, q.back ? dyeMatBack : artFrameMat);
          const artIdx = Math.abs(Math.floor(q.vx * 3) + qi) % artFaceMats.length;
          const frontArt = new THREE.Mesh(artFaceGeo, artFaceMats[artIdx]);
          frontArt.position.z = 0.04;
          const backArt = new THREE.Mesh(artFaceGeo, artFaceMats[artIdx]);
          backArt.position.z = -0.04;
          const aura = new THREE.Mesh(dyeSplashGeo, artHaloMat);
          aura.scale.set(1.65, 1.85, 0.5);
          ag.add(fr, frontArt, backArt, aura);
          ag.rotation.y = Math.sin(t * 9 + qi) * 0.65;
          ag.rotation.z = Math.cos(t * 7 + qi) * 0.22;
          ag.scale.setScalar(q.back ? 1.25 : 1.05);
          g.add(ag);
          if (Math.random() < 0.65) spawnSparks(g.position.x, g.position.y, 1, Math.random() < 0.7 ? 0xe62058 : 0xf2c85c, 1.9, 0.35, 0.85);
        } else if (q.kind === 3) {
          // Adi serves a tennis ball. The harder it has been hit back, the longer its tail.
          const b = new THREE.Mesh(tennisGeo, tennisMat); b.rotation.set(t * 11, t * 7, 0); const s2 = q.back ? 1.25 : 1; b.scale.setScalar(s2); g.add(b);
          const tail = new THREE.Mesh(rushGeo, tennisTail); tail.scale.set(Math.sign(q.vx || 1) * (0.7 + (q.k || 1) * 0.35), 0.2 * s2, 1); tail.rotation.z = Math.atan2(-q.vy, Math.abs(q.vx)) * Math.sign(q.vx || 1); g.add(tail);
        } else if (q.kind === 4) {
          // A red pepper, tumbling, with its own heat behind it
          const c = new THREE.Group(); c.add(new THREE.Mesh(pepperGeo[0], pepperMats[0]), new THREE.Mesh(pepperGeo[1], pepperMats[1])); c.rotation.set(0.4, 0, -t * 13 * Math.sign(q.vx || 1)); c.scale.setScalar(q.back ? 1.25 : 1.1); g.add(c);
          const tail = new THREE.Mesh(rushGeo, pepperTail); tail.scale.set(Math.sign(q.vx || 1) * 0.95, 0.3, 1); tail.position.z = -0.12; tail.rotation.z = Math.atan2(-q.vy, Math.abs(q.vx)) * Math.sign(q.vx || 1); g.add(tail);
          if (Math.random() < 0.5) spawnSparks(g.position.x, g.position.y, 1, Math.random() < 0.5 ? 0xff5a1c : 0xffc04a, 1.5, 0.3, 0.7);
        } else {
          // SAAD SHOOTS SPINNING EMERALD-GREEN HAIR COLOR DYE BOTTLES!
          const bGrp = new THREE.Group();
          const body = new THREE.Mesh(dyeBottleGeo, q.back ? dyeMatBack : dyeMatGreen);
          const lbl = new THREE.Mesh(dyeLabelGeo, dyeMatLabel);
          const noz = new THREE.Mesh(dyeNozzleGeo, dyeMatNozzle);
          noz.position.y = 0.27;
          const aura = new THREE.Mesh(dyeSplashGeo, dyeMatAura);
          aura.scale.setScalar(1.15 + Math.sin(t * 28) * 0.15);
          bGrp.add(body, lbl, noz, aura);
          bGrp.rotation.z = -t * 16 * Math.sign(q.vx || 1);
          bGrp.rotation.x = 0.35;
          g.add(bGrp);
          if (Math.random() < 0.65) spawnSparks(g.position.x, g.position.y, 1, 0x16f5b0, 1.8, 0.32, 0.85);
        }
        shotGroup.add(g);
      }
      for (const f of s.fires) {
        if (f.left <= 1) continue;
        // Landed Kitten becomes a hilarious spinning fiery scratching-cat scuffle hazard!
        const fg = new THREE.Group();
        const fade = Math.min(1, f.left / 18);
        fg.position.set(toWorldX(f.x), toWorldY(f.y) + 0.30, 0.14);
        const kit = buildFlyingKitten(Math.floor(Math.abs(f.x)));
        kit.scale.setScalar(1.05 * fade);
        kit.position.y = Math.abs(Math.sin(t * 24 + f.x)) * 0.18;
        kit.rotation.y = t * 14 + f.x;
        const puff = new THREE.Mesh(fireGeo, fireOuterMat);
        puff.scale.set(1.7 * fade, (0.9 + Math.sin(t * 22 + f.x) * 0.25) * fade, 1.2 * fade);
        fg.add(puff, kit);
        shotGroup.add(fg);
      }
      // Clem's breakable floating frames!
      for (const id in marks) {
        const m = marks[id]; const list = s.notes.filter((o) => s.who[o.of] === id).slice(-4); m.count = list.length;
        list.forEach((o, i) => { const k = Math.min(1, o.left / 14); const flap = Math.sin(t * 4.65 + o.x); markAt.position.set(toWorldX(o.x), toWorldY(o.y) + flap * 0.07, 0.56); markAt.rotation.set(0, Math.sin(t * 2 + o.x) * 0.5, Math.sin(t * 1.7 + o.x) * 0.16); markAt.scale.set((1.02 - flap * 0.05) * k, (1.23 + flap * 0.05) * k, 1); markAt.updateMatrix(); m.setMatrixAt(i, markAt.matrix); });
        m.instanceMatrix.needsUpdate = true;
      }

      // Sync True 3D Volumetric Active Boss Special FX (Cannon Plasma, Screaming Rift, Neon Hook Tube, Frost Stampede Cone!)
      for (let i = 0; i < 2; i += 1) {
        const p = s.p[i];
        const o = s.p[1 - i];
        const id = s.who[i];
        const fx = bossFx[i];

        // 1. Adam 3D Fusion Cannon Beam
        const showBeam = id === 'sharkas' && p.fx > 0;
        fx.beamGrp.visible = showBeam;
        if (showBeam) {
          const k = Math.min(1, p.fx / 8);
          const x0 = toWorldX(p.origin + 26 * p.aim);
          const x1 = toWorldX(p.end);
          const wy = toWorldY(p.level);
          const len = Math.max(0.5, Math.abs(x1 - x0));
          const rad = (0.45 + k * 0.95) * (1 + Math.sin(t * 60) * 0.12);
          fx.beamGrp.position.set((x0 + x1) * 0.5, wy, 0.88);
          fx.beamCore.scale.set(len, rad * 0.9, rad * 0.9);
          fx.beamOuter.scale.set(len, rad * 1.25, rad * 1.25);
          fx.beamMuzzle.position.set(x0 - (x0 + x1) * 0.5, 0, 0);
          fx.beamMuzzle.scale.setScalar(0.8 + k * 0.95);
          fx.beamCore.material.opacity = 0.96 * k;
          fx.beamOuter.material.opacity = 0.65 * k;
          fx.beamMuzzle.material.opacity = 0.92 * k;
        }

        // 2. Clem 3D Volumetric Screaming Rift
        const showRift = id === 'clem' && p.fx > 0;
        fx.riftMesh.visible = fx.riftRingA.visible = fx.riftRingB.visible = showRift;
        if (showRift) {
          const k = Math.min(1, p.fx / 8);
          const x0 = toWorldX(p.origin);
          const x1 = toWorldX(p.end);
          const yTop = toWorldY(Math.min(p.level, p.level2) - 34);
          const yBot = toWorldY(Math.max(p.level, p.level2) + 34);
          const w = Math.max(1.2, Math.abs(x1 - x0) + 0.9);
          const h = Math.max(1.9, Math.abs(yTop - yBot));
          fx.riftMesh.position.set((x0 + x1) * 0.5, (yTop + yBot) * 0.5, 0.72);
          fx.riftMesh.scale.set(w, h, 1);
          fx.riftMat.uniforms.uTime.value = t;
          fx.riftMat.uniforms.uPower.value = k;
          const expand = 1.65 - k * 0.75;
          fx.riftRingA.position.set(x0, toWorldY(p.level), 0.76);
          fx.riftRingB.position.set(x1, toWorldY(p.level2), 0.76);
          fx.riftRingA.scale.setScalar(expand);
          fx.riftRingB.scale.setScalar(expand);
          fx.riftFlareMat.opacity = 0.85 * k;
        }

        // 3. Saad 3D Whipping Hook Tentacle
        const showHook = id === 'saad' && (p.fx > 0 || p.reel > 0);
        fx.hookMesh.visible = fx.hookTip.visible = showHook;
        if (showHook) {
          const k = p.reel > 0 ? 1 : Math.min(1, p.fx / 7);
          const ax = toWorldX(p.x); const ay = toWorldY(p.y - 22);
          const bx = toWorldX(p.reel ? o.x : p.end); const by = toWorldY(p.reel ? o.y - 21 : p.level);
          const mx = (ax + bx) * 0.5;
          const my = (ay + by) * 0.5 + 0.42 * k + Math.sin(t * 28) * 0.14;
          const pAttr = fx.hookGeo.attributes.position;
          for (let seg = 0; seg <= HOOK_SEGS; seg += 1) {
            const u = seg / HOOK_SEGS;
            const iu = 1 - u;
            _hx.set(
              iu * iu * ax + 2 * iu * u * mx + u * u * bx,
              iu * iu * ay + 2 * iu * u * my + u * u * by,
              0.78 + Math.sin(u * Math.PI) * 0.22,
            );
            _ht.set(
              2 * iu * (mx - ax) + 2 * u * (bx - mx),
              2 * iu * (my - ay) + 2 * u * (by - my),
              Math.cos(u * Math.PI) * 0.22,
            ).normalize();
            _hn.set(0, 0, 1);
            _hn.addScaledVector(_ht, -_hn.dot(_ht)).normalize();
            _hb.crossVectors(_ht, _hn).normalize();
            const rad = (0.14 * (1 - u * 0.62) + 0.03) * (0.45 + k * 0.55);
            for (let sIdx = 0; sIdx < HOOK_SIDES; sIdx += 1) {
              const ang = (sIdx / HOOK_SIDES) * Math.PI * 2;
              const ca = Math.cos(ang); const sa = Math.sin(ang);
              pAttr.setXYZ(seg * HOOK_SIDES + sIdx, _hx.x + (_hn.x * ca + _hb.x * sa) * rad, _hx.y + (_hn.y * ca + _hb.y * sa) * rad, _hx.z + (_hn.z * ca + _hb.z * sa) * rad);
            }
          }
          pAttr.needsUpdate = true;
          fx.hookMesh.material.opacity = 0.92 * k;
          fx.hookTip.position.set(bx, by, 0.80);
          fx.hookTip.scale.setScalar(0.8 + k * 0.65);
          fx.hookTip.material.opacity = 0.95 * k;
        }
      }
      // Light behind the boss, as on a record sleeve
      s.p.forEach((p, i) => { const h = behind[i]; const want = p.solo ? 0.5 + Math.sin(t * 2.33) * 0.06 : 0; h.material.opacity += (want - h.material.opacity) * Math.min(1, dt * 9); h.visible = h.material.opacity > 0.01; h.material.color.setHex(BEHIND[s.who[i]] ?? 0xffffff); h.position.set(toWorldX(p.x), toWorldY(p.y) + 1.9, s.who[i] === 'jassmin' || s.who[i] === 'adi' ? -3.5 : -1.1); }); // the two animals are long: it must stay behind the tail too
      paws.forEach((m, i) => {
        const h = s.hands.filter((q) => q.k >= 22)[i]; m.visible = !!h; if (!h) return;
        const k = Math.min(1, (h.k - 22) / 4) * (h.k > 74 ? (84 - h.k) / 10 : 1); m.position.set(toWorldX(h.x), toWorldY(h.y) - 1.5 * (1 - k), 0.52); m.rotation.y = h.x > s.p[h.of].x ? -0.5 : 0.5;
      });

      // Sync 3D Parachute Gear drops!
      drawGear(s.gear, GEAR, t, toWorldX, toWorldY);

      // Update dynamic particles, rings & tumbling 3D falling stage chunks
      sparks = sparks.filter((sp) => {
        sp.life -= dt;
        sp.m.position.x += sp.vx * dt;
        sp.m.position.y += sp.vy * dt;
        sp.m.position.z += sp.vz * dt;
        sp.vy -= 9.5 * dt;
        sp.m.rotation.x += dt * 7; sp.m.rotation.y += dt * 9;
        sp.m.scale.setScalar(Math.max(0.01, (sp.life / sp.max) * 1.1));
        if (sp.life <= 0) { fxGroup.remove(sp.m); return false; }
        return true;
      });
      if (!still()) {
        s.p.forEach((p, i) => {
          if (!(p.dash || p.rush || p.leap) || s.stop) return; const way = p.dash ? p.way : p.aim; const high = p.dash ? 1.95 : 3; const tint = p.dash ? TINT_HEX[s.who[i]] : GLOW[s.who[i]];
          if (p.rush && p.ground) for (let n = 0; n < 2; n += 1) spawnSparks(toWorldX(p.x) - way * rand(0.6, 2), toWorldY(p.y) + 0.06, 1, 0x8f8577, 3, 0.45, 1.5); // what the hooves kick up
          // Two lines for every step since the last picture, so a slow phone leaves no gaps in the trail.
          const steps = Math.max(1, Math.min(4, Math.round(dt * 60)));
          for (let n = 0; n < steps * 2; n += 1) spawnRush(toWorldX(p.x - p.vx * (n >> 1)), toWorldY(p.y) + rand(0.15, high), way, n % 2 ? 0xffffff : tint);
        });
      }
      rushes = rushes.filter((r) => {
        r.left -= dt;
        r.m.material.opacity = Math.max(0, r.left / r.max) * 0.85;
        if (r.left <= 0) { fxGroup.remove(r.m); r.m.material.dispose(); return false; }
        return true;
      });
      claws = claws.filter((q) => { q.left -= dt; const f = 1 - q.left / q.max; q.m.material.opacity = Math.min(1, (1 - f) * 1.8); q.m.scale.y = q.m.userData.size * (0.55 + Math.min(1, f * 5) * 0.45); if (q.left > 0) return true; fxGroup.remove(q.m); q.m.material.dispose(); return false; });
      rings = rings.filter((r) => {
        r.left -= dt;
        const f = 1 - r.left / r.max;
        r.m.scale.setScalar(0.25 + f * (r.flat ? 2.6 : 1.7));
        r.m.material.opacity = Math.max(0, 1 - f);
        if (r.left <= 0) { fxGroup.remove(r.m); r.m.material.dispose(); return false; }
        return true;
      });
      falling = falling.filter((fl) => {
        fl.vy -= 16 * dt;
        fl.m.position.y += fl.vy * dt; fl.m.position.x += (fl.vx || 0) * dt;
        fl.m.rotation.x += fl.rx * dt;
        fl.m.rotation.z += fl.rz * dt;
        if (fl.m.position.y < -10) { fxGroup.remove(fl.m); return false; }
        return true;
      });

      // Player indicator floating above own character (hidden once transformed into a towering boss)
      const seen = me >= 0 && fighters.ready([s.who[me]]); // no arrow over an empty place
      if (seen && s.phase !== 'point' && !s.p[me].solo) {
        const mp = s.p[me];
        meArrow.visible = true;
        meArrow.material.color.setHex(TINT_HEX[s.who[me]]);
        meArrow.position.set(toWorldX(mp.x), toWorldY(mp.y) + 2.38 + Math.sin(t * 5) * 0.08, 0.50);
        meArrow.rotation.y = t * 2.5;
      } else {
        meArrow.visible = false;
      }

      // ---------- HEROIC SMASH-STYLE DYNAMIC 3D PERSPECTIVE CAMERA ----------
      const [p0, p1] = s.p;
      const clampedX = (m) => toWorldX(Math.max(-20, Math.min(W + 20, m.x)));
      const x0 = clampedX(p0); const x1 = clampedX(p1);
      // A boss is more than twice as tall, and all of it should be seen.
      const tall = (p) => (p.solo ? TALL[s.who[s.p.indexOf(p)]] ?? 1.15 : 0); const y0 = toWorldY(p0.y) + 1.05 + tall(p0); const y1 = toWorldY(p1.y) + 1.05 + tall(p1);
      let tx = (x0 + x1) * 0.5;
      let ty = (y0 + y1) * 0.5 + 0.52;
      const spanX = Math.abs(x0 - x1) + 5.8 + tall(p0) + tall(p1);
      const spanY = Math.abs(y0 - y1) + 3.8 + Math.max(tall(p0), tall(p1)) * 2.2;
      const vFovRad = THREE.MathUtils.degToRad(camera.fov);
      // Only the part above the score boxes counts, so nobody stands behind them.
      const free = Math.max(0.5, 1 - (camState.covered * dots) / sharp.height);
      const distY = (spanY * 0.5) / Math.tan(vFovRad * 0.5) / free;
      const distX = (spanX * 0.5) / (Math.tan(vFovRad * 0.5) * camera.aspect);
      const maxZ = camera.aspect < 1 ? Math.min(50, 26.0 / Math.max(0.42, camera.aspect * 0.95)) : 26.2;
      let tz = Math.max(10.2, Math.min(maxZ, Math.max(distX, distY)), Math.min(maxZ / free, distY));

      if (s.phase === 'ready') {
        tx = 0; ty = 1.65; tz = Math.min(maxZ, (s.wait < 40 ? 23.0 : 16.5) * (camera.aspect < 1 ? 1.55 : 1));
      } else if (me < 0 && s.phase === 'fight' && s.round < 90) {
        // On title-screen attract mode, frame wide enough to show both cheering special-fan pits!
        tx = 0; ty = 1.45; tz = Math.max(tz, camera.aspect < 1 ? 30 : 22.8);
      } else if (s.phase === 'point' && s.won >= 0 && s.wait > 45) {
        tx = toWorldX(s.p[s.won].x);
        ty = toWorldY(s.p[s.won].y) + 1.12;
        tz = camera.aspect < 1 ? 12.5 : 8.6;
      }

      if (beside && (s.phase === 'ready' || s.phase === 'fight')) {
        // Slide only as far as it takes to bring the right one out from behind the buttons, and step back only if that is not enough.
        const slope = Math.tan(vFovRad * 0.5) * camera.aspect; const right = 1 - (2 * beside * dots) / sharp.width; const [l, r, pl, pr] = x0 < x1 ? [x0, x1, p0, p1] : [x1, x0, p1, p0]; const lo = l - 0.75 - tall(pl) * 0.7; const hi = r + 0.6 + tall(pr) * 0.7;
        tz = Math.max(tz, Math.min(maxZ * 1.2, (hi - lo) / (slope * (1 + right)))); tx = Math.max(tx, Math.min(hi - tz * slope * right, lo + tz * slope)); // but the left one stays in the picture
      }

      const kCam = 1 - Math.exp(-dt * (tz > camState.z ? 6.5 : 3.8));
      camState.x += (tx - camState.x) * kCam;
      camState.y += (ty - camState.y) * kCam;
      camState.z += (tz - camState.z) * kCam;
      const rescue = touchPad && s.p.some((p) => p.carried);
      const safeBottom = rescue ? Math.max(covered, (sharp.height / dots) * 0.39) : covered;
      camState.covered += (safeBottom - camState.covered) * kCam;

      const jx = still() ? 0 : rand(-shake, shake) * 0.5;
      const jy = still() ? 0 : rand(-shake, shake) * 0.5;
      // Subtle heroic Smash angle framing both fighters, timber stage & pit crowd cleanly!
      camera.position.set(camState.x + jx, camState.y + 0.88 + jy, camState.z);
      camera.lookAt(camState.x, camState.y - 0.12, 0);
      const [fullW, fullH] = [sharp.width / dots, sharp.height / dots];
      camera.setViewOffset(fullW, fullH, 0, camState.covered * 0.5, fullW, fullH);

      renderer.render(scene, camera);

      // ---------- HIGH-DPI 2D OVERLAY (Floating Words + Off-Screen Recovery Badges!) ----------
      const cw = sharp.width;
      const ch = sharp.height;
      const offscreen = [];
      if (s.phase === 'fight') {
        for (const i of [0, 1]) {
          const [sx, sy] = projectToScreen(toWorldX(s.p[i].x), toWorldY(s.p[i].y) + 0.9, 0);
          if (sx < 16 * dots || sx > cw - 16 * dots || sy < 16 * dots || sy > ch - 16 * dots) {
            offscreen.push([i, sx, sy]);
          }
        }
      }
      const cues = s.hands.some((h) => h.k <= PAW_WARN) || s.notes.length > 0 || s.p.some((p) => p.cast || p.coil);
      const talk = cues || words.length > 0 || offscreen.length > 0 || (seen && s.phase !== 'point' && (s.phase === 'ready' || s.round < 150));
      if (talk || inked) {
        screen.setTransform(1, 0, 0, 1, 0, 0);
        screen.clearRect(0, 0, cw, ch);
      }
      inked = talk;
      if (cues) drawCues(screen, s, (x, y) => projectToScreen(toWorldX(x), toWorldY(y), 0.44), dots);
      const taken = []; // boxes already written on, so no two words land on each other

      for (const [i, sx, sy] of offscreen) {
        const margin = 32 * dots;
        const bx = Math.max(margin, Math.min(cw - margin, sx));
        const by = Math.max(margin, Math.min(ch - margin, sy));
        const ang = Math.atan2(sy - by, sx - bx);
        const r = 19 * dots;
        const tint = TINT[s.who[i]];
        taken.push([bx - r, by - r, bx + r, by + r]);
        screen.save();
        screen.translate(bx, by);
        screen.save();
        screen.rotate(ang);
        screen.fillStyle = tint;
        screen.beginPath();
        screen.moveTo(r + 9 * dots, 0);
        screen.lineTo(r - 1 * dots, -6 * dots);
        screen.lineTo(r - 1 * dots, 6 * dots);
        screen.closePath();
        screen.fill();
        screen.restore();
        screen.beginPath();
        screen.arc(0, 0, r, 0, Math.PI * 2);
        screen.fillStyle = '#0c1014';
        screen.fill();
        const pImg = getPortrait3D(s.who[i]);
        if (pImg) {
          screen.save();
          screen.clip();
          screen.drawImage(pImg, -r, -r, r * 2, r * 2);
          screen.restore();
        }
        screen.lineWidth = 2.4 * dots;
        screen.strokeStyle = tint;
        screen.stroke();
        screen.restore();
      }

      // Writes a word whole: smaller when it is wider than the picture, moved in from the edge by its own
      // width, above the score boxes. Says false, and writes nothing, where another word already is.
      const floor = ch - camState.covered * dots;
      const write = (text, simX, simY, size, c, alpha = 1) => {
        const [sx, sy] = projectToScreen(toWorldX(simX), toWorldY(simY), 0.4);
        const font = (px) => { screen.font = `800 ${px}px 'Lexend', 'Segoe UI', system-ui, sans-serif`; return screen.measureText(text).width; };
        const edge = 10 * dots;
        let px = Math.round(size * dots);
        let wide = font(px);
        if (wide > cw - edge * 2) { px = Math.floor((px * (cw - edge * 2)) / wide); wide = font(px); }
        const x = Math.max(edge + wide / 2, Math.min(cw - edge - wide / 2, sx));
        const y = Math.max(Math.max(edge, (barred + 4) * dots) + px * 0.8, Math.min(floor - edge, sy));
        const box = [x - wide / 2, y - px * 0.8, x + wide / 2, y + px * 0.15];
        if (taken.some((q) => box[0] < q[2] && q[0] < box[2] && box[1] < q[3] && q[1] < box[3])) return false;
        taken.push(box);
        screen.globalAlpha = alpha;
        screen.textAlign = 'center';
        screen.lineJoin = 'round';
        screen.lineWidth = Math.max(3 * dots, px * 0.24);
        screen.strokeStyle = '#07090b';
        screen.strokeText(text, x, y);
        screen.fillStyle = c;
        screen.fillText(text, x, y);
        screen.globalAlpha = 1;
        return true;
      };
      if (seen && s.phase !== 'point' && (s.phase === 'ready' || s.round < 150)) {
        write('YOU', s.p[me].x, s.p[me].y - (s.p[me].solo ? 170 : 84), 13, TINT[s.who[me]]);
      }
      // The biggest word first, then the newest. One that finds its place taken is dropped for good.
      for (const o of [...words].reverse().sort((p, q) => q.size - p.size)) {
        o.life -= dt;
        const k = 1 - o.life / o.full;
        if (o.life > 0 && !write(o.text, o.x, o.y - k * 16, o.size * (k < 0.12 ? 0.6 + k * 4 : 1.06), o.c, Math.min(1, o.life * 4))) o.life = 0;
      }
      words = words.filter((o) => o.life > 0);
    },

    clear() {
      for (const sp of sparks) fxGroup.remove(sp.m);
      for (const r of [...rings, ...rushes, ...claws]) { fxGroup.remove(r.m); r.m.material.dispose(); }
      for (const fl of falling) fxGroup.remove(fl.m);
      for (const pr of props3d) fxGroup.remove(pr.m);
      sparks = []; rings = []; rushes = []; claws = []; falling = []; props3d = []; words = [];
      clearSplats();
      dyedFx[0] = 0; dyedFx[1] = 0;
      for (const cf of combatFx) { cf.shieldGrp.visible = false; cf.emptyRing.visible = false; cf.markGrp.visible = false; cf.starGrp.visible = false; cf.dazeGrp.visible = false; cf.shieldFlash = 0; }
      pops.fill(0); hops.fill(0);
      dips.balL = 0; dips.balR = 0; dips.rig = 0; dips.ampPulse = 0;
      dark = 0; slow = 0;
      fighters.clear();
      Object.assign(camState, { x: 0, y: 2.2, z: 24, covered });
    },
  };
}
