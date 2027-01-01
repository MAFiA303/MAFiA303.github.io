import * as THREE from './lib/three.module.js';

// The black line round everybody and everything. How thick it is comes in as a number, so that all lines are one and the same surface:
// every further kind of surface is something a phone has to get ready on the first visit.
// bristle: how far the fur stands up right now, for the beasts only.
export function outline(thick, { color = 0x090b0f, bristle = null } = {}) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }); const wide = { value: Number(thick) };
  m.onBeforeCompile = (s) => {
    s.uniforms.uWide = wide; let declare = 'uniform float uWide;'; let grow = 'uWide';
    if (bristle) { s.uniforms.uBristle = bristle; declare += ' attribute vec4 color; uniform float uBristle;'; grow += ' * (0.3 + 0.7 * color.a)'; s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * (1.0 - color.a) * uBristle;'); }
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${declare}`).replace('#include <project_vertex>', `#ifdef USE_SKINNING\ntransformed += normalize(objectNormal) * ${grow};\n#else\ntransformed += normalize(normal) * ${grow};\n#endif\n#include <project_vertex>`);
  };
  m.customProgramCacheKey = () => (bristle ? 'ink on fur' : 'ink'); return m;
}
