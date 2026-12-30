export const ASSET_META = {
  id: 'prop-steak-v1', kind: 'prop', label: 'Raw steak', anchors: { bottom_center: [0, 0, 0] }, animatedParts: []
};

export function createAsset(kit, o = {}) {
  const { THREE, mat, tex, add, box, cyl, sph, G } = kit;
  const root = G(), g = G(); g.scale.setScalar(1.7); root.add(g); // cartoon-sized so it reads on a phone
  add(g, sph(1), mat('#c4483a'), 0, 0.035, 0).scale.set(0.14, 0.035, 0.1);
  add(g, sph(1), mat('#f4d7c4'), 0.06, 0.055, -0.025).scale.set(0.055, 0.022, 0.035);
  for (const x of [-0.06, -0.01, 0.04]) add(g, box(0.014, 0.008, 0.14), mat('#5a241c'), x, 0.07, 0.005, 0, 0.5, 0);
  add(g, cyl(0.014, 0.014, 0.13, 8), mat('#f4ead8'), -0.135, 0.04, 0, Math.PI / 2, 0, 0);
  for (const z of [-0.07, 0.07]) add(g, sph(0.022), mat('#f4ead8'), -0.135, 0.04, z);
  return root;
}
