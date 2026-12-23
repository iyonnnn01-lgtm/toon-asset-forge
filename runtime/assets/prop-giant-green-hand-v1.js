export const ASSET_META = {
  id: 'prop-giant-green-hand-v1',
  kind: 'prop',
  label: 'Giant Green Narrator Hand (Videos 1, 3, 5, 8)',
  anchors: { bottom_center: [0, 0, 0], pinch_point: [0, 0.12, 0.06] }
};

export function createAsset(kit, o = {}) {
  const { mat, tex, add, box, cyl, cap, G, normalize } = kit;
  const g = G();
  const handM = mat(o.color || '#61b83b', tex.paint());
  const nailM = mat('#91d66b');

  add(g, cyl(0.16, 0.19, 1.4, 14), handM, 0, 1.4, 0);
  add(g, box(0.46, 0.44, 0.16), handM, 0, 0.56, 0);

  for (let i = 0; i < 4; i++) {
    const fx = -0.165 + i * 0.11;
    const len = i === 1 || i === 2 ? 0.34 : 0.28;
    add(g, cap(0.042, len), handM, fx, 0.34 - len / 2, 0.04, -0.25, 0, 0);
    add(g, box(0.05, 0.06, 0.02), nailM, fx, 0.34 - len + 0.02, 0.09);
  }
  add(g, cap(0.046, 0.24), handM, -0.28, 0.44, 0.06, 0, 0, -0.65);

  return normalize(g, { targetHeight: o.height || 2.1 });
}
