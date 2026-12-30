export const ASSET_META = {
  id: 'prop-meat-plate-v1', kind: 'prop', label: 'Plate stacked with meat', anchors: { bottom_center: [0, 0, 0] }, animatedParts: []
};

export function createAsset(kit, o = {}) {
  const { THREE, mat, tex, add, box, cyl, sph, G } = kit;
  const g = G();
  add(g, cyl(0.24, 0.19, 0.035, 30), mat('#ffffff'), 0, 0.018, 0);
  [[-0.08, -0.04], [0.08, 0.02], [-0.01, 0.08]].forEach(([x, z], i) => { add(g, sph(1), mat(i === 1 ? '#b23b30' : '#c4483a'), x, 0.06, z).scale.set(0.09, 0.032, 0.065); });
  add(g, sph(1), mat('#f4d7c4'), 0.11, 0.085, 0.01).scale.set(0.035, 0.018, 0.025);
  return g;
}
