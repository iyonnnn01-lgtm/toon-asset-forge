export const ASSET_META = {
  id: 'prop-barrel-grill-v1',
  kind: 'prop',
  label: 'DIY 55-Gallon Barrel BBQ Grill (Video 7)',
  anchors: { bottom_center: [0, 0, 0], grill_grate: [0, 0.88, 0], side_shelf: [0, 0.74, 0.48] },
  animatedParts: ['smoke_plume']
};

export function createAsset(kit, o = {}) {
  const { THREE, mat, tex, add, box, cyl, sph, G, normalize } = kit;
  const g = G();

  const drumM = mat('#3a414c', tex.paint());
  const legM = mat('#7a8391');
  const grateM = mat('#9ca3af');
  const hotM = mat('#f27d29');
  const ashM = mat('#6b7280');
  const meatM = mat('#6d3b27');
  const smokeM = mat('#e2dfd7');
  const woodM = mat('#d4a373', tex.woodPlanks('#d4a373', 2, true));

  add(g, new THREE.CylinderGeometry(0.36, 0.36, 1.05, 18, 1, false, Math.PI, Math.PI), drumM, 0, 0.84, 0, 0, 0, Math.PI / 2);

  const lid = G();
  lid.position.set(0, 0.84, -0.35);
  lid.rotation.x = o.lidOpen === false ? 0 : -1.45;
  add(lid, new THREE.CylinderGeometry(0.36, 0.36, 1.05, 18, 1, false, 0, Math.PI), drumM, 0, 0, 0.35, 0, 0, Math.PI / 2);
  add(lid, box(0.34, 0.045, 0.055), woodM, 0, 0.08, 0.75);
  g.add(lid);

  for (const [lx, lz, rz] of [[-0.44, -0.22, 0.12], [0.44, -0.22, -0.12], [-0.44, 0.22, 0.12], [0.44, 0.22, -0.12]]) {
    add(g, cyl(0.025, 0.025, 0.86, 8), legM, lx, 0.42, lz, 0, 0, rz);
  }
  add(g, cyl(0.11, 0.08, 0.19, 12), legM, 0, 0.36, 0);
  add(g, box(1.06, 0.045, 0.28), woodM, 0, 0.74, 0.46);

  const coalGeo = new THREE.DodecahedronGeometry(0.048, 0);
  for (let i = 0; i < 24; i++) {
    add(g, coalGeo, i % 2 === 0 ? hotM : ashM, -0.38 + (i % 8) * 0.11, 0.66 + (i % 3) * 0.015, -0.14 + Math.floor(i / 8) * 0.13);
  }
  for (let z = -0.26; z <= 0.26; z += 0.065) add(g, cyl(0.008, 0.008, 0.98, 6), grateM, 0, 0.84, z, 0, 0, Math.PI / 2);
  for (const sz of [-0.12, 0, 0.12]) {
    for (let k = -3; k <= 3; k++) add(g, box(0.08, 0.048, 0.055), meatM, k * 0.11, 0.875, sz);
  }

  const smoke = G();
  smoke.name = 'smoke_plume';
  for (const [x, y, z, r] of [[0, 1.05, 0, 0.12], [0.08, 1.22, 0.04, 0.15], [-0.07, 1.38, -0.02, 0.17], [0.05, 1.56, 0.03, 0.14]]) {
    add(smoke, sph(r), smokeM, x, y, z);
  }
  g.add(smoke);

  g.userData.tick = (t) => {
    smoke.position.y = Math.sin(t * 2.4) * 0.05;
    smoke.rotation.y = Math.sin(t * 1.4) * 0.14;
  };
  return normalize(g, { targetWidth: o.width || 1.3 });
}
