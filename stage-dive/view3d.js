// Real 2.5D Three.js PBR renderer for Stage Dive:
// - Ori-inspired multi-depth 3D backlit Orphic forest, glowing arched spirit-gate, volumetric god-rays, and 3D drifting embers
// - Smash-crisp 3D concert stage with PBR walnut planks, glowing footlights, riveted steel edge end-caps, collapsing 3D planks & glowing fracture seams
// - 3D Marshall amp stacks with vibrating recessed speaker cones, 3D brushed-steel box-truss balconies & swinging overhead light rig with spring-dip bounce & volumetric cones
// - 3D J-curved wall-jump speaker towers with illuminated grip rails, 3D cheering crowd pit, 3D projectiles/parachutes/fire, real PCF soft shadows & ACES Filmic lighting
// - High-DPI 2D overlay for floating combat callouts & Smash-style off-screen recovery badges.

import * as THREE from './lib/three.module.js';
import { W, H, FLOOR, PIT, COL, COLS, FALLS, WARN, PIECE, GEAR, PAW_WARN, SLIDE, BIT, edges, exits, fallen, floors, walls, whole, springs, venueLayout, rigAt, world } from './sim.js?v=21';
import { createFighters3D, TINT, PX, toWorldX, toWorldY, getPortrait3D, TOON_GRADIENT } from './fighters3d.js?v=39';
import { pictures, catPaw, GLOW, BEHIND, softDisc } from './bosses.js?v=11';
import { drawCues } from './power-cues.js?v=13';
import { createGear } from './gear3d.js?v=2';
import { mapleLeaf } from './moose.js?v=6';
import { createAdiFans } from './geese.js?v=1';
import { createJassminFans } from './salon.js?v=2';
import { chili, chiliLook } from './jassmin.js?v=2';
import { createBurshehFans } from './crew.js?v=1';
import { thing } from './bursheh.js?v=4';
import { dish } from './hazza3.js?v=2';
import { createHazzaFans } from './diner.js?v=1';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';
import { createPlaces, PLACES } from './places.js?v=2';
import { GROUND } from './land.js?v=1';

export { TINT };

const TINT_HEX = { saad: 0x35e0c0, sharkas: 0xff9234, clem: 0xe64878, bursheh: 0x6ca6ff, hazza3: 0xbd93ff, adi: 0xd4e83a, jassmin: 0xff6f5e };
const SPOT = { bursheh: 0xdde8ff, hazza3: 0xfff0e0, adi: 0xd6e4ff, jassmin: 0xffe6dc }; // ball yellow turns skin green, pepper red turns it raw, and blue turns it cold
const TALL = { bursheh: 1.35, hazza3: 1.4, adi: 1.45, jassmin: 1.4 }; // how far a boss reaches above a fighter
// Standing visual top heights (world meters above stage floor) measured from live 3D rigs so overhead markers never cover faces/hats
const HEAD_TOP = { saad: 1.94, sharkas: 2.12, clem: 2.06, bursheh: 1.96, hazza3: 2.08, adi: 2.14, jassmin: 2.18 };
const BOSS_HEAD_TOP = { saad: 3.12, sharkas: 3.55, clem: 4.18, bursheh: 3.62, hazza3: 3.5, adi: 4.10, jassmin: 3.25 };
// Per-boss non-uniform guard shield ellipsoid envelopes (cy, rx, ry, rz) fitted to each boss silhouette (shieldGeo radius = 1.06)
const BOSS_SHIELD = {
  saad:    { cy: 1.44, rx: 2.60, ry: 1.58, rz: 1.85 }, // Skull Octopus: hugs skull crown cleanly even at low shield, encloses all 4 tentacles
  sharkas: { cy: 1.58, rx: 2.68, ry: 1.72, rz: 1.85 }, // Cat-Megatron: encloses armored shoulders + Fusion Cannon
  clem:    { cy: 2.08, rx: 2.18, ry: 1.92, rz: 1.60 }, // Pain Canvas: encloses tall ornate frame + clawed arms
  bursheh: { cy: 1.88, rx: 2.32, ry: 1.98, rz: 1.90 }, // The Vampire: encloses his collar, the hem of the robe and both elbows
  hazza3:  { cy: 1.80, rx: 2.60, ry: 1.90, rz: 1.90 }, // The Orange Brute: encloses his shoulders and both fists
  adi:     { cy: 2.18, rx: 2.65, ry: 2.22, rz: 1.95 }, // The Moose: encloses broad tennis-racket antlers + body
  jassmin: { cy: 1.48, rx: 2.52, ry: 1.64, rz: 1.85 }, // Street Cat: encloses crouched feline, claws & bristling tail
};
const LASTING = { pedal: 'Heavy hits', string: 'Triple shots', coffee: 'Double coffee', merch: 'New fans', star: 'Boss ready!' };
const rand = (a, b) => a + Math.random() * (b - a);
const pickOne = (l) => l[Math.floor(Math.random() * l.length)];
const mix2 = (a, b, k) => a + (b - a) * k;

// Safely normalize & merge an array of static BufferGeometries sharing a material, disposing intermediate buffers
function mergePartGeos(geos) {
  if (!geos.length) return null;
  if (geos.length === 1) return geos[0];
  const keepUv = geos.every((g) => Boolean(g.attributes.uv));
  const parts = geos.map((raw) => {
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    for (const key of Object.keys(g.attributes)) {
      if (key !== 'position' && key !== 'normal' && (!keepUv || key !== 'uv')) g.deleteAttribute(key);
    }
    if (!g.attributes.normal) g.computeVertexNormals();
    return g;
  });
  const merged = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  for (const g of geos) g.dispose();
  return merged;
}

export const describeVenue = (venue) => PLACES[world({ venue })].name;
const ROOF = 11.4; // everything that hangs, hangs from here

// Authentic Kvlt Following crowd shouts for Saad's goths, Adam's mums/dead/trees/cats & Clem's dark artists!
const SAAD_CRIES = ['SAAAAAD!', 'MARRY ME, LEFTY!', 'MY EYELINER!', 'SIGN MY COFFIN!', 'FRESH HAIR DYE!', 'FASTER, SAAD!', '96 NOTES IN ONE BAR!'];
const ADAM_CRIES = ['HAVE YOU EATEN?', 'THAT’S MY BABY!', 'FLYING KITTENS!', 'THE FOREST MOVES!', 'THE CATS SING BACKING!', 'THE HAT GETS A SOLO!', 'THE DEAD BUY MERCH!', 'MEOW!'];
const CLEM_CRIES = ['ONE MORE NOTE!', 'MY GLASS SHATTERED!', 'ART IS PAIN!', 'CLEEEEEEM!', 'FRAMED IT!', 'EVERY DOG HEARD THAT!', 'MASTERPIECE!'];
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
const BURSHEH_CRIES = ['CHECK, ONE, TWO!', 'I CAN HEAR THE BASS!', 'IS THIS THING ON?', 'THE BEARD!', 'GUITARS DOWN, PLEASE!', 'WHO HAS MY TORCH?', 'NEEDS MORE TAPE!', 'BURSHEEEEH!'];
const BURSHEH_SAVE = ['MIND THE BEARD!', 'HE HAS THE CABLES!', 'BACK TO THE DESK!', 'WE NEED HIM FOR SOUND!'];
const BURSHEH_CARRY = ['MUTED!', 'WRONG CHANNEL!', 'NOT ON THE LIST!'];
const HAZZA_CRIES = ['HAZZAAAA!', 'ONE WITH CHEESE!', 'IS THAT MINE?', 'EXTRA GREASE!', 'WHERE ARE THE FRIES?', 'I ORDERED AN HOUR AGO!', 'KETCHUP!', 'THIRTY MINUTES OR FREE!'];
const HAZZA_SAVE = ['ORDER UP!', 'STILL WARM!', 'FIVE SECOND RULE!', 'HAZZAAAA!'];
const HAZZA_CARRY = ['WRONG ADDRESS!', 'NO TIP!', 'RETURN TO SENDER!'];
// What each side of the pit shouts, and in which colour. boss: over the stage. rise: from the pit.
const PIT_TALK = {
  saad: { tone: '#ff8ab8', cries: SAAD_CRIES, save: SAAD_SAVE, carry: SAAD_CARRY, merch: 'FREE SHIRT! (€45)', boss: 'THE SKULL OCTOPUS!', rise: 'THE SKULL OCTOPUS RISES!' },
  sharkas: { tone: '#ffd878', cries: ADAM_CRIES, save: ADAM_SAVE, carry: ADAM_CARRY, merch: 'THE DEAD BUY MERCH!', boss: 'MEGATRON OF CATS!', rise: 'ALL HAIL MEGATRON OF CATS!' },
  clem: { tone: '#ff6a98', cries: CLEM_CRIES, save: CLEM_SAVE, carry: CLEM_CARRY, merch: 'SIGNED PRINT! (€80)', boss: 'THE PAIN CANVAS!', rise: 'ART IS PAIN!' },
  bursheh: { tone: '#9cc4ff', cries: BURSHEH_CRIES, save: BURSHEH_SAVE, carry: BURSHEH_CARRY, merch: 'FREE EARPLUGS! (€20)', boss: 'THE VAMPIRE!', rise: 'WHO OPENED THE FLIGHT CASE?' },
  hazza3: { tone: '#d4b8ff', cries: HAZZA_CRIES, save: HAZZA_SAVE, carry: HAZZA_CARRY, merch: 'FREE NAPKIN! (€10)', boss: 'THE ORANGE BRUTE!', rise: 'HE SKIPPED LUNCH!' },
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

  // Illuminated beveled top landing rail flush at exact y=0.0, kept cleanly behind fighter combat plane (z = +0.44) so fighters never clip underneath!
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(widthWorld + 0.12, 0.09, 0.72), mats.goldRail);
  topRail.position.set(0, -0.045, -0.34);
  topRail.castShadow = true;
  topRail.receiveShadow = true;
  grp.add(topRail);

  // Batch 4 longitudinal brushed-steel chord tubes into 1 draw call
  const steelGeos = [];
  for (const sy of [-0.10, -h]) {
    for (const sz of [-d * 0.42 - 0.24, d * 0.42 - 0.24]) {
      steelGeos.push(new THREE.CylinderGeometry(barR, barR, widthWorld, 8).rotateZ(Math.PI * 0.5).translate(0, sy, sz));
    }
  }
  grp.add(new THREE.Mesh(mergePartGeos(steelGeos), mats.steel));

  // Batch diagonal zigzag steel lattice struts + PAR-can housings into 1 draw call
  const bays = Math.max(4, Math.round(widthWorld / 0.46));
  const bayW = widthWorld / bays;
  const diagLen = Math.hypot(bayW, h - 0.10);
  const diagAng = Math.atan2(h - 0.10, bayW);
  const darkGeos = [];
  for (const sz of [-d * 0.42 - 0.24, d * 0.42 - 0.24]) {
    for (let i = 0; i < bays; i += 1) {
      const x = -widthWorld * 0.5 + (i + 0.5) * bayW;
      darkGeos.push(new THREE.CylinderGeometry(0.022, 0.022, diagLen, 6)
        .rotateZ(Math.PI * 0.5 + (i % 2 === 0 ? diagAng : -diagAng))
        .translate(x, -(h + 0.10) * 0.5, sz));
    }
  }
  grp.add(new THREE.Mesh(mergePartGeos(darkGeos), mats.steelDark));

  // Hanging 3D PAR-can stage spotlights & subtle volumetric cones kept strictly BEHIND fighters (batched per material!)
  const lampXs = isRig ? [-widthWorld * 0.30, 0, widthWorld * 0.30] : [-widthWorld * 0.24, widthWorld * 0.24];
  const canGeos = []; const lensGeos = []; const coneGeos = [];
  for (const lx of lampXs) {
    canGeos.push(new THREE.CylinderGeometry(0.09, 0.13, 0.22, 10).translate(lx, -h - 0.11, -0.58));
    lensGeos.push(new THREE.CylinderGeometry(0.10, 0.10, 0.04, 10).translate(lx, -h - 0.22, -0.58));
    coneGeos.push(new THREE.ConeGeometry(isRig ? 0.92 : 0.72, isRig ? 3.8 : 2.9, 14, 1, true).translate(lx, -h - 0.23 - (isRig ? 1.9 : 1.45), -0.82));
  }
  grp.add(
    new THREE.Mesh(mergePartGeos(canGeos), mats.darkMetal),
    new THREE.Mesh(mergePartGeos(lensGeos), mats.lampEmissive),
  );
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xffe4a0,
    transparent: true,
    opacity: isRig ? 0.045 : 0.036,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const cone = new THREE.Mesh(mergePartGeos(coneGeos), coneMat);
  cone.userData.isCone = true;
  grp.add(cone);

  grp.userData.cables = hangUp(grp, [-widthWorld * 0.42, widthWorld * 0.42], -0.2, mats);
  return grp;
}

// Two cables up to the roof. They are one metre long and stretched: a lift is not always equally far below it.
function hangUp(grp, xs, z, mats) { const geo = new THREE.CylinderGeometry(0.022, 0.022, 1, 6).translate(0, 0.5, 0); return xs.map((x) => { const m = new THREE.Mesh(geo, mats.steelDark); m.position.set(x, 0, z); grp.add(m); return m; }); }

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

  // Batch all 8 recessed 3D concave speaker cones (2 rows of 4) into 3 meshes inside one pulsing group!
  const baseConeZ = cabZ + d * 0.5 + 0.04;
  const conesGrp = new THREE.Group();
  conesGrp.position.z = baseConeZ;
  const coneGeos = []; const capGeos = []; const ringGeos = [];
  for (const ry of [hWorld * 0.28, hWorld * 0.60]) {
    for (let k = 0; k < 4; k += 1) {
      const cx = -wWorld * 0.36 + k * (wWorld * 0.24);
      coneGeos.push(new THREE.CylinderGeometry(0.22, 0.085, 0.11, 14, 1, true).rotateX(Math.PI * 0.5).translate(cx, ry, 0));
      capGeos.push(new THREE.SphereGeometry(0.08, 10, 8).scale(1, 1, 0.45).translate(cx, ry, -0.02));
      ringGeos.push(new THREE.TorusGeometry(0.22, 0.020, 8, 16).translate(cx, ry, 0));
    }
  }
  conesGrp.add(
    new THREE.Mesh(mergePartGeos(coneGeos), mats.speakerCone),
    new THREE.Mesh(mergePartGeos(capGeos), mats.darkMetal),
    new THREE.Mesh(mergePartGeos(ringGeos), mats.steelDark),
  );
  grp.add(conesGrp);

  // Warm brass vacuum-tube amp control strip + batched knobs + glowing red power jewel LED!
  const panel = new THREE.Mesh(new THREE.BoxGeometry(wWorld - 0.22, 0.22, 0.08), mats.brass);
  panel.position.set(0, hWorld - 0.24, cabZ + d * 0.5 + 0.02);
  grp.add(panel);
  const knobGeos = [];
  for (let k = 0; k < 6; k += 1) {
    knobGeos.push(new THREE.CylinderGeometry(0.034, 0.040, 0.06, 10).rotateX(Math.PI * 0.5)
      .translate(-wWorld * 0.36 + k * (wWorld * 0.12), hWorld - 0.24, cabZ + d * 0.5 + 0.06));
  }
  grp.add(new THREE.Mesh(mergePartGeos(knobGeos), mats.goldRail));
  const jewel = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), mats.redLed);
  jewel.position.set(wWorld * 0.38, hWorld - 0.24, cabZ + d * 0.5 + 0.06);
  grp.add(jewel);

  // Sleek upper riser landing deck flush at exact y = hWorld, retracted behind fighter combat plane (z = +0.44) so fighting in front of amps never clips faces!
  const deckDepth = 1.88; // spans z = -1.94 to z = -0.06 (behind fighter head/hat plane z >= +0.10)
  const deckCenterZ = -1.00;
  const lip = new THREE.Mesh(new THREE.BoxGeometry(wWorld + 0.10, 0.10, deckDepth), mats.goldRail);
  lip.position.set(0, hWorld - 0.05, deckCenterZ);
  lip.castShadow = true;
  lip.receiveShadow = true;
  grp.add(lip);

  // Batched steel underside truss brackets supporting the riser lip cleanly behind foreground fighters!
  const brGeos = [-wWorld * 0.42, wWorld * 0.42].map((bx) => new THREE.BoxGeometry(0.10, 0.10, 0.82).translate(bx, hWorld - 0.14, -0.52));
  grp.add(new THREE.Mesh(mergePartGeos(brGeos), mats.steelDark));

  grp.userData.cones = [conesGrp];
  grp.userData.baseConeZ = baseConeZ;
  return grp;
}

