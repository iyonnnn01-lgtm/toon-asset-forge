export const ASSET_META = {
  id: 'prop-pickup-truck-v1',
  kind: 'prop',
  label: 'Pastel Blue Pickup Truck (Video 2)',
  anchors: { bottom_center: [0, 0, 0], truck_bed: [0, 0.92, -1.2], under_bumper: [0, 0, -2.1] }
};

export function createAsset(kit, o = {}) {
  const { mat, tex, add, box, cyl, G, normalize } = kit;
  const g = G();

  const paintM = mat(o.color || '#93b7dc', tex.paint());
  const glassM = mat('#c4e0f4');
  const bumpM = mat('#e5e7eb');
  const tireM = mat('#383d46');
  const rimM = mat('#cbd5e1');
  const tailM = mat('#e04f3e');
  const headM = mat('#fef08a');
  const grillM = mat('#525b68');

  add(g, box(1.78, 0.72, 1.35), paintM, 0, 0.76, 1.32);
  add(g, box(1.8, 0.72, 1.32), paintM, 0, 0.76, 0);
  add(g, box(1.66, 0.62, 1.18), glassM, 0, 1.42, -0.04);
  add(g, box(1.7, 0.08, 1.24), paintM, 0, 1.74, -0.04);

  add(g, box(1.76, 0.24, 1.65), paintM, 0, 0.52, -1.46);
  for (const sx of [-0.82, 0.82]) add(g, box(0.14, 0.52, 1.65), paintM, sx, 0.88, -1.46);
  add(g, box(1.76, 0.52, 0.14), paintM, 0, 0.88, -2.22);

  add(g, box(1.88, 0.2, 0.22), bumpM, 0, 0.44, 2.02);
  add(g, box(1.88, 0.2, 0.2), bumpM, 0, 0.44, -2.32);
  add(g, box(1.12, 0.34, 0.06), grillM, 0, 0.78, 2.0);

  for (const sx of [-0.72, 0.72]) {
    add(g, box(0.24, 0.18, 0.07), headM, sx, 0.82, 2.0);
    add(g, box(0.16, 0.34, 0.08), tailM, sx * 1.08, 0.84, -2.29);
    add(g, box(0.12, 0.18, 0.09), bumpM, sx * 1.32, 1.24, 0.42);
  }

  for (const [wx, wz] of [[-0.9, 1.32], [0.9, 1.32], [-0.9, -1.42], [0.9, -1.42]]) {
    add(g, cyl(0.36, 0.36, 0.26, 18), tireM, wx, 0.36, wz, 0, 0, Math.PI / 2);
    add(g, cyl(0.19, 0.19, 0.28, 12), rimM, wx, 0.36, wz, 0, 0, Math.PI / 2);
  }

  return normalize(g, { targetWidth: o.width || 2.15 });
}
