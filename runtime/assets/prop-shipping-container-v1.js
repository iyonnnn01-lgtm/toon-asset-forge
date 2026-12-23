export const ASSET_META = {
  id: 'prop-shipping-container-v1',
  kind: 'prop',
  label: 'Orange Corrugated Shipping Container',
  anchors: { bottom_center: [0, 0, 0], roof_center: [0, 2.5, 0], door_end: [2.8, 0, 0] }
};

export function createAsset(kit, o = {}) {
  const { mat, tex, add, box, cyl, G, normalize } = kit;
  const g = G();
  const W = 5.6, H = 2.48, D = 2.38;
  const bodyColor = o.color || '#d96b27';
  const frameColor = o.frameColor || '#be561b';
  const wallM = mat('#ffffff', tex.container(bodyColor, frameColor, 16, o.stencil || 'CB-204'));
  const frameM = mat(frameColor);
  const steelM = mat('#9ca3af');
  const trimM = mat('#f4efe6');
  const glassM = mat('#8ecae6');
  const livedIn = o.livedIn !== false;

  add(g, box(W - 0.16, H - 0.16, D - 0.16), wallM, 0, H / 2, 0);

  for (const y of [0.1, H - 0.1]) {
    for (const z of [-D / 2 + 0.1, D / 2 - 0.1]) add(g, box(W, 0.2, 0.2), frameM, 0, y, z);
    for (const x of [-W / 2 + 0.1, W / 2 - 0.1]) add(g, box(0.2, 0.2, D), frameM, x, y, 0);
  }
  for (const x of [-W / 2 + 0.1, W / 2 - 0.1]) {
    for (const z of [-D / 2 + 0.1, D / 2 - 0.1]) add(g, box(0.22, H, 0.22), frameM, x, H / 2, z);
  }

  for (let i = -9; i <= 9; i++) {
    const rx = i * 0.265;
    if (!(livedIn && rx > -0.95 && rx < 0.95)) add(g, box(0.11, H - 0.44, 0.08), frameM, rx, H / 2, D / 2 - 0.05);
    add(g, box(0.11, H - 0.44, 0.08), frameM, rx, H / 2, -D / 2 + 0.05);
  }

  for (const rz of [-0.62, -0.22, 0.22, 0.62]) {
    add(g, cyl(0.03, 0.03, H - 0.36, 8), steelM, W / 2 - 0.02, H / 2, rz);
  }

  if (livedIn) {
    add(g, box(1.78, 1.14, 0.16), trimM, 0, H * 0.54, D / 2 - 0.04);
    add(g, box(1.56, 0.92, 0.2), glassM, 0, H * 0.54, D / 2 - 0.03);
    add(g, box(0.08, 0.94, 0.22), trimM, 0, H * 0.54, D / 2 - 0.03);
    add(g, box(0.92, 0.46, 0.78), trimM, -1.5, H + 0.23, 0);
    add(g, cyl(0.18, 0.18, 0.08, 12), steelM, -1.5, H + 0.23, 0.4, Math.PI / 2, 0, 0);
  }

  return normalize(g, { targetWidth: o.width || 5.6 });
}
