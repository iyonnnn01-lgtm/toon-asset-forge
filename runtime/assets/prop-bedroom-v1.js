export const ASSET_META = {
  id: 'prop-bedroom-v1', kind: 'prop', label: 'Cutaway bedroom diorama with bed, lamp, window',
  anchors: { bottom_center: [0, 0, 0] }, animatedParts: []
};

export function createAsset(kit, o = {}) {
  const { THREE, mat, tex, add, box, cyl, sph, cap, G } = kit;
  const g = G();
  const wall = mat('#8fc0d8', tex.stripes(14)), wood = mat('#a5683d'), cream = mat('#f4ead2'), blanket = mat('#d8604a'), dark = mat('#2f3b52');
  add(g, box(3.9, 0.12, 3.5), mat('#2c8c86'), 0, -0.02 + 0.06, -1.4);
  add(g, box(3.8, 0.04, 3.4), mat('#c58a55', tex.planks(9, 9)), 0, 0.12, -1.4);
  add(g, box(3.9, 2.5, 0.12), wall, 0, 1.37, -3.15);
  add(g, box(0.12, 2.5, 3.5), wall, -1.95, 1.37, -1.4);
  // bed: frame, mattress, pillow, folded blanket, headboard
  add(g, box(1.06, 0.26, 2.14), wood, -1.05, 0.27, -2.0);
  add(g, box(0.96, 0.14, 2.04), cream, -1.05, 0.46, -2.0);
  add(g, box(0.62, 0.11, 0.34), mat('#ffffff'), -1.05, 0.57, -2.76);
  add(g, box(1.0, 0.07, 0.62), blanket, -1.05, 0.55, -1.28);
  add(g, box(1.1, 0.86, 0.09), wood, -1.05, 0.57, -3.04);
  // side table and lamp
  add(g, box(0.42, 0.52, 0.42), wood, -0.22, 0.4, -2.82);
  add(g, cyl(0.02, 0.03, 0.22, 10), dark, -0.22, 0.77, -2.82);
  add(g, cyl(0.1, 0.17, 0.18, 20), mat('#ffd86b', null, { emissive: '#ffb327', emissiveIntensity: 0.45 }), -0.22, 0.93, -2.82);
  // window, curtains, picture, rug
  add(g, box(0.9, 0.95, 0.05), cream, 0.75, 1.7, -3.07);
  add(g, box(0.76, 0.81, 0.03), mat('#2b3f73'), 0.75, 1.7, -3.04);
  add(g, sph(0.1), mat('#fff1b8', null, { emissive: '#ffe27a', emissiveIntensity: 0.7 }), 0.92, 1.9, -3.03).scale.z = 0.2;
  for (const x of [0.24, 1.26]) add(g, box(0.2, 1.15, 0.1), mat('#e9b949', tex.stripes(4)), x, 1.66, -3.02);
  add(g, box(0.5, 0.38, 0.04), wood, -1.0, 1.75, -3.07);
  add(g, box(0.4, 0.28, 0.02), mat('#7fb86a'), -1.0, 1.75, -3.04);
  add(g, box(1.5, 0.02, 1.2), mat('#e9c04c'), 0.55, 0.15, -1.3);
  return g;
}
