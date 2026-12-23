export const ASSET_META = {
  id: 'prop-wood-drone-v1',
  kind: 'prop',
  label: 'Wood Quadcopter Drone (CW/CCW)',
  anchors: { bottom_center: [0, 0, 0], top_mount: [0, 0.2, 0] },
  animatedParts: ['prop_fl', 'prop_fr', 'prop_bl', 'prop_br']
};

export function createAsset(kit, o = {}) {
  const { THREE, mat, tex, add, box, cyl, G, normalize } = kit;
  const g = G();
  const woodM = mat('#d9a773', tex.woodPlanks('#d9a773', 2, true));
  const copperM = mat('#ffffff', tex.copper(14));
  const metalM = mat('#6b7280');
  const battM = mat('#374151');
  const fcM = mat('#f4c95d');
  const cwM = mat(o.cwColor || '#e05336');
  const ccwM = mat(o.ccwColor || '#3ca4dc');

  add(g, box(0.92, 0.045, 0.11), woodM, 0, 0.08, 0, 0, Math.PI / 4, 0);
  add(g, box(0.92, 0.045, 0.11), woodM, 0, 0.082, 0, 0, -Math.PI / 4, 0);
  add(g, box(0.28, 0.055, 0.28), woodM, 0, 0.11, 0);
  add(g, box(0.16, 0.045, 0.16), fcM, 0, 0.16, 0);
  add(g, box(0.22, 0.06, 0.14), battM, 0, 0.03, 0);
  for (const sx of [-0.14, 0.14]) add(g, box(0.03, 0.09, 0.34), metalM, sx, 0.045, 0);

  const propsArr = [];
  const d = 0.31;
  for (const [name, x, z, dir, m] of [
    ['prop_fl', -d, -d, 1, cwM],
    ['prop_fr', d, -d, -1, ccwM],
    ['prop_bl', -d, d, -1, ccwM],
    ['prop_br', d, d, 1, cwM]
  ]) {
    add(g, cyl(0.055, 0.055, 0.09, 14), copperM, x, 0.145, z);
    add(g, cyl(0.058, 0.058, 0.02, 14), metalM, x, 0.195, z);
    const pg = G();
    pg.name = name;
    pg.position.set(x, 0.22, z);
    add(pg, cyl(0.022, 0.026, 0.035, 10), metalM, 0, 0, 0);
    add(pg, box(0.32, 0.012, 0.044), m, 0, 0.004, 0, dir * 0.18, 0, 0);
    g.add(pg);
    propsArr.push([pg, dir]);
  }

  g.userData.tick = (t) => {
    for (const [pg, dir] of propsArr) pg.rotation.y = t * 14 * dir;
  };
  return normalize(g, { targetWidth: o.width || 1.15 });
}