// Build a real 3D J-curved concert line-array speaker tower with a STANDABLE illuminated top landing cap
// flush at exact y=0.0, plus glowing vertical wall-jump grip rails on both sides (batched per material)!
function buildWallTower(leftSide, wWorld, hWorld, mats) {
  const grp = new THREE.Group();
  const tolexGeos = []; const grillGeos = []; const goldGeos = []; const cyanGeos = [];

  goldGeos.push(new THREE.BoxGeometry(wWorld + 0.14, 0.11, 1.04).translate(0, -0.055, 0));

  const count = Math.max(6, Math.round((hWorld - 0.16) / 0.50));
  const stepY = (hWorld - 0.18) / count;
  for (let i = 0; i < count; i += 1) {
    const f = i / Math.max(1, count - 1);
    const curveX = (f * f) * 0.14 * (leftSide ? 1 : -1);
    const y = -0.14 - (i + 0.5) * stepY;
    const rz = f * 0.12 * (leftSide ? 1 : -1);
    tolexGeos.push(new THREE.BoxGeometry(wWorld, stepY * 0.86, 0.94).rotateZ(rz).translate(curveX, y, 0));
    grillGeos.push(new THREE.BoxGeometry(wWorld + 0.02, stepY * 0.62, 0.78).rotateZ(rz).translate(curveX, y, 0));
    (i % 3 === 0 ? goldGeos : cyanGeos).push(new THREE.BoxGeometry(0.08, 0.05, 0.08).translate(curveX + (leftSide ? wWorld * 0.48 : -wWorld * 0.48), y, 0.40));
  }

  const railH = Math.max(1.0, hWorld - 0.24);
  goldGeos.push(new THREE.CylinderGeometry(0.045, 0.045, railH, 8).translate(leftSide ? wWorld * 0.52 : -wWorld * 0.52, -0.12 - railH * 0.5, 0.22));
  const secBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, railH, 8).translate(leftSide ? -wWorld * 0.52 : wWorld * 0.52, -0.12 - railH * 0.5, 0.22), mats.steel);

  const tolexM = new THREE.Mesh(mergePartGeos(tolexGeos), mats.tolex);
  tolexM.castShadow = true; tolexM.receiveShadow = true;
  const goldM = new THREE.Mesh(mergePartGeos(goldGeos), mats.goldRail);
  goldM.castShadow = true; goldM.receiveShadow = true;
  grp.add(tolexM, new THREE.Mesh(mergePartGeos(grillGeos), mats.grill), goldM, new THREE.Mesh(mergePartGeos(cyanGeos), mats.cyanLed), secBar);

  grp.userData.cables = hangUp(grp, [-wWorld * 0.34, wWorld * 0.34], -0.32, mats);
  return grp;
}

// The stage brings its own roof along, wherever it stands: two frames on legs behind the crowd, and beams between them. The bridges and
// the columns hang from it.
function buildRoof(left, right, mats) {
  const parts = []; const bar = (w, h, d, x, y, z, tilt = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (tilt) g.rotateZ(tilt); parts.push(g.translate(x, y, z)); }; const wide = right - left; const mid = (left + right) / 2;
  for (const z of [-0.2, -3.1]) { for (const y of [ROOF, ROOF + 0.62]) bar(wide, 0.09, 0.09, mid, y, z); const n = Math.round(wide / 1.1); for (let i = 0; i < n; i += 1) bar(0.05, 0.84, 0.05, left + (i + 0.5) * wide / n, ROOF + 0.31, z, i % 2 ? 0.86 : -0.86); }
  for (let i = 0; i <= 8; i += 1) bar(0.07, 0.07, 2.9, left + i * wide / 8, ROOF + 0.62, -1.65);
  for (const x of [left, right]) for (const [a, b] of [[-0.24, -2.9], [0.24, -2.9], [-0.24, -3.3], [0.24, -3.3]]) { bar(0.08, ROOF - GROUND, 0.08, x + a, (ROOF + GROUND) / 2, b); if (a < 0) for (let y = GROUND + 0.4; y < ROOF; y += 0.8) bar(0.05, 0.92, 0.04, x, y, b, Math.round(y / 0.8) % 2 ? 0.55 : -0.55); }
  const m = new THREE.Mesh(mergeGeometries(parts), mats.steelDark); parts.forEach((g) => g.dispose()); return m;
}

