export const ASSET_META = {
  id: 'prop-stove-pan-v1', kind: 'prop', label: 'Kitchen stove with oil pan',
  anchors: { bottom_center: [0, 0, 0], pan_center: [0, 0.99, 0] }, animatedParts: []
};

export function createAsset(kit) {
  const { mat, tex, add, box, cyl, G } = kit;
  const g = G();
  const body = mat('#e8e2d4', tex.paint()), top = mat('#3b4048'), steel = mat('#c6ccd4'), pan = mat('#565d68'), wood = mat('#a5683d');
  add(g, box(0.9, 0.86, 0.66), body, 0, 0.43, 0);
  add(g, box(0.96, 0.05, 0.72), top, 0, 0.885, 0);
  add(g, box(0.66, 0.36, 0.03), mat('#4a525e'), 0, 0.38, 0.335);
  add(g, box(0.56, 0.035, 0.04), steel, 0, 0.62, 0.36);
  for (const x of [-0.28, 0, 0.28]) add(g, cyl(0.032, 0.032, 0.04, 14), steel, x, 0.76, 0.35, Math.PI / 2, 0, 0);
  add(g, cyl(0.2, 0.2, 0.025, 28), mat('#22252a'), 0, 0.922, 0);
  add(g, cyl(0.26, 0.21, 0.09, 32), pan, 0, 0.975, 0);
  add(g, cyl(0.235, 0.235, 0.012, 32), mat('#f2b335'), 0, 1.022, 0);
  add(g, box(0.34, 0.035, 0.06), wood, -0.41, 0.99, 0.09, 0, 0.22, 0);
  return g;
}
