export const ASSET_META = {
  id: 'prop-bednet-v1', kind: 'prop', label: 'Mosquito net canopy over a single bed',
  anchors: { bottom_center: [0, 0, 0] }, animatedParts: []
};

export function createAsset(kit, o = {}) {
  const { THREE, mat, tex, add, box, cyl, sph, cap, G } = kit;
  const g = G();
  const pole = mat('#e8e2d4');
  const W = 1.22, D = 2.3, H = 1.75;
  for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) add(g, cyl(0.022, 0.022, H, 10), pole, x, H / 2, z);
  for (const z of [-D / 2, D / 2]) add(g, box(W, 0.035, 0.035), pole, 0, H, z);
  for (const x of [-W / 2, W / 2]) add(g, box(0.035, 0.035, D), pole, x, H, 0);
  const pts = [], line = (a, b) => pts.push(...a, ...b), step = 0.11;
  for (let y = 0.45; y <= H + 0.001; y += step) { for (const z of [-D / 2, D / 2]) line([-W / 2, y, z], [W / 2, y, z]); for (const x of [-W / 2, W / 2]) line([x, y, -D / 2], [x, y, D / 2]); }
  for (let x = -W / 2; x <= W / 2 + 0.001; x += step) { for (const z of [-D / 2, D / 2]) line([x, 0.45, z], [x, H, z]); line([x, H, -D / 2], [x, H, D / 2]); }
  for (let z = -D / 2; z <= D / 2 + 0.001; z += step) { for (const x of [-W / 2, W / 2]) line([x, 0.45, z], [x, H, z]); line([-W / 2, H, z], [W / 2, H, z]); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 })));
  return g;
}