const clamp1 = (k) => Math.max(-1, Math.min(1, k));
export function createView(canvas, sharp, still = () => false) {
  const screen = sharp.getContext('2d');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.debug.checkShaderErrors = false; // avoids synchronous gl.getProgramInfoLog pipeline flushes on first shader use (ANGLE/D3D11)
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap; // the soft one is gone from three.js and was swapped for this one in the middle of the first picture
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060d10);
  scene.fog = new THREE.FogExp2(0x071316, 0.0155);

  const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.6, 900);
  camera.position.set(0, 3.2, 26);

  // ---------- PBR SHARED MATERIALS ----------
  const wood = makeWoodTextures();
  const grillTex = makeGrillTex();
  const glowTex = makeGlowSprite(); const buildPlace = createPlaces(glowTex, makeOrphicEmblemTex(false)); // white, soft, and the sign of the band

  const mats = {
    woodDeck: new THREE.MeshStandardMaterial({ map: wood.albedo, bumpMap: wood.bump, bumpScale: 0.04, roughness: 0.44, metalness: 0.04 }),
    fascia: new THREE.MeshStandardMaterial({ color: 0x161a1f, roughness: 0.52, metalness: 0.45 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x8d9aa4, roughness: 0.28, metalness: 0.85 }),
    steelDark: new THREE.MeshStandardMaterial({ color: 0x384148, roughness: 0.42, metalness: 0.78 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x15181e, roughness: 0.45, metalness: 0.65 }),
    tolex: new THREE.MeshStandardMaterial({ color: 0x171a20, roughness: 0.68, metalness: 0.08 }),
    grill: new THREE.MeshStandardMaterial({ map: grillTex, roughness: 0.85, metalness: 0.05 }),
    speakerCone: new THREE.MeshStandardMaterial({ color: 0x262d36, emissive: 0x385866, emissiveIntensity: 0, roughness: 0.58, metalness: 0.15 }),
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
  keyLight.shadow.camera.left = -21;
  keyLight.shadow.camera.right = 21;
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

  // Two tracking concert spotlights + custom GLSL feathered volumetric beams (zero 2D-canvas noise, LOD-culled on lobby/tier 2!)
  const spotBeamGeo = new THREE.CylinderGeometry(0.08, 1.0, 1.0, 16, 1, true).translate(0, -0.5, 0).rotateX(Math.PI * 0.5);
  const makeSpotBeam = (hex) => {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
      uniforms: { uColor: { value: new THREE.Color(hex) }, uOpacity: { value: 0.12 } },
      vertexShader: `
        varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        uniform vec3 uColor; uniform float uOpacity;
        void main() {
          float along = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
          float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.35);
          gl_FragColor = vec4(uColor, along * edge * uOpacity);
        }
      `,
    });
    const m = new THREE.Mesh(spotBeamGeo, mat);
    m.frustumCulled = false;
    scene.add(m);
    return { m, mat };
  };
  const spotBeams = [makeSpotBeam(0x35e0c0), makeSpotBeam(0xff9234)];
  const spots = [0, 1].map((i) => {
    const sl = new THREE.SpotLight(i === 0 ? 0x35e0c0 : 0xff9234, 18, 28, Math.PI * 0.24, 0.55, 1.2);
    sl.position.set(i === 0 ? -7.5 : 7.5, 11.0, 4.2);
    const tgt = new THREE.Object3D();
    scene.add(tgt);
    sl.target = tgt;
    scene.add(sl);
    return { sl, tgt, mountX: i === 0 ? -7.8 : 7.8 };
  });

  // Dynamic hit-impact flash light
  const bangLight = new THREE.PointLight(0xffe0a0, 0, 12, 1.6);
  scene.add(bangLight);

  // ---------- PROCEDURAL 3D VENUE & STAGE LAYOUT MANAGER ----------
  let curVenueSeed = -1; let arrived = false; // on a stage nobody has seen yet
  let oriEnv = null;
  let prepared = ''; let maxRatio = 1; let tier = 0; let lobby = false; let samples = 0; let slowFrames = 0; let elapsed = 0;
  const fighters = createFighters3D(scene, (o) => renderer.compile(o, camera, scene));

  // The boards, batched into 6 InstancedMeshes (198 draw calls -> 5 draw calls!) while preserving open see-through scaffolding!
  const plankCount = 22; const FROM = W / 2 - plankCount / 2 * PIECE;
  const plankW = PIECE * PX;
  const stageDepth = 2.75;
  const stageZ = 0.16;
  const fallingDeck = new THREE.BoxGeometry(plankW, 0.75, stageDepth);
  const plankBaseXs = Array.from({ length: plankCount }, (_, idx) => toWorldX(FROM + (idx + 0.5) * PIECE));
  const scaffold = (() => { const parts = []; const tall = -0.84 - GROUND; const bar = (w, h, d, x, y, z, tilt = 0) => parts.push(new THREE.BoxGeometry(w, h, d).rotateZ(tilt).translate(x, y, z)); const slope = Math.hypot(plankW, tall); const lean = Math.atan2(tall, plankW);
    for (const z of [stageDepth * 0.5 - 0.2, -stageDepth * 0.5 + 0.1]) { bar(0.09, tall, 0.09, -plankW / 2, -tall / 2, z); bar(slope, 0.055, 0.055, 0, -tall / 2, z, lean); bar(slope, 0.055, 0.055, 0, -tall / 2, z, -lean); bar(plankW, 0.07, 0.07, 0, -tall + 0.12, z); } bar(0.07, 0.07, stageDepth - 0.3, -plankW / 2, -tall * 0.45, 0); const g = mergeGeometries(parts); parts.forEach((q) => q.dispose()); return g.translate(0, -0.84, 0); })();

  const plankDeckGeo = new THREE.BoxGeometry(plankW - 0.025, 0.24, stageDepth).translate(0, -0.12, 0);
  const plankGoldGeo = mergePartGeos([
    new THREE.BoxGeometry(plankW, 0.06, 0.06).translate(0, -0.24, stageDepth * 0.5 + 0.01),
    new THREE.BoxGeometry(0.18, 0.055, 0.06).translate(-plankW * 0.26, -0.46, stageDepth * 0.5 + 0.03),
    new THREE.BoxGeometry(0.18, 0.055, 0.06).translate( plankW * 0.26, -0.46, stageDepth * 0.5 + 0.03),
  ]);
  const plankFasciaGeo = new THREE.BoxGeometry(plankW, 0.62, stageDepth - 0.08).translate(0, -0.55, 0);
  const plankDarkGeo = mergePartGeos([
    new THREE.BoxGeometry(0.28, 0.14, 0.12).translate(-plankW * 0.26, -0.46, stageDepth * 0.5 - 0.01),
    new THREE.BoxGeometry(0.28, 0.14, 0.12).translate( plankW * 0.26, -0.46, stageDepth * 0.5 - 0.01),
  ]);
  const plankCrackGeo = new THREE.BoxGeometry(plankW + 0.03, 0.28, stageDepth + 0.06).translate(0, -0.14, 0);

  const makePlankInst = (geo, mat, cast = false, recv = false) => {
    const im = new THREE.InstancedMesh(geo, mat, plankCount);
    im.castShadow = cast; im.receiveShadow = recv; im.frustumCulled = false;
    scene.add(im);
    return im;
  };
  const plankInsts = [
    makePlankInst(plankDeckGeo, mats.woodDeck, true, true),
    makePlankInst(plankGoldGeo, mats.goldRail),
    makePlankInst(plankFasciaGeo, mats.fascia, false, true),
    makePlankInst(plankDarkGeo, mats.darkMetal),
    makePlankInst(scaffold, mats.steelDark),
  ];
  const plankCrackInst = makePlankInst(plankCrackGeo, mats.crackGlow);
  plankCrackInst.visible = false;
  const plankAt = new THREE.Object3D();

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

  // The shade under the boards, as long as they are
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI * 0.5), new THREE.MeshBasicMaterial({ color: 0x05070a, transparent: true, opacity: 0.72, depthWrite: false })); shade.position.set(0, GROUND + 0.03, -0.2); scene.add(shade);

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
      const tower = towerMeshes.reduce((a, b) => (!a || Math.abs(b.spec.cx - simX) < Math.abs(a.spec.cx - simX) ? b : a), null); pushSplat(m, { tower });
      const d = new THREE.Mesh(splatGeo, dyeDripMat);
      d.position.set(wx + (kind > 0 ? 0.18 : -0.18), wy - sc * 0.42, 0.51);
      d.scale.set(sc * 0.72, sc * 0.65, 1);
      pushSplat(d, { tower });
      spawnSparks(wx, wy, 16, 0x16f5b0, 4.0, 0.48, 1.05);
      return;
    }
    // Horizontal splatter on stage deck, moving rig, balcony, amp top, or speaker tower top!
    let meta = {};
    let frontZ = stageZ + stageDepth * 0.5 + 0.04;
    let baseZ = rand(0.15, 0.85);
    const rigHit = rigMeshes.find((rm) => whole(s, 'rig', rm.idx) && Math.abs(simY - rigAt(s, rm.spec)[2]) < 7 && Math.abs(simX - rigAt(s, rm.spec)[0]) < rm.spec.w * 0.65);
    const balHit = !rigHit && balMeshes.find((bm) => whole(s, 'bridge', bm.idx) && Math.abs(simY - bm.spec.y) < 6 && Math.abs(simX - bm.spec.cx) < bm.spec.w * 0.65);
    const ampHit = !rigHit && !balHit && ampMeshes.find((am) => whole(s, 'amp', am.idx) && Math.abs(simY - am.spec.y) < 6 && Math.abs(simX - am.spec.cx) < am.spec.w * 0.65);
    const towHit = !rigHit && !balHit && !ampHit && towerMeshes.find((tm) => whole(s, 'column', tm.idx) && Math.abs(simY - tm.spec.top) < 6 && Math.abs(simX - tm.spec.cx) < tm.spec.w * 0.75);

    if (rigHit) {
      const [rx] = rigAt(s, rigHit.spec);
      meta = { rig: rigHit, offX: simX - rx };
      baseZ = -0.34; frontZ = 0.03;
    } else if (balHit) {
      meta = { bal: balHit };
      baseZ = -0.34; frontZ = 0.03;
    } else if (ampHit) {
      meta = { amp: ampHit };
      baseZ = -0.52; frontZ = -0.05;
    } else if (towHit) {
      meta = { tower: towHit };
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
    curVenueSeed = vSeed; arrived = true;

    // 1. Another landscape, and the light that belongs to it
    if (oriEnv) { scene.remove(oriEnv.group); oriEnv.dispose(); }
    oriEnv = buildPlace(world(s), vSeed); scene.add(oriEnv.group); initObjectTextures(oriEnv.group); const { look } = oriEnv;
    scene.fog.density = look.thick; keyLight.color.setHex(look.key); hemi.color.setHex(look.air[0]); hemi.groundColor.setHex(look.air[1]); gateLight.color.setHex(look.gate);
    mats.woodDeck.color.setHex(look.deck); mats.goldRail.color.setHex(look.rail); mats.goldRail.emissive.setHex(look.shine);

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
    const [first, last] = [ly.left + 22, ly.right - 22].map(toWorldX); propsStageGrp.add(buildRoof(first, last, mats)); exitSigns.forEach((m, i) => m.position.set((i ? last : first), toWorldY(PIT - 40), -2.6));
    pitLightL.position.x = toWorldX(ly.from) - 3.4; pitLightR.position.x = toWorldX(ly.to) + 3.4;

    ly.amps.forEach((am, idx) => {
      const m = buildAmpStack(am.w * PX, (FLOOR - am.y) * PX, mats);
      m.position.set(toWorldX(am.cx), 0, 0);
      propsStageGrp.add(m);
      ampMeshes.push({ mesh: m, spec: am, idx });
    });
    ly.balconies.forEach((bl, idx) => {
      const m = buildBoxTruss(bl.w * PX, false, mats);
      m.position.set(toWorldX(bl.cx), toWorldY(bl.y), 0); for (const q of m.userData.cables) q.scale.y = ROOF - toWorldY(bl.y);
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
      const m = buildWallTower(tw.cx < W / 2, tw.w * PX, (tw.low - tw.top) * PX, mats);
      m.position.set(toWorldX(tw.cx), toWorldY(tw.top), 0.12); for (const q of m.userData.cables) q.scale.y = ROOF - toWorldY(tw.top);
      propsStageGrp.add(m);
      towerMeshes.push({ mesh: m, spec: tw, idx: ti });
    }
    ly.springs.forEach((sp, idx) => {
      const m = buildBouncePad(sp.w * PX, mats);
      m.position.set(toWorldX(sp.cx), toWorldY(sp.y), sp.y < FLOOR - 1 ? -0.92 : 0);
      propsStageGrp.add(m);
      springMeshes.push({ mesh: m, spec: sp, pop: 0, idx });
    });
    propsStageGrp.traverse((o) => { if (o.userData.isCone) o.visible = !lobby && tier < 2; });
  }

  // Glowing EXIT signs at far pit boundaries
  const exitTex = makeCanvasTex(128, 64, (g, w, h) => {
    g.fillStyle = '#0e6a36'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#6dffb0'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#eafff0'; g.font = '800 34px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('EXIT', w / 2, h / 2 + 2);
  });
  const exitMat = new THREE.MeshStandardMaterial({ map: exitTex, emissive: 0x16a854, emissiveIntensity: 0.7, roughness: 0.3 });
  const exitSigns = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.72, 0.18), exitMat); scene.add(m); return m; }); // on the last legs of the roof
  ensureVenue({ venue: 1 });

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
  // Pre-batched static chibi crowd sub-geometries (cuts ~40% of crowd draw calls!)
  const cTreeEyesGeo = mergePartGeos([-0.085, 0.085].map((ex) => cEyeGlowGeo.clone().translate(ex, 0.56, 0.25)));
  const cCatEarsGeo = mergePartGeos([-1, 1].map((sgn) => cCatEarGeo.clone().rotateZ(-sgn * 0.24).translate(sgn * 0.15, 0.22, 0)));
  const cCatBodyTailGeo = mergePartGeos([
    cBodyGeo.clone().scale(0.84, 0.78, 0.84).translate(0, 0.18, 0),
    cSideHairGeo.clone().scale(0.55, 1.1, 0.55).rotateZ(-0.55).translate(0.20, 0.22, -0.14),
  ]);
  const cGothLongHairGeo = mergePartGeos([
    cHairCapGeo.clone().rotateX(-0.25).translate(0, 0.03, -0.02),
    cSideHairGeo.clone().translate(-0.24, -0.08, -0.02),
    cSideHairGeo.clone().translate( 0.24, -0.08, -0.02),
  ]);
  const cGothPigtailsGeo = mergePartGeos([
    cHairCapGeo.clone().rotateX(-0.25).translate(0, 0.03, -0.02),
    cSideHairGeo.clone().rotateZ(-0.22).translate(-0.28, -0.04, -0.03),
    cSideHairGeo.clone().rotateZ( 0.22).translate( 0.28, -0.04, -0.03),
  ]);
  const cGothPigtailTipsGeo = mergePartGeos([-1, 1].map((sgn) => cBunGeo.clone().scale(0.72, 0.95, 0.72).translate(sgn * 0.31, -0.19, -0.03)));
  const cGothSplitLGeo = mergePartGeos([
    new THREE.SphereGeometry(0.296, 10, 8, Math.PI * 0.5, Math.PI, 0, Math.PI * 0.58).translate(0, 0.03, -0.02),
    cSideHairGeo.clone().translate(-0.24, -0.08, -0.02),
  ]);
  const cGothSplitRGeo = mergePartGeos([
    new THREE.SphereGeometry(0.296, 10, 8, -Math.PI * 0.5, Math.PI, 0, Math.PI * 0.58).translate(0, 0.03, -0.02),
    cSideHairGeo.clone().translate( 0.24, -0.08, -0.02),
  ]);
  const cGothCurlyGeo = mergePartGeos([
    cHairCapGeo.clone().translate(0, 0.04, -0.02),
    ...[[-0.24, 0.14], [0.24, 0.14], [-0.26, -0.04], [0.26, -0.04], [0, 0.26]].map(([px, py]) => cBunGeo.clone().translate(px, py, -0.03)),
  ]);
  const cGothBobGeo = mergePartGeos([
    cHairCapGeo.clone().rotateX(-0.25).translate(0, 0.03, -0.02),
    cSideHairGeo.clone().scale(1, 0.78, 1).translate(-0.24, -0.04, -0.02),
    cSideHairGeo.clone().scale(1, 0.78, 1).translate( 0.24, -0.04, -0.02),
  ]);
  const cGothMohawkGeo = mergePartGeos([[-0.10, 0.02, 0.30], [0, 0.04, 0], [0.10, 0.02, -0.30]].map(([sx, sz, rz]) => cSpikeGeo.clone().rotateZ(rz).translate(sx, 0.30, sz)));
  const cMumHairGeo = mergePartGeos([cHairCapGeo.clone().rotateX(-0.28).translate(0, 0.04, -0.02), cBunGeo.clone().translate(0, 0.32, -0.04)]);
  const cSkullRibsGeo = mergePartGeos([0.28, 0.20, 0.12].map((ry) => cRibGeo.clone().translate(0, ry, 0.18)));
  const cChokerGeo = new THREE.TorusGeometry(0.135, 0.024, 6, 12).rotateX(Math.PI * 0.5).translate(0, 0.38, 0);
  const cCollarGeo = new THREE.TorusGeometry(0.14, 0.028, 6, 12).rotateX(Math.PI * 0.5).translate(0, 0.37, 0);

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
      // Glowing golden forest eyes peeking from the pine branches (batched into 1 mesh!)
      headGrp.add(new THREE.Mesh(cTreeEyesGeo, cMatGoldClasp));
      g.add(headGrp);
      const dummyL = new THREE.Group(); const dummyR = new THREE.Group();
      g.userData = { headGrp, armLPivot: dummyL, armRPivot: dummyR, isTree: true };
      return g;
    }

    if (kind === 'cat') {
      // ADORABLE ORPHIC BACKING-SINGER CAT (kvlt/bands.js & economy.js: "The cats sing backing!")
      headGrp.position.y = 0.52;
      headGrp.add(new THREE.Mesh(cCatHeadGeo, cMatCatHead), new THREE.Mesh(cCatEarsGeo, cMatCatBody));
      g.add(headGrp, new THREE.Mesh(cCatBodyTailGeo, cMatCatBody));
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
        headGrp.add(new THREE.Mesh(cGothLongHairGeo, cMatBlack));
      } else if (look === 1) {
        headGrp.add(new THREE.Mesh(cGothPigtailsGeo, cMatBlack), new THREE.Mesh(cGothPigtailTipsGeo, cMatCrimson));
      } else if (look === 2) {
        headGrp.add(new THREE.Mesh(cGothSplitLGeo, cMatWhite), new THREE.Mesh(cGothSplitRGeo, cMatBlack));
      } else if (look === 3) {
        headGrp.add(new THREE.Mesh(cGothCurlyGeo, cMatPurpleHair));
      } else if (look === 4) {
        headGrp.add(new THREE.Mesh(cGothBobGeo, cMatTealHair));
      } else {
        const cap = new THREE.Mesh(cHairCapGeo, cMatBlack); cap.position.set(0, 0.03, -0.02); headGrp.add(cap);
        headGrp.add(new THREE.Mesh(cGothMohawkGeo, cMatPinkHair));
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
      headGrp.add(new THREE.Mesh(cMumHairGeo, cMatMumHairs[mv]));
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
      g.add(dress, new THREE.Mesh(cChokerGeo, cMatTealGlow));
    } else {
      const body = new THREE.Mesh(cBodyGeo, bodyMat);
      body.position.y = 0.20;
      g.add(body);
      if (kind === 'skull') {
        g.add(new THREE.Mesh(cSkullRibsGeo, cMatBone));
      } else if (kind === 'mum') {
        g.add(new THREE.Mesh(cCollarGeo, cMatWhite));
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
  // Open brushed-steel concert guardrail matching every variable-width stage cleanly (2 horizontal bars + instanced stanchions, zero solid wall!)
  const railBars = new THREE.Mesh(mergePartGeos([
    new THREE.CylinderGeometry(0.036, 0.036, 1, 8).rotateZ(Math.PI * 0.5).translate(0, -1.78, 2.28),
    new THREE.CylinderGeometry(0.024, 0.024, 1, 8).rotateZ(Math.PI * 0.5).translate(0, -2.06, 2.28),
  ]), mats.steel);
  railBars.visible = false;
  const railPosts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.026, 0.032, 0.78, 6), mats.steel, 16);
  railPosts.frustumCulled = false;
  railPosts.visible = false;
  const railPostAt = new THREE.Object3D();
  crowdGroup.add(railBars, railPosts);

  // 4 front-barricade fans centered relative to W/2 (x = +-1.08m, +-1.68m) framing the Orphic emblem cleanly!
  const frontFans = [];
  const midCol = COLS >> 1;
  const FRONT_SLOTS = [
    { col: midCol - 4, wx: -1.68, z: 2.05, look: 1, adam: 'skull', sign: false },
    { col: midCol - 3, wx: -1.08, z: 1.94, look: 4, adam: 'cat', sign: true },
    { col: midCol + 2, wx:  1.08, z: 1.94, look: 5, adam: 'cat', sign: false },
    { col: midCol + 3, wx:  1.68, z: 2.05, look: 2, adam: 'skull', sign: true },
  ];
  FRONT_SLOTS.forEach((fs, fi) => {
    const slot = new THREE.Group();
    const { col } = fs;
    const colIdx = fs.sign ? 1 : (fi * 2);
    const gothMesh = buildChibiFan('goth', fs.look, colIdx);
    const adamMesh = buildChibiFan(fs.adam, fi, colIdx);
    adamMesh.visible = false;
    const clemMesh = buildChibiFan('artist', fi, colIdx);
    clemMesh.visible = false;
    const adiMesh = adiFan(fi + 1, colIdx);
    adiMesh.visible = false;
    slot.add(gothMesh, adamMesh, clemMesh, adiMesh);
    const sx = W * 0.5 + fs.wx / PX;
    const baseY = -1.96 - (fi % 2) * 0.04;
    slot.scale.setScalar(0.94 + (fi % 2) * 0.03);
    slot.position.set(fs.wx, baseY, fs.z);
    crowdGroup.add(slot);
    frontFans.push({ grp: slot, saad: gothMesh, sharkas: adamMesh, clem: clemMesh, adi: adiMesh, col, sx, baseY });
  });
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
  const camState = { x: 0, y: 2.2, z: 24, covered: 0, left: 0 };
  let covered = 0; let barred = 0; let beside = 0; let leftInset = 0; let touchPad = false;
  let headlinerName = '';
  const _proj = new THREE.Vector3(); const _size = new THREE.Vector2();

  // Reusable illuminated 3D Headliner stage banner for Fight Tower Stop 5 (zero per-frame allocations)
  const headlinerCanvas = document.createElement('canvas');
  headlinerCanvas.width = 512; headlinerCanvas.height = 112;
  const headlinerTex = new THREE.CanvasTexture(headlinerCanvas);
  headlinerTex.colorSpace = THREE.SRGBColorSpace;
  const headlinerMat = new THREE.MeshBasicMaterial({ map: headlinerTex, transparent: true, toneMapped: false, depthWrite: false });
  const headlinerMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.56), headlinerMat);
  headlinerMesh.position.set(0, 5.1, -2.55);
  headlinerMesh.visible = false;
  scene.add(headlinerMesh);
  function paintHeadliner(name) {
    const clean = String(name || '').trim();
    if (clean === headlinerName) return;
    headlinerName = clean;
    headlinerMesh.visible = Boolean(clean);
    if (!clean) return;
    const g = headlinerCanvas.getContext('2d');
    g.clearRect(0, 0, 512, 112);
    g.fillStyle = 'rgba(10, 14, 18, 0.84)';
    g.strokeStyle = 'rgba(243, 207, 124, 0.92)';
    g.lineWidth = 4;
    g.fillRect(6, 6, 500, 100);
    g.strokeRect(6, 6, 500, 100);
    g.textAlign = 'center';
    g.fillStyle = '#f3cf7c';
    g.font = "700 18px 'IBM Plex Mono', ui-monospace, monospace";
    g.fillText('TONIGHT’S HEADLINER', 256, 36);
    g.fillStyle = '#f7f5ef';
    g.font = "800 44px 'Lexend', 'Segoe UI', system-ui, sans-serif";
    g.fillText(clean.toUpperCase(), 256, 86, 472);
    headlinerTex.needsUpdate = true;
    renderer.initTexture(headlinerTex);
  }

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
  const kitBodyPartsGeo = mergePartGeos([
    kitBodyGeo.clone().rotateZ(Math.PI * 0.5).translate(-0.08, 0, 0),
    kitEarGeo.clone().rotateX(-0.28).translate(0.15, 0.28, -0.11),
    kitEarGeo.clone().rotateX( 0.28).translate(0.15, 0.28,  0.11),
    ...[ [0.06, -0.11, 0.09], [0.06, -0.11, -0.09], [-0.22, -0.10, 0.09], [-0.22, -0.10, -0.09] ].map(([px, py, pz]) => kitPawGeo.clone().translate(px, py, pz)),
    kitTailGeo.clone().rotateZ(0.72).translate(-0.28, 0.12, 0),
  ]);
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
    const head = new THREE.Mesh(kitHeadGeo, kitHeadMats[v]);
    head.position.set(0.15, 0.08, 0);
    const body = new THREE.Mesh(kitBodyPartsGeo, kitBodyMats[v]);
    kg.add(head, body);
    kg.userData = { head, body };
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
  // Current: jagged bolts, thrown anew for every picture. All of them are one drawing: a thin white heart, and a blue glow that is gone at its edges.
  const ARCS = 240; const EACH = 18; const arcGeo = new THREE.BufferGeometry(); const arcAt = new THREE.BufferAttribute(new Float32Array(ARCS * EACH * 3), 3); const arcCol = new THREE.BufferAttribute(new Float32Array(ARCS * EACH * 3), 3); arcGeo.setAttribute('position', arcAt); arcGeo.setAttribute('color', arcCol); const arcMesh = new THREE.Mesh(arcGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); arcMesh.frustumCulled = false; arcMesh.renderOrder = 62; scene.add(arcMesh); let arcs = 0; let arcWait = 0;
  const [GLOW_ON, GLOW_OFF, HEART] = [[0.16, 0.34, 1], [0, 0, 0], [1, 0.98, 0.8]];
  function bolt(x0, y0, x1, y1, z, wide = 1, bends = 5) { // pointed at both ends
    const long = Math.hypot(x1 - x0, y1 - y0) || 0.01; const [nx, ny] = [-(y1 - y0) / long, (x1 - x0) / long]; const line = []; for (let i = 0; i <= bends; i += 1) { const k = i / bends; const off = i && i < bends ? rand(-0.16, 0.16) * long + rand(-0.05, 0.05) : 0; line.push([x0 + (x1 - x0) * k + nx * off, y0 + (y1 - y0) * k + ny * off]); }
    const way = (i) => { const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(bends, i + 1)]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.01; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }; let v = arcs * EACH; const put = ([x, y], [wx, wy], h, c, dz) => { arcAt.setXYZ(v, x + wx * h, y + wy * h, z + dz); arcCol.setXYZ(v, ...c); v += 1; };
    for (let i = 0; i < bends && arcs < ARCS; i += 1) { const [p, q, a, b] = [line[i], line[i + 1], way(i), way(i + 1)]; const thin = (n) => wide * Math.min(1, 0.12 + (n / bends) * 4) * (1 - (n / bends) ** 2 * 0.92); const [s, e] = [thin(i), thin(i + 1)];
      for (const d of [-1, 1]) { const [s2, e2] = [s * 0.1 * d, e * 0.1 * d]; put(p, a, 0, GLOW_ON, 0); put(p, a, s2, GLOW_OFF, 0); put(q, b, e2, GLOW_OFF, 0); put(p, a, 0, GLOW_ON, 0); put(q, b, e2, GLOW_OFF, 0); put(q, b, 0, GLOW_ON, 0); }
      const [s3, e3] = [s * 0.017, e * 0.017]; put(p, a, -s3, HEART, 0.01); put(p, a, s3, HEART, 0.01); put(q, b, e3, HEART, 0.01); put(p, a, -s3, HEART, 0.01); put(q, b, e3, HEART, 0.01); put(q, b, -e3, HEART, 0.01); arcs += 1; }
  }
  // A rose: petals wrapped round each other, a stem with thorns and two leaves.
  const petal = (r, tilt, turn, y) => new THREE.SphereGeometry(r, 7, 6, 0, Math.PI * 0.95, 0, Math.PI * 0.62).rotateX(Math.PI + tilt).rotateY(turn).translate(0, y, 0);
  const roseBudGeo = mergeGeometries([...[0, 2.1, 4.2].map((a) => petal(0.09, 0.05, a, 0.02)), ...[0.9, 2.5, 4.0, 5.5].map((a) => petal(0.135, 0.38, a, 0))]);
  const roseStemGeo = mergeGeometries([new THREE.CylinderGeometry(0.014, 0.018, 0.5, 5).translate(0, -0.1, 0), ...[-0.2, -0.02].map((y, k) => new THREE.ConeGeometry(0.012, 0.05, 4).rotateZ(k ? 1.4 : -1.4).translate(k ? -0.03 : 0.03, y, 0)), ...[-1, 1].map((d) => new THREE.SphereGeometry(0.075, 6, 5).scale(1.35, 0.18, 0.62).rotateZ(d * 0.55).translate(d * 0.1, -0.12 + d * 0.05, 0))]);
  const roseStemMat = new THREE.MeshToonMaterial({ color: 0x2f5a2c, gradientMap: TOON_GRADIENT });
  const roseBudMats = [0x8e0f1e, 0x6d0a18].map((color) => new THREE.MeshToonMaterial({ color, gradientMap: TOON_GRADIENT, emissive: color, emissiveIntensity: 0.25, side: THREE.DoubleSide }));

  const KIT_TAIL = Object.fromEntries([['cable', 0x6ca6ff], ['ears', 0xbcd4ff], ['battery', 0xffe14a], ['pizza', 0xffc24a], ['burger', 0xffb060]].map(([k, color]) => [k, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })]));

  // Melted cheese on the floor: a shiny puddle, and in it what is left of the burger. And the strings of it that hold somebody by the shoes
  const cheeseMat = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.translate(128, 64); const blob = (k, fill) => { g.beginPath(); for (let i = 0; i <= 48; i += 1) { const a = (i / 48) * Math.PI * 2; const r = (1 + Math.sin(a * 3 + 1) * 0.1 + Math.sin(a * 7) * 0.07) * k; g.lineTo(Math.cos(a) * 104 * r, Math.sin(a) * 46 * r); } g.fillStyle = fill; g.fill(); }; blob(1.06, 'rgba(92,48,6,.6)'); blob(1, 'rgba(255,184,40,.94)'); blob(0.8, 'rgba(255,214,92,.9)'); g.strokeStyle = 'rgba(255,248,222,.95)'; g.lineCap = 'round'; g.lineWidth = 7; g.beginPath(); g.ellipse(-8, -6, 70, 26, 0, 3.5, 4.5); g.stroke(); g.lineWidth = 5; g.beginPath(); g.ellipse(6, 4, 74, 27, 0, 0.3, 0.9); g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }); })();
  const cheeseGeo = new THREE.PlaneGeometry(2.1, 1.05).rotateX(-Math.PI / 2); const spills = []; const stringMat = new THREE.MeshToonMaterial({ color: 0xffc83a, gradientMap: TOON_GRADIENT, emissive: 0xffb020, emissiveIntensity: 0.28 });
  const stringGeo = mergeGeometries(Array.from({ length: 11 }, (_, i) => { const a = i * 2.4; const r = 0.3 + (i % 3) * 0.1; const side = Math.cos(a) < 0 ? -1 : 1; const high = 0.34 + (i % 4) * 0.13; return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[Math.cos(a) * r, 0, Math.sin(a) * r * 0.5], [Math.cos(a) * r * 0.72 + side * 0.05, high * 0.3, Math.sin(a) * r * 0.36], [side * 0.17, high, Math.sin(a) * 0.08]].map((p) => new THREE.Vector3(...p))), 7, 0.021 - (i % 3) * 0.004, 5); }));
  const held = [0, 1].map(() => { const g = new THREE.Group(); const under = new THREE.Mesh(cheeseGeo, cheeseMat); under.scale.setScalar(0.72); g.add(under, new THREE.Mesh(stringGeo, stringMat)); g.visible = false; scene.add(g); return g; });
  function showSpills(s) {
    let n = 0; for (const q of s.puddles) { if (!q.slick) continue; if (!spills[n]) { const g = new THREE.Group(); const burger = dish('burger', '0.06'); burger.scale.set(0.62, 0.3, 0.62); burger.position.set(0.1, 0.1, -0.05); burger.rotation.set(0.1, 0.6, 0.07); g.add(new THREE.Mesh(cheeseGeo, cheeseMat), burger); g.renderOrder = 2; scene.add(g); spills.push(g); }
      const g = spills[n]; const grow = Math.min(1, (260 - q.left) / 7 + 0.3) * Math.min(1, q.left / 26); g.visible = true; g.position.set(toWorldX(q.x), toWorldY(q.y) + 0.018, 0.34); g.scale.setScalar(Math.max(0.01, grow)); n += 1; } for (; n < spills.length; n += 1) spills[n].visible = false;
    held.forEach((g, i) => { const p = s.p[i]; g.visible = Boolean(p.goo > 0 && p.ground && !p.carried && s.phase === 'fight'); if (!g.visible) return; const big = p.solo ? 1.9 : 1; g.position.set(toWorldX(p.x), toWorldY(p.y) + 0.02, p.solo ? 0.82 : 0.46); const pull = still() ? 1 : 1 + Math.sin(p.goo * 0.9) * 0.16; g.children[1].scale.set(big, big * pull, big); g.children[0].scale.setScalar(0.72 * big); });
  }

  // ---------- REUSABLE PROJECTILE & FIRE HAZARD POOLS (zero per-frame mesh reconstruction!) ----------
  const shotPools = { dye: [], kit: [], art: [], ball: [], pepper: [], cable: [], ears: [], battery: [], pizza: [], burger: [], fire: [] };
  function takeShot(kind) {
    const pool = shotPools[kind];
    let item = pool.find((o) => !o.used);
    if (!item) {
      const g = new THREE.Group();
      if (kind === 'kit') {
        const kit = buildFlyingKitten(0);
        g.add(kit);
        item = { g, kit, used: false };
      } else if (kind === 'art') {
        const ag = new THREE.Group();
        const fr = new THREE.Mesh(artFrameGeo, artFrameMat);
        const frontArt = new THREE.Mesh(artFaceGeo, artFaceMats[0]); frontArt.position.z = 0.04;
        const backArt = new THREE.Mesh(artFaceGeo, artFaceMats[0]); backArt.position.z = -0.04;
        const aura = new THREE.Mesh(dyeSplashGeo, artHaloMat); aura.scale.set(1.65, 1.85, 0.5);
        ag.add(fr, frontArt, backArt, aura);
        g.add(ag);
        item = { g, ag, fr, frontArt, backArt, used: false };
      } else if (kind === 'ball') {
        const b = new THREE.Mesh(tennisGeo, tennisMat);
        const tail = new THREE.Mesh(rushGeo, tennisTail);
        g.add(b, tail);
        item = { g, b, tail, used: false };
      } else if (kind === 'pepper') {
        const c = new THREE.Group();
        c.add(new THREE.Mesh(pepperGeo[0], pepperMats[0]), new THREE.Mesh(pepperGeo[1], pepperMats[1]));
        const tail = new THREE.Mesh(rushGeo, pepperTail); tail.position.z = -0.12;
        g.add(c, tail);
        item = { g, c, tail, used: false };
      } else if (KIT_TAIL[kind]) {
        const c = kind === 'pizza' || kind === 'burger' ? dish(kind) : thing(kind); const tail = new THREE.Mesh(rushGeo, KIT_TAIL[kind]); tail.position.z = -0.12;
        g.add(c, tail);
        item = { g, c, tail, used: false };
      } else if (kind === 'fire') {
        const kit = buildFlyingKitten(0);
        const puff = new THREE.Mesh(fireGeo, fireOuterMat);
        g.add(puff, kit);
        item = { g, kit, puff, used: false };
      } else {
        const bGrp = new THREE.Group();
        const body = new THREE.Mesh(dyeBottleGeo, dyeMatGreen);
        const lbl = new THREE.Mesh(dyeLabelGeo, dyeMatLabel);
        const noz = new THREE.Mesh(dyeNozzleGeo, dyeMatNozzle); noz.position.y = 0.27;
        const aura = new THREE.Mesh(dyeSplashGeo, dyeMatAura);
        bGrp.add(body, lbl, noz, aura);
        g.add(bGrp);
        item = { g, bGrp, body, aura, used: false };
      }
      g.visible = false;
      shotGroup.add(g);
      pool.push(item);
    }
    item.used = true;
    item.g.visible = true;
    return item;
  }
  function resetShots() { for (const k in shotPools) for (const o of shotPools[k]) o.used = false; }
  function hideUnusedShots() { for (const k in shotPools) for (const o of shotPools[k]) if (!o.used && o.g.visible) o.g.visible = false; }

  // Single-draw-call InstancedMesh spark system (up to 180 active sparks, zero material allocations/leaks!)
  const MAX_SPARKS = 180;
  const sparkInst = new THREE.InstancedMesh(sparkGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), MAX_SPARKS);
  sparkInst.frustumCulled = false;
  sparkInst.count = 0;
  sparkInst.visible = false;
  scene.add(sparkInst);
  const _sparkAt = new THREE.Object3D();
  const _sparkCol = new THREE.Color();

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
    else if (lobby || tier >= 2) count = Math.max(1, Math.round(count * 0.4));
    for (let i = 0; i < count && sparks.length < MAX_SPARKS; i += 1) {
      const a = rand(0, Math.PI * 2);
      const v = rand(0.25, 1) * speed;
      const ml = rand(0.3, 1) * life;
      sparks.push({ x: wx, y: wy, z: rand(-0.3, 0.5), vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1.4, vz: rand(-1.5, 2.0), rx: rand(0, 6), ry: rand(0, 6), hex, big: big * rand(0.6, 1.4), life: ml, max: life });
    }
  }

  function spawnRing(wx, wy, hex, flat = false, wz = 0.35, scaleMax = null) {
    const mat = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    const m = new THREE.Mesh(ringGeo, mat);
    m.position.set(wx, wy, wz);
    if (flat) m.rotation.x = Math.PI * 0.48;
    m.scale.setScalar(0.2);
    fxGroup.add(m);
    rings.push({ m, left: 0.34, max: 0.34, flat, scaleMax });
  }

  // Acoustic bass shockwave radiating off the nearest unbroken Marshall amp stack on heavy impacts & boss drops!
  function spawnAmpWave(s, nearWx, hex = 0xffe09c) {
    if (still() || lobby || tier >= 2 || fallen(s) >= 2 || !ampMeshes.length) return;
    let best = null; let bestDist = Infinity;
    for (const am of ampMeshes) {
      if (!whole(s, 'amp', am.idx)) continue;
      const d = Math.abs(am.mesh.position.x - nearWx);
      if (d < bestDist) { bestDist = d; best = am; }
    }
    if (best) spawnRing(best.mesh.position.x, toWorldY(best.spec.y) * 0.56, hex, false, -0.78, 2.5);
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

  // One piece of the boards comes off and falls into the pit.
  function dropBoard(px) {
    const wx = toWorldX(px + PIECE / 2); const block = new THREE.Mesh(fallingDeck, mats.woodDeck); block.position.set(wx, -0.35, stageZ); fxGroup.add(block);
    falling.push({ m: block, vy: 0, rx: rand(-2.5, 2.5), rz: rand(-2.8, 2.8) }); spawnSparks(wx, 0, 18, 0xffb84a, 4.8, 0.8, 1.3);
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

  const applyQuality = () => {
    renderer.setPixelRatio(Math.min(maxRatio, lobby ? 1 : [2, 1.5, 1][tier]));
    const want = !lobby && tier === 0 && !touchPad ? 2048 : 1024;
    if (keyLight.shadow.mapSize.x !== want) {
      keyLight.shadow.mapSize.set(want, want / 2);
      keyLight.shadow.map?.dispose();
      keyLight.shadow.map = null;
    }
    keyLight.castShadow = !lobby && tier === 0;
    propsStageGrp.traverse((o) => { if (o.userData.isCone) o.visible = !lobby && tier < 2; });
  };
  function setLobby(on) {
    const next = Boolean(on);
    if (lobby === next) return;
    lobby = next;
    applyQuality();
  }
  function keepUp(dt) {
    if (lobby || dt <= 0 || dt > 0.25) return;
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

  const PUBLIC_IDS = ['saad', 'sharkas', 'clem', 'bursheh', 'adi', 'hazza3'];
  const warmedFighters = new Set();
  const warmedBosses = new Set();
  const warmedWorlds = new Set();
  let warmedShared = false;
  let warmedAllWorlds = false;
  let warmChain = Promise.resolve();
  let pendingWarmDraw = null;
  const warmStats = { compileMs: {}, totalWarmMs: 0 };

  // Dedicated isolated offscreen warm-up scene mirroring the live scene's exact light counts & FogExp2
  // ([1 Dir, 6 Point, 2 Spot, 1 Hemi] + FogExp2) so background GPU preparation NEVER places temporary
  // fighters, bosses, or white shock-skeleton meshes inside the visible exhibition scene!
  const warmScene = new THREE.Scene();
  warmScene.fog = new THREE.FogExp2(0x071316, 0.0155);
  warmScene.add(new THREE.HemisphereLight(0x6da0b0, 0x16100c, 0.56));
  const warmKeyLight = new THREE.DirectionalLight(0xfff0d6, 2.05);
  warmKeyLight.position.set(3.5, 14, 11);
  warmKeyLight.castShadow = true;
  warmKeyLight.shadow.mapSize.set(512, 256);
  warmScene.add(warmKeyLight);
  for (let i = 0; i < 6; i += 1) { const pl = new THREE.PointLight(0xffffff, 1, 12, 1.4); pl.position.set(i - 2.5, 3, 2); warmScene.add(pl); }
  for (let i = 0; i < 2; i += 1) { const sl = new THREE.SpotLight(0xffffff, 1, 20, Math.PI * 0.24, 0.55, 1.2); sl.position.set(i ? 6 : -6, 10, 4); warmScene.add(sl); }
  const warmCam = new THREE.PerspectiveCamera(42, 16 / 9, 0.2, 120);
  warmCam.position.set(0, 2.2, 20);
  warmCam.lookAt(0, 1.0, 0);

  function warmStatus() {
    const fDone = PUBLIC_IDS.filter((id) => warmedFighters.has(id)).length;
    const bDone = PUBLIC_IDS.filter((id) => warmedBosses.has(id)).length;
    return {
      shared: warmedShared,
      worlds: warmedAllWorlds,
      fightersDone: fDone,
      fightersTotal: PUBLIC_IDS.length,
      bossesDone: bDone,
      bossesTotal: PUBLIC_IDS.length,
      allWarm: warmedShared && warmedAllWorlds && fDone === PUBLIC_IDS.length && bDone === PUBLIC_IDS.length,
    };
  }

  function initObjectTextures(obj) {
    if (!obj) return;
    const seen = new Set();
    const visitMat = (m) => {
      if (!m || seen.has(m)) return;
      seen.add(m);
      for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap', 'emissiveMap', 'alphaMap', 'gradientMap']) {
        if (m[key] && !seen.has(m[key])) {
          seen.add(m[key]);
          try { renderer.initTexture(m[key]); } catch { /* ignore */ }
        }
      }
    };
    obj.traverse((o) => {
      if (!o.material) return;
      if (Array.isArray(o.material)) o.material.forEach(visitMat);
      else visitMat(o.material);
    });
  }

  function ensureSpecialFans(whoList) {
    if (whoList.includes('jassmin') && !fanMeshes[0].jassmin) { // her people come when she does
      const fan = createJassminFans({ steps: TOON_GRADIENT, face: cMatArtistHead, head: cHeadGeo, sign: makeSignMat });
      for (const fm of fanMeshes) { fm.jassmin = fan(fm.col * 2 + fm.row, fm.col + fm.row * 3); fm.jassmin.visible = false; fm.grp.add(fm.jassmin); }
      for (const ff of frontFans) { ff.jassmin = fan(ff.col * 3 + 1, ff.col + 2); ff.jassmin.visible = false; ff.grp.add(ff.jassmin); }
    }
    if (whoList.includes('bursheh') && !fanMeshes[0].bursheh) { // and so do his
      const fan = createBurshehFans({ steps: TOON_GRADIENT, face: cMatArtistHead, head: cHeadGeo, sign: makeSignMat });
      for (const fm of fanMeshes) { fm.bursheh = fan(fm.col * 2 + fm.row, fm.col + fm.row * 3); fm.bursheh.visible = false; fm.grp.add(fm.bursheh); }
      for (const ff of frontFans) { ff.bursheh = fan(ff.col * 2, ff.col + 2); ff.bursheh.visible = false; ff.grp.add(ff.bursheh); }
    }
    if (whoList.includes('hazza3') && !fanMeshes[0].hazza3) { // and the kitchen
      const fan = createHazzaFans({ steps: TOON_GRADIENT, face: cMatArtistHead, head: cHeadGeo, sign: makeSignMat });
      for (const fm of fanMeshes) { fm.hazza3 = fan(fm.col * 2 + fm.row, fm.col + fm.row * 3); fm.hazza3.visible = false; fm.grp.add(fm.hazza3); }
      for (const ff of frontFans) { ff.hazza3 = fan(ff.col * 2 + 1, ff.col + 2); ff.hazza3.visible = false; ff.grp.add(ff.hazza3); }
    }
  }

  async function runWarmUp(ids = PUBLIC_IDS, { venue = null, allowScene = false } = {}) {
    const tStart = performance.now();
    const worldChanged = venue != null && !warmedAllWorlds && !warmedWorlds.has(world({ venue }));
    if (venue != null) ensureVenue({ venue });
    ensureSpecialFans(ids);

    const firstSharedPass = !warmedShared;
    const useLiveScene = Boolean(allowScene && firstSharedPass);
    const neededIds = firstSharedPass
      ? ids
      : ids.filter((id) => !warmedFighters.has(id) || !warmedBosses.has(id));
    if (!firstSharedPass && !worldChanged && neededIds.length === 0) return 0;

    // Pre-allocate 1 representative mesh per public projectile pool + 1 cheese spill + transient FX + all 8 worlds' shared paints once
    const tempShots = [];
    const tempFxMeshes = [];
    const tempWorldGeos = [];
    const tempWorldMats = [];
    const worldWarmHost = useLiveScene ? fxGroup : warmScene;
    if (firstSharedPass) {
      warmedShared = true;
      for (const kind of ['dye', 'kit', 'art', 'ball', 'cable', 'ears', 'battery', 'pizza', 'burger', 'fire']) {
        const item = takeShot(kind);
        item.g.position.set(0, 1.2, 0.5);
        tempShots.push(item);
      }
      if (!spills[0]) {
        const g = new THREE.Group();
        const burger = dish('burger', '0.06');
        burger.scale.set(0.62, 0.3, 0.62);
        burger.position.set(0.1, 0.1, -0.05);
        burger.rotation.set(0.1, 0.6, 0.07);
        g.add(new THREE.Mesh(cheeseGeo, cheeseMat), burger);
        g.renderOrder = 2;
        g.visible = false;
        scene.add(g);
        spills.push(g);
      }
      // Warm every transient FX geometry + material variant (spawnRing, spawnRush, falling wood chunks/decks, dye splats, maple/heart/claw)
      const ringWarmMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
      const rushWarmMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const clawWarmMat = new THREE.MeshBasicMaterial({ map: clawTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
      for (const [geo, mat, ownedMat] of [
        [ringGeo, ringWarmMat, true],
        [rushGeo, rushWarmMat, true],
        [clawGeo, clawWarmMat, true],
        [chunkGeo, mats.woodDeck, false],
        [fallingDeck, mats.woodDeck, false],
        [splatGeo, dyeSplatMat, false],
        [mapleGeo, mapleMat, false],
        [heartGeo, heartMats[0], false],
      ]) {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(0, 1.2, 0.5);
        worldWarmHost.add(m);
        tempFxMeshes.push([m, ownedMat ? mat : null, worldWarmHost]);
      }

      // Pre-compile ALL 8 worlds' shared paints (solid/both plain & instanced, bright, water, curtain, lamps, sky, unlit disc)
      // so rotating to any unseen world of the 8 venues never stalls with a full-scene compile!
      const wp = buildPlace.paints;
      if (wp) {
        const triGeo = new THREE.BufferGeometry();
        triGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.2, 0, 0, 0, 0.2, 0], 3));
        triGeo.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1], 3));
        triGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
        tempWorldGeos.push(triGeo);
        const ptGeo = new THREE.BufferGeometry();
        ptGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, -4], 3));
        ptGeo.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1], 3));
        ptGeo.setAttribute('size', new THREE.Float32BufferAttribute([2], 1));
        ptGeo.setAttribute('beat', new THREE.Float32BufferAttribute([1, 0], 2));
        tempWorldGeos.push(ptGeo);
        const skyWarmMat = new THREE.MeshBasicMaterial({ map: glowTex, fog: false, toneMapped: false, depthWrite: false });
        const discWarmMat = new THREE.MeshBasicMaterial({ color: 0xf0525a, fog: false, toneMapped: false });
        const patchWarmMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffffff, transparent: true, opacity: 0.5, fog: false, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
        tempWorldMats.push(skyWarmMat, discWarmMat, patchWarmMat);
        const addW = (obj) => { obj.position.set(0, 1, -4); worldWarmHost.add(obj); tempFxMeshes.push([obj, null, worldWarmHost]); };
        for (const m of [wp.solid, wp.both, wp.bright, wp.water, wp.curtain, skyWarmMat, discWarmMat, patchWarmMat]) {
          addW(new THREE.Mesh(triGeo, m));
        }
        for (const m of [wp.solid, wp.both]) {
          const im = new THREE.InstancedMesh(triGeo, m, 1);
          im.setMatrixAt(0, new THREE.Matrix4());
          im.setColorAt(0, new THREE.Color(0xffffff));
          addW(im);
        }
        addW(new THREE.Points(ptGeo, wp.lamps));
      }
    }

    const { roots, bossRoots, textures } = fighters.getWarmTargets(neededIds);
    for (const tex of textures) { try { renderer.initTexture(tex); } catch { /* ignore */ } }

    // Stage unmounted roots & bosses strictly in the isolated offscreen warmScene when live scene is visible
    // (only touch live scene during initial pre-reveal boot when #boot covers the canvas and frame() is paused).
    const hostScene = useLiveScene ? scene : warmScene;
    const hostCam = useLiveScene ? camera : warmCam;
    const hostKey = useLiveScene ? keyLight : warmKeyLight;
    const warmGroup = new THREE.Group();
    const mountedTargets = [];
    const restore = [];
    const stageRoot = (obj, xPos) => {
      if (!obj) return;
      const prevParent = obj.parent;
      // Never mutate or re-parent live mounted objects while the exhibition is visible!
      if (prevParent && !useLiveScene) return;
      const prevPos = obj.position.clone();
      initObjectTextures(obj);
      const childStates = [];
      obj.traverse((o) => {
        childStates.push([o, o.visible, o.isInstancedMesh ? o.count : null]);
        o.visible = true;
        if (o.isInstancedMesh && o.count < 1) o.count = 1;
      });
      if (!prevParent) {
        obj.position.set(xPos, 0, 0.44);
        warmGroup.add(obj);
      } else {
        mountedTargets.push(obj);
      }
      restore.push(() => {
        for (const [o, vis, cnt] of childStates) {
          o.visible = vis;
          if (cnt !== null) o.count = cnt;
        }
        if (!prevParent) {
          warmGroup.remove(obj);
          obj.position.copy(prevPos);
        }
      });
    };

    roots.forEach((r, idx) => stageRoot(r, -2 + (idx % 3) * 2));
    bossRoots.forEach(({ inst }, idx) => {
      if (inst.root.parent && !useLiveScene) return;
      try {
        inst.look?.update?.(0.1, { jaw: 0.4, hit: 1, rise: 1, how: { face: idx % 2 ? -1 : 1, cast: 6, wind: 0.5, roar: 1 }, still: false });
      } catch { /* ignore */ }
      stageRoot(inst.root, idx % 2 === 0 ? -2.4 : 2.4);
    });
    hostScene.add(warmGroup);

    // Toggle representative boss & combat effects on ONLY during initial pre-reveal live-scene pass
    const prevLobby = lobby;
    const prevCastShadow = hostKey.castShadow;
    const prevBeams = spotBeams.map((sb) => sb.m.visible);
    const prevBehind = behind.map((h) => [h.visible, h.material.opacity]);
    const prevShields = combatFx.map((cf) => [cf.shieldGrp.visible, cf.emptyRing.visible, cf.markGrp.visible, cf.starGrp.visible, cf.dazeGrp.visible]);
    const prevHeld = held.map((h) => h.visible);
    const prevSpill = spills[0]?.visible ?? false;
    const prevFlame = flames[0]?.[0]?.visible ?? false;
    const prevSparkVis = sparkInst.visible;
    const prevSparkCount = sparkInst.count;
    const prevPawVis = paws[0]?.visible ?? false;
    const prevClemCount = marks.clem ? marks.clem.count : 0;
    const prevBf = bossFx.map((bf) => [bf.beamGrp.visible, bf.riftMesh.visible, bf.riftRingA.visible, bf.riftRingB.visible, bf.hookMesh.visible, bf.hookTip.visible]);
    const prevHeadlinerVis = headlinerMesh.visible;
    const prevCamPos = camera.position.clone();
    const prevCamQuat = camera.quaternion.clone();

    if (useLiveScene) {
      spotBeams.forEach((sb) => { sb.m.visible = true; });
      behind.forEach((h) => { h.visible = true; h.material.opacity = 0.5; });
      combatFx.forEach((cf) => { cf.shieldGrp.visible = true; cf.emptyRing.visible = true; cf.markGrp.visible = true; cf.starGrp.visible = true; cf.dazeGrp.visible = true; });
      held.forEach((h) => { h.visible = true; });
      if (spills[0]) spills[0].visible = true;
      if (flames[0]?.[0]) flames[0][0].visible = true;
      if (paws[0]) { paws[0].position.set(0, 0, 0.44); paws[0].visible = true; }
      if (marks.clem) marks.clem.count = Math.max(1, prevClemCount);
      bossFx.forEach((bf) => { bf.beamGrp.visible = true; bf.riftMesh.visible = true; bf.riftRingA.visible = true; bf.riftRingB.visible = true; bf.hookMesh.visible = true; bf.hookTip.visible = true; });
      headlinerMesh.visible = true;
      sparkInst.count = Math.max(1, prevSparkCount);
      sparkInst.visible = true;
      camera.position.set(0, 2.2, 20);
      camera.lookAt(0, 1.0, 0);
      camera.clearViewOffset();
    }

    // Compile shadow-off (Tier 1/2) FIRST, then shadow-on (Tier 0) LAST against LIVE `scene` as targetScene
    // (Three.js compileAsync(obj, cam, targetScene) compiles obj synchronously against targetScene's exact lights/fog
    // WITHOUT adding warmGroup to live scene — zero ghost fighters, zero shadow flicker across awaits!).
    // Then materialize real default-framebuffer (ACESFilmic + sRGB + MSAA) hardware PSOs with a 2x2 scissor draw
    // of isolated warmScene scheduled synchronously right before the live frame draw inside view.draw()
    // so ZERO warm pixels can ever be composited to the screen and ZERO duplicate offscreen RT programs are created!
    try {
      const compileTargets = useLiveScene ? [scene] : [warmGroup, ...mountedTargets];
      const prevRT = renderer.getRenderTarget();
      const drawWarm = renderer.render.bind(renderer);

      for (const shadowOn of [false, true]) {
        const savedLiveShadow = keyLight.castShadow;
        keyLight.castShadow = shadowOn;
        warmKeyLight.castShadow = shadowOn;
        renderer.setRenderTarget(prevRT);
        const pending = [];
        for (const tObj of compileTargets) {
          if (typeof renderer.compileAsync === 'function') {
            pending.push(renderer.compileAsync(tObj, useLiveScene ? camera : warmCam, scene));
          } else {
            renderer.compile(tObj, useLiveScene ? camera : warmCam, scene);
          }
        }
        // Restore live keyLight.castShadow synchronously BEFORE awaiting parallel shader completion so live frames never flicker!
        if (!useLiveScene) keyLight.castShadow = savedLiveShadow;
        if (pending.length) await Promise.all(pending);
        // Trigger WebGLProgram.onFirstUse() upfront so cachedUniforms & cachedAttributes are ready before the first live draw
        if (renderer.info.programs) {
          for (const prog of renderer.info.programs) {
            try { prog.getUniforms?.(); } catch { /* ignore */ }
          }
        }
        if (useLiveScene) {
          keyLight.castShadow = shadowOn;
          renderer.setRenderTarget(prevRT);
          renderer.setScissor(0, 0, 2, 2);
          renderer.setScissorTest(true);
          drawWarm(hostScene, hostCam);
          renderer.setScissorTest(false);
        } else {
          await new Promise((resolve) => {
            let done = false;
            const finish = () => {
              if (done) return;
              done = true;
              clearTimeout(timer);
              if (pendingWarmDraw === runStep) pendingWarmDraw = null;
              resolve();
            };
            const timer = setTimeout(finish, 250);
            const runStep = () => {
              const savedScissor = renderer.getScissorTest();
              renderer.setRenderTarget(null);
              renderer.setScissor(0, 0, 2, 2);
              renderer.setScissorTest(true);
              drawWarm(hostScene, hostCam);
              renderer.setScissorTest(savedScissor);
              finish();
            };
            pendingWarmDraw = runStep;
          });
        }
      }
    } catch { /* fallback if context unavailable */ } finally {
      pendingWarmDraw = null;
      renderer.setScissorTest(false);
      restore.forEach((fn) => fn());
      hostScene.remove(warmGroup);
      for (const item of tempShots) { item.used = false; item.g.visible = false; }
      for (const [m, ownedMat, host] of tempFxMeshes) { host.remove(m); ownedMat?.dispose(); }
      for (const g of tempWorldGeos) g.dispose();
      for (const m of tempWorldMats) m.dispose();
      if (useLiveScene) {
        spotBeams.forEach((sb, i) => { sb.m.visible = prevBeams[i]; });
        behind.forEach((h, i) => { [h.visible, h.material.opacity] = prevBehind[i]; });
        combatFx.forEach((cf, i) => { [cf.shieldGrp.visible, cf.emptyRing.visible, cf.markGrp.visible, cf.starGrp.visible, cf.dazeGrp.visible] = prevShields[i]; });
        held.forEach((h, i) => { h.visible = prevHeld[i]; });
        if (spills[0]) spills[0].visible = prevSpill;
        if (flames[0]?.[0]) flames[0][0].visible = prevFlame;
        if (paws[0]) paws[0].visible = prevPawVis;
        if (marks.clem) marks.clem.count = prevClemCount;
        bossFx.forEach((bf, i) => {
          [bf.beamGrp.visible, bf.riftMesh.visible, bf.riftRingA.visible, bf.riftRingB.visible, bf.hookMesh.visible, bf.hookTip.visible] = prevBf[i];
        });
        headlinerMesh.visible = prevHeadlinerVis;
        sparkInst.count = prevSparkCount;
        sparkInst.visible = prevSparkVis;
        lobby = prevLobby;
        camera.position.copy(prevCamPos);
        camera.quaternion.copy(prevCamQuat);
      }
      hostKey.castShadow = prevCastShadow;
    }

    if (firstSharedPass && buildPlace.paints) warmedAllWorlds = true;
    for (const id of neededIds) {
      if (fighters.ready([id])) warmedFighters.add(id);
      if (fighters.bossReady([id])) warmedBosses.add(id);
    }
    if (curVenueSeed >= 0) warmedWorlds.add(world({ venue: curVenueSeed }));
    const elapsedWarm = Math.round(performance.now() - tStart);
    warmStats.compileMs[ids.join(',')] = elapsedWarm;
    warmStats.totalWarmMs += elapsedWarm;
    if (useLiveScene) prepared = `${lobby} ${tier} ${curVenueSeed} ${ids.slice(0, 2)} true`;
    return elapsedWarm;
  }

  function warmUpAssets(ids = PUBLIC_IDS, opts = {}) {
    warmChain = warmChain.then(() => runWarmUp(ids, opts), () => runWarmUp(ids, opts));
    return warmChain;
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
    get stats() { return { ...renderer.info.memory, ...renderer.info.render, programs: renderer.info.programs?.length || 0, tier, lobby, warmStats: { ...warmStats }, warmStatus: warmStatus(), liveSceneChildren: scene.children.length, warmSceneChildren: warmScene.children.length }; },
    setLobby,
    keepUp,
    setHeadliner: paintHeadliner,
    prepareVenue(venueSeed) { ensureVenue({ venue: venueSeed }); },
    warmUpAssets,
    warmStatus,
    waitWarm() { return warmChain; },
    // Count visible top-level fighter/boss character roots inside the live scene (must never exceed 2 — verifies zero ghost models!)
    visibleLiveFighters() {
      let n = 0;
      for (const ch of scene.children) {
        if (!ch.visible) continue;
        let hasSkinned = false;
        ch.traverse((o) => { if (o.visible && o.isSkinnedMesh) hasSkinned = true; });
        if (hasSkinned) n += 1;
      }
      return n;
    },
    meet: fighters.meet, ready: fighters.ready, lost: fighters.lost,
    bossReady: fighters.bossReady, bossLost: fighters.bossLost,
    preloadBoss: fighters.preloadBoss,
    loadStatus: fighters.loadStatus,
    onLoadProgress: fighters.onProgress,
    retryLoad: fighters.retryFailed,
    useSimpleBosses: fighters.allowSimpleBosses,
    get cam() { return camState; },
    // Project both fighters' current screen-space bounding boxes (CSS pixels inside #screen) for layout/prompt clearance verification
    projectFighters(s) {
      const out = [];
      for (const i of [0, 1]) {
        const p = s.p[i]; const id = s.who[i];
        const h = p.solo ? (BOSS_HEAD_TOP[id] || 3.4) : (HEAD_TOP[id] || 2.0);
        const w = p.solo ? 1.55 : 0.72;
        const wx = toWorldX(p.x); const wy = toWorldY(p.y);
        const [xL, yT] = projectToScreen(wx - w, wy + h, 0.44);
        const [xR, yB] = projectToScreen(wx + w, wy, 0.44);
        out.push({ id, left: Math.min(xL, xR) / dots, right: Math.max(xL, xR) / dots, top: Math.min(yT, yB) / dots, bottom: Math.max(yT, yB) / dots });
      }
      return out;
    },
    // how much of the lower edge lies under the score boxes, of the upper edge under the menu bar, of the right side under the round buttons, and left side under a setup drawer
    keepClear(px, top = 0, right = 0, pad = false, left = 0) { covered = px; barred = top; beside = right; leftInset = left; if (touchPad !== pad) { touchPad = pad; applyQuality(); } },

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
        if (k > 6 || isBossAttacker) { dips.ampPulse = Math.max(dips.ampPulse, isBossAttacker ? 1.4 : 1.05); spawnAmpWave(s, wx, foeHex); }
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
        dips.ampPulse = 1.45;
        spawnAmpWave(s, wx, 0xffc850);
        spawnSparks(wx, wy, 30, 0xffc850, 7.2, 0.72, 1.35);
        spawnRing(wx, wy, 0xffb84a, false);
        word(x, y - 34, 'SMASHED!', '#ffd86a', 19, 1.0);
        const column = k >= BIT.column && k < BIT.pad ? venueLayout(s).towers[k - BIT.column] : null; const long = column ? (column.low - column.top) * PX : 0;
        if (!still()) {
          for (let q = 0; q < (column ? 16 : 9); q += 1) {
            const mat = q % 3 === 0 ? mats.goldRail : (q % 2 === 0 ? mats.steel : mats.tolex); const box = column && q % 3; // a column comes down in the cabinets it was made of
            const block = new THREE.Mesh(chunkGeo, box ? mats.tolex : mat);
            block.position.set(wx + rand(-1, 1) * (column ? 0.5 : 1.8), wy + rand(-0.3, 0.3) - long * rand(0, 1), rand(-0.2, 0.8));
            block.scale.set(rand(0.9, 1.9), rand(0.9, 1.8), rand(0.8, 1.6)).multiplyScalar(box ? 1.7 : 1);
            fxGroup.add(block);
            falling.push({ m: block, vx: rand(-6.5, 6.5) * (column ? 0.6 : 1), vy: rand(3.5, 9.5) * (column ? 0.5 : 1), rx: rand(-10, 10), rz: rand(-10, 10) });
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
      if (what === 'clack') spawnSparks(wx, wy, 9, 0xffe98a, 3.4, 0.35, 0.7);
      if (what === 'zap') { spawnSparks(wx, wy, 22, 0xffe98a, 6, 0.45, 0.9); spawnSparks(wx, wy, 10, 0x9cc8ff, 5, 0.4, 0.9); spawnRing(wx, wy, 0x8fc0ff, false); shake = Math.max(shake, 0.2); bang = { x: wx, y: wy, left: 0.3, col: 0x9cc8ff, k: 8 }; word(x, y - 50, 'ELECTROCUTED!', '#ffe96a', 16, 1.05); }
      if (what === 'jolt') { spawnSparks(wx, wy, 10, 0xffe98a, 4.4, 0.35, 0.75); bang = { x: wx, y: wy, left: 0.14, col: 0x9cc8ff, k: 5 }; word(x, y - 46, 'BZZT', '#ffe96a', 13, 0.6); }
      if (what === 'goo') { spawnSparks(wx, wy, 20, 0xffd24a, 5, 0.55, 1.1); spawnSparks(wx, wy, 8, 0xd8402c, 4, 0.5, 1); spawnRing(wx, wy, 0xffd24a, false); word(x, y - 42, 'STUCK!', '#ffd24a', 16, 0.9); }
      if (what === 'loose') spawnSparks(wx, wy + 0.1, 10, 0xffd24a, 3.6, 0.4, 0.9);
      if (what === 'plop') { spawnSparks(wx, wy + 0.1, 12, 0xf0a040, 3.4, 0.45, 1); spawnSparks(wx, wy + 0.1, 5, 0x7ac84a, 3, 0.45, 0.9); }
      if (what === 'catch') { spawnSparks(wx, wy, 6, 0xffe08a, 2.2, 0.3, 0.6); word(x, y - 34, 'CAUGHT!', '#d4b8ff', 13, 0.7); }
      if (what === 'slam') { shake = still() ? 0 : 0.7; spawnSparks(wx, wy + 0.1, 30, 0xff9a3c, 7, 0.6, 1.5); spawnSparks(wx, wy + 0.1, 16, 0xb89a78, 4.4, 0.9, 2.2); spawnRing(wx, wy + 0.1, 0xff8a2a, true); bang = { x: wx, y: wy + 0.4, left: 0.26, col: 0xff8a2a, k: 10 }; dips.ampPulse = Math.max(dips.ampPulse, 1.2); }
      if (what === 'bats') { spawnSparks(wx, wy, 18, 0x4a070c, 5, 0.6, 1.5); spawnRing(wx, wy, 0xb0202a, false); shake = Math.max(shake, 0.16); }
      if (what === 'bite') { spawnSparks(wx, wy, 16, 0xc8102a, 5, 0.5, 1.1); spawnRing(wx, wy, 0xff3a2a, false); shake = Math.max(shake, 0.3); word(x, y - 30, 'BITTEN!', '#ff7a6a', 17, 1); }
      if (what === 'sip') { spawnSparks(wx, wy, 8, 0xc8102a, 3.2, 0.5, 0.9); shake = Math.max(shake, 0.1); if (k === 1) word(s.p[who].x, s.p[who].y - 128, 'THANK YOU', '#8df0a8', 15, 1); }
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
        const targetP = k >= 0 && k < 2 ? s.p[k] : null;
        word(x, targetP ? targetP.y - (targetP.solo ? 148 : 98) : y - 74, 'STICKY!', '#42ffbe', 14, 0.95);
        // Also coat a nearby unbroken amp cabinet grill or the stage deck right beneath the splashed victim!
        const hitAmp = fallen(s) < 2 && ampMeshes.find((am) => whole(s, 'amp', am.idx) && Math.abs(x - am.spec.cx) < am.spec.w * 0.58 && y >= am.spec.y - 6 && y <= FLOOR + 4);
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
          const [l, r] = exits(s); word(who === 0 ? l + 120 : r - 120, PIT - 36, pickOne(talk.cries), talk.tone, 14, 1.5);
          if (id === 'saad') { spawnHeart(toWorldX(l + 110), toWorldY(PIT) + 0.5); spawnRose(toWorldX(l + 120), wx); }
        }
      }
      if (what === 'clash') {
        spawnSparks(wx, wy, 28, 0xffe49c, 7.5, 0.65, 1.4);
        spawnRing(wx, wy, 0xffffff, false);
        shake = 0.45; dips.ampPulse = 1.25;
        spawnAmpWave(s, wx, 0xffe49c);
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
        shake = 0.5; dips.ampPulse = 1.35;
        spawnAmpWave(s, wx, tintHex);
      }
      if (what === 'shoot') {
        // Saad sprays bright emerald hair dye; Adam launches kittens; Clem throws framed dark art!
        if (k === 0) spawnSparks(wx, wy, 10, 0x16f5b0, 3.8, 0.38, 1.05);
        else if (k === 2) { spawnSparks(wx, wy, 9, 0xe62058, 3.8, 0.42, 1.05); spawnSparks(wx, wy, 4, 0xf2c85c, 3.0, 0.32, 0.85); }
        else spawnSparks(wx, wy, 8, k > 4 ? 0xffe98a : k === 4 ? 0xff4a24 : 0xffb844, 3.4, 0.32, 0.95);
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
        flash = still() ? 0 : 0.5; shake = 0.9; dips.ampPulse = 1.45;
        spawnAmpWave(s, wx, hex);
        near(COLS, 1);
        for (const r of [0, 1]) spawnRing(wx, wy + 0.05 + r * 0.02, hex, true);
        spawnSparks(wx, wy + 0.3, 26, hex, 8.5, 0.9, 1.3); spawnSparks(wx, wy + 0.1, 22, 0x6b6157, 6.5, 0.8, 2.2);
        if (!still()) for (let q = 0; q < 26; q += 1) ember(wx, wy, hex, 1.6);
        if (!still()) for (let q = 0; q < 7; q += 1) { const block = new THREE.Mesh(chunkGeo, mats.woodDeck); block.position.set(wx + rand(-1.3, 1.3), wy + 0.1, rand(0.2, 1.3)); block.scale.setScalar(rand(0.6, 1.5)); fxGroup.add(block); falling.push({ m: block, vx: rand(-4.5, 4.5), vy: rand(5, 10), rx: rand(-9, 9), rz: rand(-9, 9) }); }
        cryCD = Math.max(cryCD, 2.4);
        word(x, y - (TALL[id] ? 176 : 104), talk.boss, css(hex), 26, 1.75);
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
        const { from, to, cut } = venueLayout(s); [0, 1].forEach((k) => { for (let i = Math.max(cut[who], s.chips[k]); i < cut[who + 1]; i += 1) dropBoard(k ? to - PIECE - i * PIECE : from + i * PIECE); }); // what a boss has broken off is gone already
      }
      if (what === 'chip') { shake = still() ? 0 : 0.6; dips.ampPulse = Math.max(dips.ampPulse, 1.25); spawnAmpWave(s, wx, 0xffd86a); near(4, 1); dropBoard(x - PIECE / 2); word(x, y - 30, 'SMASHED!', '#ffd86a', 19, 1.0); }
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
      const hlBoost = headlinerName ? 1.18 : 1;
      hemi.intensity = 0.56 * (1 - dark * 0.62) * (headlinerName ? 1.08 : 1);
      keyLight.intensity = 2.05 * (1 - dark * 0.8) * hlBoost + flash * 1.4;
      gateLight.intensity = 26 * (1 - dark * 0.8) * (headlinerName ? 1.35 : 1);
      if (headlinerMesh.visible) headlinerMesh.position.y = 5.1 + (still() ? 0 : Math.sin(t * 1.8) * 0.05);
      oriEnv.update(still() ? 0 : t, dark, renderer.getDrawingBufferSize(_size).y / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))); scene.fog.color.setHex(oriEnv.look.fog).multiplyScalar(1 - dark * 0.62); scene.background.copy(scene.fog.color);

      // Tracking concert spotlights + volumetric beams: single boss gets both beams; simultaneous bosses each get their own!
      const bothBoss = s.p[0].solo > 0 && s.p[1].solo > 0;
      const soloOnly = bothBoss ? -1 : s.p.findIndex((p) => p.solo > 0);
      const showBeams = !lobby && tier < 2;
      for (let i = 0; i < 2; i += 1) {
        const focusIdx = soloOnly >= 0 ? soloOnly : i;
        const fp = s.p[focusIdx];
        const fId = s.who[focusIdx];
        const isLockedBoss = fp.solo > 0;
        const beamHex = isLockedBoss ? (GLOW[fId] ?? TINT_HEX[fId]) : (SPOT[fId] ?? TINT_HEX[fId]);
        const txSpot = toWorldX(fp.x);
        const tySpot = toWorldY(fp.y) + (isLockedBoss ? 1.85 : 0.95);
        spots[i].sl.color.setHex(beamHex);
        spots[i].sl.intensity = isLockedBoss ? (24 + dark * 12) : (16 + dark * 10);
        spots[i].tgt.position.set(txSpot, tySpot, 0);

        const sb = spotBeams[i];
        sb.m.visible = showBeams && !fp.carried;
        if (sb.m.visible) {
          const mx = spots[i].mountX * 0.92; const my = 9.8; const mz = -0.55;
          const dx = txSpot - mx; const dy = tySpot - my;
          const dist = Math.max(4, Math.hypot(dx, dy) + (isLockedBoss ? 2.4 : 1.8));
          sb.m.position.set(mx, my, mz);
          sb.m.lookAt(txSpot, tySpot, mz);
          const spread = isLockedBoss ? 2.45 : 1.45;
          sb.m.scale.set(spread, spread, dist);
          sb.mat.uniforms.uColor.value.setHex(beamHex);
          sb.mat.uniforms.uOpacity.value = isLockedBoss ? (0.32 + Math.sin(t * 5 + i) * 0.04) : (0.12 * (1 - dark * 0.45));
        }
      }
      if (bang.left > 0) {
        bangLight.color.setHex(bang.col);
        bangLight.intensity = bang.left * 55;
        bangLight.position.set(bang.x, bang.y, 1.5);
      } else {
        bangLight.intensity = 0;
      }

      // Update 3D Stage Planks (batched InstancedMeshes), Collapse Warning Glow, End-Caps, Balconies, Moving Rig & Amp Bass Pulse
      const lost = fallen(s);
      const [a, z] = edges(s);
      const next = FALLS[lost];
      const loose = next && s.round > next - WARN && s.phase === 'fight';
      const { cut } = curLayout; const loosen = loose && lost < 3 ? [0, 1].map((k) => cut[lost + 1] - Math.max(cut[lost], s.chips[k])) : [0, 0]; // how many pieces on either side fall next
      const wob = () => (loose && !still() ? rand(-0.04, 0.04) : 0);

      const waves = s.shots.filter((q) => q.kind === 10 && q.y === FLOOR); const heave = (x) => { let up = 0; let tilt = 0; for (const q of waves) { const d = (x - q.x) / 42; const h = Math.exp(-d * d) * Math.min(1, q.left / 7); up += h; tilt += h * d; } return [up * 0.62, tilt * 0.55]; }; // where the brute's wave is right now the boards stand up
      let alivePlanks = 0;
      let crackPlanks = 0;
      for (let idx = 0; idx < plankCount; idx += 1) {
        const px = FROM + idx * PIECE;
        if (px < a || px >= z) continue;
        const activeIdx = Math.round((px - a) / PIECE);
        const totalActive = Math.round((z - a) / PIECE);
        const breaking = Boolean(loose && (lost > 2 || activeIdx < loosen[0] || activeIdx >= totalActive - loosen[1]));
        const [up, tilt] = waves.length ? heave(px + PIECE / 2) : [0, 0]; plankAt.position.set(plankBaseXs[idx] + (breaking ? wob() : 0), (breaking ? -Math.abs(wob()) : 0) + up, stageZ); plankAt.rotation.z = tilt;
        plankAt.updateMatrix();
        for (const im of plankInsts) im.setMatrixAt(alivePlanks, plankAt.matrix);
        alivePlanks += 1;
        if (breaking || up > 0.3) {
          plankCrackInst.setMatrixAt(crackPlanks, plankAt.matrix);
          crackPlanks += 1;
          mats.crackGlow.emissiveIntensity = 1.6 + Math.sin(t * 24) * 1.1;
        }
      }
      for (const im of plankInsts) {
        im.count = alivePlanks;
        im.visible = alivePlanks > 0;
        im.instanceMatrix.needsUpdate = true;
      }
      plankCrackInst.count = crackPlanks;
      plankCrackInst.visible = crackPlanks > 0;
      if (crackPlanks > 0) plankCrackInst.instanceMatrix.needsUpdate = true;
      const hasDeck = z > a;
      capL.visible = hasDeck; capR.visible = hasDeck;
      if (hasDeck) {
        capL.position.set(toWorldX(a) - 0.14, 0, stageZ);
        capR.position.set(toWorldX(z) + 0.14, 0, stageZ);
      }
      emblemMesh.visible = shade.visible = lost < 4; shade.position.x = toWorldX((a + z) / 2); shade.scale.set((z - a) * PX + 0.5, 1, stageDepth + 1.6);

      // Dynamic Procedural Balconies + spring dip (hides cleanly when shattered by a boss!)
      for (const bm of balMeshes) {
        const alive = lost < 1 && whole(s, 'bridge', bm.idx);
        bm.mesh.visible = alive;
        if (alive) bm.mesh.position.set(toWorldX(bm.spec.cx) + wob(), toWorldY(bm.spec.y) - bm.dip, 0);
      }
      // Dynamic Procedural Recessed Marshall Amps + punchy 3D speaker cone bass thump & LED overdrive!
      const th = dips.ampPulse * 0.16;
      const coneScale = 1 + dips.ampPulse * 0.085;
      mats.speakerCone.emissiveIntensity = Math.min(0.65, dips.ampPulse * 0.52);
      mats.redLed.emissiveIntensity = 2.4 + dips.ampPulse * 2.8;
      for (const am of ampMeshes) {
        const alive = lost < 2 && whole(s, 'amp', am.idx);
        am.mesh.visible = alive;
        if (alive) {
          am.mesh.position.x = toWorldX(am.spec.cx) + (lost === 1 ? wob() : 0);
          const bz = am.mesh.userData.baseConeZ;
          for (const cn of am.mesh.userData.cones) {
            cn.position.z = bz + th;
            cn.scale.set(coneScale, coneScale, 1 + dips.ampPulse * 0.18);
          }
        }
      }
      // Dynamic Procedural Moving Overhead Light Rigs & Vertical Elevators!
      for (const rm of rigMeshes) {
        const alive = lost < 3 && whole(s, 'rig', rm.idx);
        rm.mesh.visible = alive;
        if (alive) {
          const [rx, , ry] = rigAt(s, rm.spec);
          rm.mesh.position.set(toWorldX(rx) + (lost === 2 ? wob() : 0), toWorldY(ry) - rm.dip, 0); for (const q of rm.mesh.userData.cables) q.scale.y = ROOF - rm.mesh.position.y;
        }
      }
      // The columns hang until the boards under them go, or a boss breaks them
      for (const tm of towerMeshes) { tm.mesh.visible = lost < 3 && whole(s, 'column', tm.idx); if (tm.mesh.visible) tm.mesh.position.x = toWorldX(tm.spec.cx) + (lost === 2 ? wob() * 0.6 : 0); }

      // Glowing 3D Bass-Drop Subwoofer Bounce Pads!
      const activeSprings = springs(s);
      for (const sm of springMeshes) {
        const alive = activeSprings.some((q) => q.cx === sm.spec.cx && q.y === sm.spec.y);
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
        sh.position.set(toWorldX(fp.x), toWorldY(bestY) + 0.022, bestY < FLOOR - 1 ? -0.34 : (fp.solo ? 0.82 : 0.44));
        const bMul = fp.solo ? 1.85 : 1.0;
        sh.scale.set(k * bMul, 1, k * bMul);
        sh.material.opacity = 0.78 * k;
      }

      // Keep 3D hair-dye splatters synced with moving rigs, balconies, amps, towers & collapsing stage planks!
      for (const sp of splats) {
        if (sp.rig) {
          sp.m.visible = lost < 3 && whole(s, 'rig', sp.rig.idx);
          if (sp.m.visible) {
            const [rx, , ry] = rigAt(s, sp.rig.spec);
            sp.m.position.x = toWorldX(rx + sp.offX);
            sp.m.position.y = toWorldY(ry) - sp.rig.dip + (sp.isDrip ? sp.dripOffY : 0.018);
          }
        } else if (sp.bal) {
          sp.m.visible = lost < 1 && whole(s, 'bridge', sp.bal.idx);
          if (sp.m.visible) sp.m.position.y = toWorldY(sp.bal.spec.y) - sp.bal.dip + (sp.isDrip ? sp.dripOffY : 0.018);
        } else if (sp.amp) {
          sp.m.visible = lost < 2 && whole(s, 'amp', sp.amp.idx);
        } else if (sp.tower) {
          sp.m.visible = sp.tower.mesh.visible;
        } else if (sp.stageX !== undefined) {
          sp.m.visible = sp.stageX >= a && sp.stageX <= z;
        }
      }
      const fresh = !still() || t > arcWait; if (fresh) { arcs = 0; arcWait = t + 0.3; } // somebody who wants less movement gets bolts that stay a while
      // Dripping emerald hair-dye, crimson bleed droplets, slide dust, 3D Guard Shield & Status Halos!
      for (let i = 0; i < 2; i += 1) {
        const dp = s.p[i];
        const fxC = combatFx[i];
        const px = toWorldX(dp.x);
        const py = toWorldY(dp.y);
        const pz = dp.solo ? 0.82 : 0.44;

        // 3D Guard Shield Bubble (fitted per boss silhouette so every boss stays enclosed cleanly even at low shield!)
        const whoId = s.who[i];
        const headTop = dp.solo ? (BOSS_HEAD_TOP[whoId] || 3.55) : ((HEAD_TOP[whoId] || 2.08) - (dp.low ? 0.24 : 0));
        fxC.shieldFlash = Math.max(0, fxC.shieldFlash - dt);
        const guarding = Boolean(dp.guard && dp.shield > 0 && !dp.carried && !dp.stun && s.phase === 'fight');
        fxC.shieldGrp.visible = guarding;
        if (guarding) {
          const frac = Math.max(0.18, dp.shield / 100);
          const lowShield = dp.shield < 28;
          const col = fxC.shieldFlash > 0 ? 0xffffff : (lowShield ? 0xff5a3c : TINT_HEX[whoId]);
          if (dp.solo) {
            const env = BOSS_SHIELD[whoId] || BOSS_SHIELD.saad;
            const pulse = lowShield && !still() ? Math.sin(t * 10) * 0.025 : 0;
            const k = 0.96 + frac * 0.08 + pulse + fxC.shieldFlash * 0.28;
            fxC.shieldGrp.position.set(px, py + env.cy, pz + 0.04);
            fxC.shieldGrp.scale.set(env.rx * k, env.ry * k, env.rz * k);
          } else {
            const sc = 0.72 + frac * 0.34 + fxC.shieldFlash * 0.55;
            fxC.shieldGrp.position.set(px, py + 0.86, pz + 0.06);
            fxC.shieldGrp.scale.setScalar(sc);
          }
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

        // Saad Dye Hard: floating emerald guitar-pick mark raised cleanly above per-fighter head/hat top!
        const showMark = Boolean(dp.mark > 0 && !dp.carried && s.phase === 'fight');
        fxC.markGrp.visible = showMark;
        if (showMark) {
          fxC.markGrp.position.set(px, py + headTop + (dp.solo ? 0.42 : 0.34) + Math.sin(t * 7) * 0.07, pz + 0.36);
          fxC.markPick.rotation.y = t * 4.2;
          fxC.markRing.rotation.z = -t * 3.0;
          const fade = Math.min(1, dp.mark / 20);
          fxC.markGrp.scale.setScalar((dp.solo ? 1.28 : 0.90) * (0.75 + 0.25 * fade));
        }

        // Orbiting 3D Cartoon Stars when Bruised or Guard-Broken (above head/hat top)
        const showStars = Boolean((dp.bruise > 0 || dp.guardBreak > 0) && !dp.carried && s.phase === 'fight');
        fxC.starGrp.visible = showStars;
        if (showStars) {
          fxC.starGrp.position.set(px, py + headTop + (dp.solo ? 0.26 : 0.16), pz);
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
          fxC.dazeGrp.position.set(px, py + headTop + (dp.solo ? 0.18 : 0.12), pz);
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

        // Under current: bolts all over them while it goes through, down into the floor, and now and then a small one until it is over
        if (fresh && dp.zap > 0 && !dp.carried && s.phase === 'fight') { const big = dp.solo ? 1.85 : 1; const spot = () => [px + rand(-0.36, 0.36) * big, py + rand(0.15, 1.8) * big]; const many = dp.buzz ? 6 : Math.random() < dt * 9 ? 2 : 0; for (let q = 0; q < many; q += 1) { const [x0, y0] = spot(); const [x1, y1] = spot(); bolt(x0, y0, mix2(x0, x1, dp.buzz ? 1 : 0.5), mix2(y0, y1, dp.buzz ? 1 : 0.35), pz + (dp.solo ? 1.3 : 0.45), big * (dp.buzz ? 1 : 0.7)); } if (dp.buzz && dp.ground) for (const side of [-1, 1]) bolt(px + side * 0.14 * big, py + 0.3, px + side * rand(0.45, 1.1) * big, py + 0.03, pz + (dp.solo ? 1.2 : 0.4), big * 0.9, 4); }

        // Continuous droplets & slide kick dust!
        if (dyedFx[i] > 0) dyedFx[i] = Math.max(0, dyedFx[i] - dt);
        if (!still() && !s.stop) {
          if ((dyedFx[i] > 0 || dp.sticky > 0) && Math.random() < dt * 16) {
            spawnSparks(px + rand(-0.32, 0.32), py + rand(0.35, 1.55), 1, 0x14c87e, 1.5, 0.38, 0.78);
          }
          if (dp.bleed > 0 && Math.random() < dt * 14) {
            spawnSparks(px + rand(-0.28, 0.28), py + rand(0.4, 1.45), 1, 0xe01c34, 1.6, 0.4, 0.8);
          }
          if (dp.goo > 0 && Math.random() < dt * 14) spawnSparks(px + rand(-0.3, 0.3), py + rand(0.2, 1.2), 1, 0xffd24a, 1.1, 0.42, 0.8);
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
      const quiet = s.stop > 0 && s.p.some((p) => p.solo === 479); const [first, last] = exits(s);
      lamps.count = 0;
      for (let c = 0; c < COLS; c += 1) {
        const sx = c * COL + COL / 2;
        if ((sx > a && sx < z) || sx < first || sx > last) continue;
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

      ensureSpecialFans(s.who);
      const hideBackRow = lobby || tier >= 1;
      const thinCrowd = lobby || tier >= 2;
      const animateFan = (fm, ph) => {
        const ownerId = s.who[s.fans[Math.min(COLS - 1, fm.col)]];
        for (const id in TINT_HEX) if (fm[id]) fm[id].visible = ownerId === id;
        const active = fm[ownerId] || fm.saad;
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
      };
      for (const fm of fanMeshes) {
        const inPit = (fm.sx <= a - 6 || fm.sx >= z + 6) && fm.sx > first && fm.sx < last;
        const culledLod = (hideBackRow && fm.row === 1) || (thinCrowd && (fm.col & 1) === 1);
        fm.grp.visible = inPit && !culledLod;
        if (fm.grp.visible) animateFan(fm, fm.col * 1.7 + fm.row * 2.1);
      }
      const showFrontBarricade = !lobby && tier < 2 && !touchPad && hasDeck;
      railBars.visible = railPosts.visible = showFrontBarricade;
      if (showFrontBarricade) {
        const wSpan = Math.max(0.5, (z - a) * PX + 0.3);
        const midX = toWorldX((a + z) * 0.5);
        railBars.position.x = midX;
        railBars.scale.x = wSpan;
        let pCount = 0;
        const x0p = midX - wSpan * 0.5 + 0.35;
        const x1p = midX + wSpan * 0.5 - 0.35;
        for (let pxp = x0p; pxp <= x1p + 0.05 && pCount < 16; pxp += 2.2) {
          railPostAt.position.set(pxp, -2.14, 2.28);
          railPostAt.updateMatrix();
          railPosts.setMatrixAt(pCount, railPostAt.matrix);
          pCount += 1;
        }
        railPosts.count = pCount;
        railPosts.instanceMatrix.needsUpdate = true;
      }
      for (const ff of frontFans) {
        const onDeck = ff.sx >= a + 12 && ff.sx <= z - 12;
        ff.grp.visible = showFrontBarricade && onDeck;
        if (ff.grp.visible) animateFan(ff, ff.col * 1.9 + 0.7);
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
          if (cryCD <= 0 && s.p[up].solo < 360) { cryCD = 1.9; word(up === 0 ? first + 120 : last - 120, PIT - 42, pickOne(PIT_TALK[upId].cries), css(GLOW[upId]), 14, 1.4); }
        }
      }
      // Every step of a boss is felt. The Vampire takes none.
      s.p.forEach((p, i) => { if (!p.solo || !p.ground || s.stop || s.who[i] === 'bursheh') return; strides[i] += Math.abs(p.vx) * dt * 60; if (strides[i] < 62) return; strides[i] = 0; shake = Math.max(shake, 0.16); dips.ampPulse = Math.max(dips.ampPulse, 0.7); spawnSparks(toWorldX(p.x), toWorldY(p.y) + 0.05, 7, 0x8a8072, 2.8, 0.4, 1.2); });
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

      // Sync Pooled Signature 3D Projectiles (zero per-frame mesh reconstruction or GC churn!)
      resetShots();
      for (let qi = 0; qi < s.shots.length; qi += 1) {
        const q = s.shots[qi];
        const sxw = toWorldX(q.x); const syw = toWorldY(q.y);
        if (q.fire || q.kind === 1) {
          const item = takeShot('kit');
          item.g.position.set(sxw, syw, 0.48);
          const v = Math.abs(Math.floor(Math.abs(q.vx * 10 + qi))) % kitHeadMats.length;
          item.kit.userData.head.material = kitHeadMats[v];
          item.kit.userData.body.material = kitBodyMats[v];
          const sc = q.back ? 1.30 : 1.15;
          item.kit.scale.set(q.vx < 0 ? -sc : sc, sc, sc);
          item.kit.rotation.z = Math.sin(t * 18 + qi) * 0.45 - q.vy * 0.08;
          if (!lobby && Math.random() < 0.45) spawnSparks(sxw, syw, 1, 0xffc854, 1.4, 0.25, 0.65);
        } else if (q.kind === 2) {
          const item = takeShot('art');
          item.g.position.set(sxw, syw, 0.48);
          item.fr.material = q.back ? dyeMatBack : artFrameMat;
          const artMat = artFaceMats[Math.abs(Math.floor(q.vx * 3) + qi) % artFaceMats.length];
          item.frontArt.material = item.backArt.material = artMat;
          item.ag.rotation.set(0, Math.sin(t * 9 + qi) * 0.65, Math.cos(t * 7 + qi) * 0.22);
          item.ag.scale.setScalar(q.back ? 1.25 : 1.05);
          if (!lobby && Math.random() < 0.65) spawnSparks(sxw, syw, 1, Math.random() < 0.7 ? 0xe62058 : 0xf2c85c, 1.9, 0.35, 0.85);
        } else if (q.kind === 3) {
          const item = takeShot('ball');
          item.g.position.set(sxw, syw, 0.48);
          item.b.rotation.set(t * 11, t * 7, 0);
          const s2 = q.back ? 1.25 : 1;
          item.b.scale.setScalar(s2);
          item.tail.scale.set(Math.sign(q.vx || 1) * (0.7 + (q.k || 1) * 0.35), 0.2 * s2, 1);
          item.tail.rotation.z = Math.atan2(-q.vy, Math.abs(q.vx)) * Math.sign(q.vx || 1);
        } else if (q.kind === 4) {
          const item = takeShot('pepper');
          item.g.position.set(sxw, syw, 0.48);
          item.c.rotation.set(0.4, 0, -t * 13 * Math.sign(q.vx || 1));
          item.c.scale.setScalar(q.back ? 1.25 : 1.1);
          item.tail.scale.set(Math.sign(q.vx || 1) * 0.95, 0.3, 1);
          item.tail.rotation.z = Math.atan2(-q.vy, Math.abs(q.vx)) * Math.sign(q.vx || 1);
          if (!lobby && Math.random() < 0.5) spawnSparks(sxw, syw, 1, Math.random() < 0.5 ? 0xff5a1c : 0xffc04a, 1.5, 0.3, 0.7);
        } else if (q.kind === 10) { // the brute's wave: heaving stage boards + fiery shockwave embers, wood splinters & rolling dust!
          if (fresh && !still()) {
            const way = Math.sign(q.vx);
            spawnSparks(sxw + way * 0.25, syw + 0.36, 4, Math.random() < 0.55 ? 0xffae3a : 0xff6218, 5.4, 0.48, 1.7);
            spawnSparks(sxw + way * 0.12, syw + 0.24, 2, 0x8e5c30, 4.2, 0.52, 1.5);
            if (Math.random() < 0.65) spawnSparks(sxw - way * 0.45, syw + 0.16, 2, 0x9c8e7e, 2.2, 0.72, 2.3);
          }
        } else if (q.kind > 7) { // the pizza whirls flat and leans towards us, the burger tumbles
          const kind = q.kind === 8 ? 'pizza' : 'burger'; const item = takeShot(kind); const way = Math.sign(q.vx || 1); item.g.position.set(sxw, syw, 0.5);
          if (kind === 'pizza') item.c.rotation.set(0.72, -t * 17 * way, 0); else item.c.rotation.set(0.35, 0.3, -t * 8.5 * way); item.c.scale.setScalar((kind === 'pizza' ? 0.78 : 0.6) * (q.back ? 1.2 : 1));
          item.tail.scale.set(way * Math.min(1, Math.abs(q.vx) / 6), 0.17, 1); item.tail.rotation.z = Math.atan2(-q.vy, Math.abs(q.vx)) * way; if (!lobby && Math.random() < 0.34) spawnSparks(sxw, syw - 0.1, 1, kind === 'pizza' ? 0xffd25a : 0xf0a040, 1.1, 0.4, 0.6);
        } else if (q.kind > 4) { // Bursheh's: the cable and the in-ears whirl flat through the air, the battery tumbles
          const kind = ['cable', 'ears', 'battery'][q.kind - 5]; const item = takeShot(kind); const way = Math.sign(q.vx || 1);
          item.g.position.set(sxw, syw, 0.48); item.c.rotation.set(kind === 'battery' ? 0.3 : 0.15, kind === 'battery' ? 0.4 : 0, -t * (kind === 'battery' ? 15 : 12) * way); item.c.scale.setScalar({ cable: 0.72, ears: 0.62, battery: 0.56 }[kind] * (q.back ? 1.2 : 1));
          if (fresh) for (let b = 0; b < 3; b += 1) { const a = rand(0, 6.28); const far = rand(0.3, 0.62); bolt(sxw + Math.cos(a) * 0.12, syw + Math.sin(a) * 0.12, sxw + Math.cos(a + rand(-0.5, 0.5)) * far, syw + Math.sin(a + rand(-0.5, 0.5)) * far, 0.72, 0.8, 4); }
          item.tail.scale.set(way * 0.95, 0.17, 1); item.tail.rotation.z = Math.atan2(-q.vy, Math.abs(q.vx)) * way;
          if (!lobby && Math.random() < 0.5) spawnSparks(sxw, syw, 1, Math.random() < 0.5 ? 0xfff3a0 : 0x9cc8ff, 2.2, 0.25, 0.7);
        } else {
          const item = takeShot('dye');
          item.g.position.set(sxw, syw, 0.48);
          item.body.material = q.back ? dyeMatBack : dyeMatGreen;
          item.aura.scale.setScalar(1.15 + Math.sin(t * 28) * 0.15);
          item.bGrp.rotation.set(0.35, 0, -t * 16 * Math.sign(q.vx || 1));
          if (!lobby && Math.random() < 0.65) spawnSparks(sxw, syw, 1, 0x16f5b0, 1.8, 0.32, 0.85);
        }
      }
      for (const f of s.fires) {
        if (f.left <= 1) continue;
        const item = takeShot('fire');
        const fade = Math.min(1, f.left / 18);
        item.g.position.set(toWorldX(f.x), toWorldY(f.y) + 0.30, 0.14);
        const v = Math.abs(Math.floor(Math.abs(f.x))) % kitHeadMats.length;
        item.kit.userData.head.material = kitHeadMats[v];
        item.kit.userData.body.material = kitBodyMats[v];
        item.kit.scale.setScalar(1.05 * fade);
        item.kit.position.y = Math.abs(Math.sin(t * 24 + f.x)) * 0.18;
        item.kit.rotation.set(0, t * 14 + f.x, 0);
        item.puff.scale.set(1.7 * fade, (0.9 + Math.sin(t * 22 + f.x) * 0.25) * fade, 1.2 * fade);
      }
      showSpills(s); hideUnusedShots(); arcGeo.setDrawRange(0, arcs * EACH); arcMesh.visible = arcs > 0; if (arcs) { arcAt.needsUpdate = true; arcCol.needsUpdate = true; }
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
      s.p.forEach((p, i) => { const h = behind[i]; const want = p.solo ? 0.5 + Math.sin(t * 2.33) * 0.06 : 0; h.material.opacity += (want - h.material.opacity) * Math.min(1, dt * 9); h.visible = h.material.opacity > 0.01; h.material.color.setHex(BEHIND[s.who[i]] ?? 0xffffff); h.position.set(toWorldX(p.x), toWorldY(p.y) + 1.9, { jassmin: -3.5, adi: -3.5, bursheh: -2.5 }[s.who[i]] ?? -1.1); }); // the two animals are long: it must stay behind the tail too, and behind the cape
      paws.forEach((m, i) => {
        const h = s.hands.filter((q) => q.k >= 22)[i]; m.visible = !!h; if (!h) return;
        const k = Math.min(1, (h.k - 22) / 4) * (h.k > 74 ? (84 - h.k) / 10 : 1); m.position.set(toWorldX(h.x), toWorldY(h.y) - 1.5 * (1 - k), 0.52); m.rotation.y = h.x > s.p[h.of].x ? -0.5 : 0.5;
      });

      // Sync 3D Parachute Gear drops!
      drawGear(s.gear, GEAR, t, toWorldX, toWorldY);

      // Update instanced sparks (1 draw call for up to 180 sparks, 0 material allocations!)
      let liveSparks = 0;
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const sp = sparks[i];
        sp.life -= dt;
        if (sp.life <= 0) {
          sparks[i] = sparks[sparks.length - 1];
          sparks.pop();
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.z += sp.vz * dt;
        sp.vy -= 9.5 * dt;
        sp.rx += dt * 7; sp.ry += dt * 9;
        _sparkAt.position.set(sp.x, sp.y, sp.z);
        _sparkAt.rotation.set(sp.rx, sp.ry, 0);
        _sparkAt.scale.setScalar(Math.max(0.01, (sp.life / sp.max) * 1.1 * sp.big));
        _sparkAt.updateMatrix();
        sparkInst.setMatrixAt(liveSparks, _sparkAt.matrix);
        sparkInst.setColorAt(liveSparks, _sparkCol.setHex(sp.hex));
        liveSparks += 1;
      }
      sparkInst.count = liveSparks;
      sparkInst.visible = liveSparks > 0;
      if (liveSparks > 0) {
        sparkInst.instanceMatrix.needsUpdate = true;
        if (sparkInst.instanceColor) sparkInst.instanceColor.needsUpdate = true;
      }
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
        r.m.scale.setScalar(0.25 + f * (r.scaleMax ?? (r.flat ? 2.6 : 1.7)));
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

      // Player indicator floating above own character (above Dye Hard / status halos so icons never collide)
      const seen = me >= 0 && fighters.ready([s.who[me]]); // no arrow over an empty place
      if (seen && s.phase !== 'point' && !s.p[me].solo) {
        const mp = s.p[me];
        const meTop = (HEAD_TOP[s.who[me]] || 2.08) - (mp.low ? 0.24 : 0);
        const meLift = mp.mark > 0 ? 0.72 : ((mp.bruise > 0 || mp.guardBreak > 0 || mp.daze > 0) ? 0.42 : 0.34);
        meArrow.visible = true;
        meArrow.material.color.setHex(TINT_HEX[s.who[me]]);
        meArrow.position.set(toWorldX(mp.x), toWorldY(mp.y) + meTop + meLift + Math.sin(t * 5) * 0.08, 0.50);
        meArrow.rotation.y = t * 2.5;
      } else {
        meArrow.visible = false;
      }

      // ---------- HEROIC SMASH-STYLE DYNAMIC 3D PERSPECTIVE CAMERA ----------
      const [p0, p1] = s.p;
      const [outL, outR] = exits(s); const clampedX = (m) => toWorldX(Math.max(outL - 260, Math.min(outR + 260, m.x))); // also behind the exits: from there one can still come back
      const x0 = clampedX(p0); const x1 = clampedX(p1);
      // A boss is more than twice as tall, and all of it should be seen.
      const tall = (p) => (p.solo ? TALL[s.who[s.p.indexOf(p)]] ?? 1.15 : 0); const y0 = toWorldY(Math.min(PIT, p0.y)) + 1.05 + tall(p0); const y1 = toWorldY(Math.min(PIT, p1.y)) + 1.05 + tall(p1); // nobody is followed into the ground
      let tx = (x0 + x1) * 0.5;
      let ty = (y0 + y1) * 0.5 + 0.52;
      const spanX = Math.abs(x0 - x1) + 5.8 + tall(p0) + tall(p1);
      const spanY = Math.abs(y0 - y1) + 3.8 + Math.max(tall(p0), tall(p1)) * 2.2;
      const vFovRad = THREE.MathUtils.degToRad(camera.fov);
      // Only the part above the score boxes counts, so nobody stands behind them.
      const free = Math.max(0.5, 1 - (camState.covered * dots) / sharp.height);
      const distY = (spanY * 0.5) / Math.tan(vFovRad * 0.5) / free;
      const distX = (spanX * 0.5) / (Math.tan(vFovRad * 0.5) * camera.aspect);
      const maxZ = camera.aspect < 1 ? Math.min(58, 31 / Math.max(0.42, camera.aspect * 0.95)) : 31;
      const minZ = (!touchPad && camera.aspect >= 1) ? 13.4 : 10.2;
      let tz = Math.max(minZ, Math.min(maxZ, Math.max(distX, distY)), Math.min(maxZ / free, distY));

      if (s.phase === 'ready') {
        // First the land all around, then down to the stage that stands in it.
        const k = still() ? 1 : Math.min(1, s.wait / 66); const far = (1 - k) ** 2; tx = far * 7 * (curVenueSeed % 16 < 8 ? 1 : -1); ty = 1.65 + far * 1.4; tz = Math.min(maxZ * 1.2, (16.5 + far * 19) * (camera.aspect < 1 ? 1.55 : 1));
      } else if (me < 0 && s.phase === 'fight' && s.round < 90) {
        // On title-screen attract mode, frame wide enough to show both cheering special-fan pits!
        tx = 0; ty = 1.45; tz = Math.max(tz, camera.aspect < 1 ? 30 : 22.8);
      } else if (s.won >= 0 && (s.phase === 'over' || (s.phase === 'point' && s.wait > 45))) { // the winner has the picture alone, also when the match is over
        tx = toWorldX(s.p[s.won].x);
        ty = toWorldY(s.p[s.won].y) + 1.12;
        tz = camera.aspect < 1 ? 12.5 : 8.6;
      }

      if (beside && (s.phase === 'ready' || s.phase === 'fight')) {
        // Slide only as far as it takes to bring the right one out from behind the buttons, and step back only if that is not enough.
        const slope = Math.tan(vFovRad * 0.5) * camera.aspect; const right = 1 - (2 * beside * dots) / sharp.width; const [l, r, pl, pr] = x0 < x1 ? [x0, x1, p0, p1] : [x1, x0, p1, p0]; const lo = l - 0.75 - tall(pl) * 0.7; const hi = r + 0.6 + tall(pr) * 0.7;
        tz = Math.max(tz, Math.min(maxZ * 1.2, (hi - lo) / (slope * (1 + right)))); tx = Math.max(tx, Math.min(hi - tz * slope * right, lo + tz * slope)); // but the left one stays in the picture
      }

      // From far away the ground in front of the stage would fill half the picture. The land behind it is worth more.
      // But the lower one of the two always stays above the score boxes, also while hanging at the end of the stage.
      if (s.phase === 'fight' || s.phase === 'ready') { const half = tz * Math.tan(vFovRad * 0.5) * free; const feet = toWorldY(Math.min(PIT, Math.max(p0.y, p1.y))); ty += Math.max(0, Math.min((half - 4.6) * 0.55, half + feet - 0.5 - ty)); }
      if (arrived) Object.assign(camState, { x: tx, y: ty, z: tz });
      arrived = false; const kCam = 1 - Math.exp(-dt * (tz > camState.z ? 6.5 : 3.8));
      camState.x += (tx - camState.x) * kCam;
      camState.y += (ty - camState.y) * kCam;
      camState.z += (tz - camState.z) * kCam;
      const rescue = touchPad && s.p.some((p) => p.carried);
      const safeBottom = rescue ? Math.max(covered, (sharp.height / dots) * 0.39) : covered;
      camState.covered += (safeBottom - camState.covered) * kCam;
      camState.left += (leftInset - camState.left) * kCam;

      const jx = still() ? 0 : rand(-shake, shake) * 0.5;
      const jy = still() ? 0 : rand(-shake, shake) * 0.5;
      // Subtle heroic Smash angle framing both fighters, timber stage & pit crowd cleanly!
      camera.position.set(camState.x + jx, camState.y + 0.88 + jy, camState.z);
      camera.lookAt(camState.x, camState.y - 0.12, 0);
      const [fullW, fullH] = [sharp.width / dots, sharp.height / dots];
      camera.setViewOffset(fullW, fullH, -camState.left * 0.5, camState.covered * 0.5, fullW, fullH);

      // Whenever the stage changes, the graphics chip gets all of it at once and works on it side by side. One thing after the other, in the
      // middle of drawing, kept an iPhone waiting for many seconds on a first visit, and again when a boss came. The menu only needs what it shows.
      const scenery = `${lobby} ${tier} ${s.venue} ${s.who} ${fighters.ready(s.who)}`;
      const alreadyWarm = warmedShared && (warmedAllWorlds || warmedWorlds.has(world(s))) && s.who.every((id) => warmedFighters.has(id) && warmedBosses.has(id));
      if (scenery !== prepared) { prepared = scenery; if (!alreadyWarm) { renderer.compile(lobby ? { traverse: (each) => scene.traverseVisible(each), traverseVisible() {} } : scene, camera, scene); if (!lobby) warmedWorlds.add(world(s)); } }
      if (pendingWarmDraw) {
        const runStep = pendingWarmDraw;
        pendingWarmDraw = null;
        try { runStep(); } catch { /* ignore */ }
      }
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
      const cues = s.hands.some((h) => h.k <= PAW_WARN) || s.notes.length > 0 || s.p.some((p) => p.cast || p.coil || p.bats);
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
      sparkInst.count = 0; sparkInst.visible = false;
      resetShots(); hideUnusedShots(); arcs = 0; arcMesh.visible = false;
      for (const sb of spotBeams) sb.m.visible = false;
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
