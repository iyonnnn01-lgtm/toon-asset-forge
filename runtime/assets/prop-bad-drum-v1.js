export const ASSET_META = {
  id: 'prop-bad-drum-v1', kind: 'prop', label: 'Unsafe drum: galvanized (silver) or chemical (hazard mark)', anchors: { bottom_center: [0, 0, 0] }, animatedParts: []
};

export function createAsset(kit, o = {}) {
  const { THREE, mat, tex, add, box, cyl, sph, G } = kit;
  const g = G();
  const chem = o.kind === 'chemical';
  const body = mat(chem ? '#3f7fc4' : '#c9d2dc', tex.paint()), band = mat(chem ? '#2d5f96' : '#eef3f8');
  add(g, cyl(0.34, 0.34, 0.92, 36), body, 0, 0.46, 0);
  for (const y of [0.03, 0.32, 0.62, 0.9]) add(g, new THREE.TorusGeometry(0.345, 0.018, 8, 36), band, 0, y, 0, Math.PI / 2, 0, 0);
  if (chem) {
    const sign = add(g, box(0.3, 0.3, 0.02), mat('#ffd23f'), 0, 0.47, 0.345); sign.rotation.z = Math.PI / 4;
    add(g, sph(0.055), mat('#1b1b1b'), 0, 0.5, 0.36).scale.z = 0.25;
    add(g, box(0.07, 0.05, 0.015), mat('#1b1b1b'), 0, 0.43, 0.36);
    for (const x of [-0.022, 0.022]) add(g, sph(0.012), mat('#ffd23f'), x, 0.505, 0.375);
  } else {
    for (let i = 0; i < 16; i++) { const a = -1.2 + i * 0.16, f = add(g, new THREE.CircleGeometry(0.03 + (i % 3) * 0.012, 6), mat('#e9eef4'), Math.sin(a) * 0.343, 0.14 + (i % 5) * 0.16, Math.cos(a) * 0.343); f.rotation.y = a; f.userData.noInk = true; }
  }
  return g;
}
