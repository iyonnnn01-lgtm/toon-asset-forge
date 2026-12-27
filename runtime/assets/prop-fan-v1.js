export const ASSET_META = {
  id: 'prop-fan-v1', kind: 'prop', label: 'Standing electric fan, actor anim off stops it',
  anchors: { bottom_center: [0, 0, 0] }, animatedParts: ['rotor']
};

export function createAsset(kit, o = {}) {
  const { THREE, mat, tex, add, box, cyl, sph, cap, G } = kit;
  const g = G();
  const body = mat('#5b8fc4'), steel = mat('#c6ccd4'), dark = mat('#2f3b52');
  add(g, cyl(0.24, 0.27, 0.06, 28), body, 0, 0.03, 0);
  add(g, cyl(0.028, 0.028, 0.95, 12), steel, 0, 0.53, 0);
  add(g, cyl(0.09, 0.09, 0.16, 20), body, 0, 1.08, -0.05, Math.PI / 2, 0, 0);
  for (const r of [0.3, 0.2]) add(g, new THREE.TorusGeometry(r, 0.009, 8, 40), dark, 0, 1.08, 0.09);
  for (let i = 0; i < 8; i++) add(g, box(0.008, 0.6, 0.008), dark, 0, 1.08, 0.095, 0, 0, (i * Math.PI) / 8);
  const rotor = G(); rotor.position.set(0, 1.08, 0.055); g.add(rotor);
  for (let i = 0; i < 3; i++) { const a = G(); a.rotation.z = (i * Math.PI * 2) / 3; rotor.add(a); add(a, sph(1), mat('#bfe3f2'), 0, 0.13, 0).scale.set(0.075, 0.13, 0.012); }
  add(g, sph(0.045), body, 0, 1.08, 0.11);
  g.userData.pose = (anim, t) => { rotor.rotation.z = anim === 'off' ? 0.4 : t * 31; };
  return g;
}
