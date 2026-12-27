export const ASSET_META = {
  id: 'prop-mosquito-v1', kind: 'prop', label: 'Cartoon mosquito with flapping wings',
  anchors: { bottom_center: [0, 0, 0] }, animatedParts: ['wings']
};

export function createAsset(kit, o = {}) {
  const { THREE, mat, tex, add, box, cyl, sph, cap, G } = kit;
  const g = G();
  const dark = mat('#3a3330'), stripe = mat('#e9e4da'), red = mat('#e8392f');
  add(g, sph(0.05), dark, 0, 0.11, 0.02);
  add(g, sph(0.038), dark, 0, 0.125, 0.085);
  add(g, sph(1), dark, 0, 0.095, -0.075).scale.set(0.042, 0.04, 0.095);
  for (const z of [-0.05, -0.1]) add(g, cyl(0.041, 0.041, 0.012, 16), stripe, 0, 0.095, z, Math.PI / 2, 0, 0);
  for (const x of [-0.022, 0.022]) add(g, sph(0.015), red, x, 0.14, 0.11);
  add(g, cyl(0.005, 0.002, 0.11, 6), dark, 0, 0.095, 0.16, 1.9, 0, 0);
  for (const s of [-1, 1]) for (const z of [-0.02, 0.025, 0.065]) add(g, cyl(0.005, 0.005, 0.13, 5), dark, s * 0.065, 0.055, z, 0, 0, s * 0.85);
  const film = new THREE.MeshBasicMaterial({ color: '#dff3ff', transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false });
  const wings = [-1, 1].map((s) => {
    const w = G(); w.position.set(s * 0.025, 0.15, 0.01); g.add(w);
    const m = add(w, new THREE.CircleGeometry(1, 20), film, s * 0.085, 0, -0.02); m.scale.set(0.095, 0.038, 1); m.rotation.x = -Math.PI / 2;
    return w;
  });
  g.userData.tick = (t) => wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.25 + 0.55 * Math.sin(t * 47)); });
  return g;
}
