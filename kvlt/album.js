// Small canvases, and an album of them: what looks the same as before is not painted twice.

export function sheet(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return [c, c.getContext('2d')]; }
// Hands out the picture with that name, and paints it if there is none yet. With `most` pictures in it the oldest quarter goes.
export function album(most) {
  const all = new Map();
  return (name, w, h, paint) => {
    let c = all.get(name); if (c) return c;
    if (all.size >= most) for (const old of [...all.keys()].slice(0, Math.ceil(most / 4))) all.delete(old);
    let g; [c, g] = sheet(w, h); paint(g); all.set(name, c); return c;
  };
}
