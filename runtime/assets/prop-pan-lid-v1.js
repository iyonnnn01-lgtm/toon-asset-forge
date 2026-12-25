export const ASSET_META = {
  id: 'prop-pan-lid-v1', kind: 'prop', label: 'Metal pan lid',
  anchors: { bottom_center: [0, 0, 0] }, animatedParts: []
};

export function createAsset(kit) {
  const { THREE, mat, add, cyl, sph, G } = kit;
  const g = G();
  const steel = mat('#cfd5dd');
  add(g, cyl(0.285, 0.285, 0.025, 36), steel, 0, 0.0125, 0);
  add(g, new THREE.SphereGeometry(0.265, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), steel, 0, 0.022, 0).scale.y = 0.33;
  add(g, cyl(0.022, 0.028, 0.05, 12), mat('#2b2f36'), 0, 0.125, 0);
  add(g, sph(0.042), mat('#2b2f36'), 0, 0.165, 0);
  return g;
}
