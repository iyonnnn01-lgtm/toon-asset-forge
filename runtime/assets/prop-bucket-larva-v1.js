export const ASSET_META = {
  id: 'prop-bucket-larva-v1', kind: 'prop', label: 'Water bucket with wriggling mosquito larvae, actor anim empty drains it',
  anchors: { bottom_center: [0, 0, 0] }, animatedParts: ['water','bugs']
};

export function createAsset(kit, o = {}) {
  const { THREE, mat, tex, add, box, cyl, sph, cap, G } = kit;
  const g = G();
  const tin = mat('#4a8fd0'), inner = mat('#2f6ca8'), rim = mat('#dbe2ea');
  const side = new THREE.CylinderGeometry(0.28, 0.22, 0.55, 36, 1, true);
  add(g, side, tin, 0, 0.275, 0);
  const back = new THREE.MeshBasicMaterial({ color: '#27598c', side: THREE.BackSide });
  add(g, side, back, 0, 0.275, 0).userData.noInk = true;
  add(g, cyl(0.22, 0.22, 0.02, 36), inner, 0, 0.01, 0);
  add(g, new THREE.TorusGeometry(0.28, 0.016, 10, 40), rim, 0, 0.55, 0, Math.PI / 2, 0, 0);
  const water = G(); g.add(water);
  add(water, cyl(0.262, 0.262, 0.015, 36), mat('#9fd8ee'), 0, 0.47, 0);
  const dark = mat('#43382c');
  const bugs = Array.from({ length: 17 }, (_, i) => {
    const b = G(), a = i * 2.39996, r = 0.21 * Math.sqrt((i + 0.5) / 17); water.add(b); b.position.set(Math.cos(a) * r, 0.49, Math.sin(a) * r);
    add(b, cap(0.009, 0.05), dark, 0, 0, 0, Math.PI / 2, 0, 0); add(b, sph(0.014), dark, 0, 0, 0.038);
    return b;
  });
  g.userData.pose = (anim, t) => { water.visible = anim !== 'empty'; bugs.forEach((b, i) => { b.rotation.y = i * 1.3 + Math.sin(t * 7 + i * 2) * 0.9; }); };
  return g;
}
