export const ASSET_META = {
  id: 'prop-kitchen-wall-v1', kind: 'prop', label: 'Kitchen wall dressing: tiles, shelf, clock, utensils, picture',
  anchors: { bottom_center: [0, 0, 0] }, animatedParts: []
};

// Flat against a wall: origin on the floor at the wall surface, facing +z.
export function createAsset(kit) {
  const { mat, tex, add, box, cyl, sph, G } = kit;
  const g = G();
  const wood = mat('#a5683d'), steel = mat('#c6ccd4'), cream = mat('#f4ead2'), dark = mat('#2f333b');
  const face = (r, m, x, y, z) => add(g, cyl(r, r, 0.04, 28), m, x, y, z, Math.PI / 2, 0, 0);
  add(g, box(3.2, 0.14, 0.03), cream, -0.15, 0.07, 0.015); // baseboard: keeps the prop grounded at y = 0
  add(g, box(3.2, 0.86, 0.04), mat('#f1ece0', tex.tiles(10, 3)), -0.15, 1.33, 0.02);
  add(g, box(3.26, 0.06, 0.07), wood, -0.15, 1.79, 0.035);
  // shelf with jars
  add(g, box(0.95, 0.06, 0.26), wood, -1.28, 2.12, 0.13);
  [['#d9534f', 0.2], ['#e9b949', 0.27], ['#6aa56a', 0.18], ['#5b8fc4', 0.23]].forEach(([c, h], i) => {
    add(g, cyl(0.075, 0.075, h, 16), mat(c), -1.61 + i * 0.22, 2.15 + h / 2, 0.14);
    add(g, cyl(0.06, 0.06, 0.035, 16), dark, -1.61 + i * 0.22, 2.165 + h, 0.14);
  });
  // wall clock
  face(0.21, dark, -0.5, 2.6, 0.03);
  face(0.175, cream, -0.5, 2.6, 0.045);
  add(g, box(0.018, 0.12, 0.012), dark, -0.5, 2.655, 0.072);
  add(g, box(0.09, 0.018, 0.012), dark, -0.46, 2.6, 0.072);
  // utensil rail
  add(g, box(0.82, 0.03, 0.03), steel, 0.95, 1.7, 0.09);
  [0.66, 0.9, 1.14].forEach((x, i) => {
    add(g, box(0.028, 0.3, 0.02), i === 1 ? wood : steel, x, 1.54, 0.09);
    if (i === 0) add(g, sph(0.07), steel, x, 1.36, 0.09).scale.z = 0.45;
    if (i === 1) add(g, box(0.11, 0.13, 0.02), wood, x, 1.34, 0.09);
    if (i === 2) face(0.075, dark, x, 1.34, 0.09);
  });
  // framed picture
  add(g, box(0.56, 0.44, 0.04), wood, 0.45, 2.5, 0.025);
  add(g, box(0.46, 0.34, 0.02), mat('#a9d6ee'), 0.45, 2.5, 0.048);
  add(g, box(0.46, 0.12, 0.02), mat('#7fb86a'), 0.45, 2.39, 0.056);
  face(0.05, mat('#ffd23f'), 0.55, 2.58, 0.05);
  return g;
}
