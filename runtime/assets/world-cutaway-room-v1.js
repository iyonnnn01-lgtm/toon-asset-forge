export const ASSET_META = {
  id: 'world-cutaway-room-v1',
  kind: 'set',
  label: 'Dollhouse Cutaway Bedroom (Videos 1, 3, 8)',
  anchors: {
    bed_center: [0.35, 0.55, -0.35],
    floor_standing: [-1.1, 0.14, 0.65],
    nightstand_top: [-1.1, 0.68, -0.95]
  }
};

export function createAsset(kit, o = {}) {
  const { mat, tex, add, box, cyl, G } = kit;
  const g = G();

  const W = 5.4, H = 3.1, D = 3.8;
  const wallM = mat('#ffffff', tex.wallpaper(o.wallpaper || 'diamond', o.wallColor || null, null, 3, 2));
  const floorM = mat('#ffffff', tex.woodPlanks('#c7976b', 6, false, 2, 2));
  const trimM = mat('#ebe4d8');
  const woodM = mat('#7a5234', tex.paint());
  const sheetM = mat('#f3e5c3');
  const pillowM = mat('#f5cfa3');
  const rugM = mat(o.rugColor || '#d65b45', tex.paint());
  const lampM = mat('#f5cf47');

  // Floor & two cutaway walls
  const fl = add(g, box(W, 0.14, D), floorM, 0, -0.07, 0);
  fl.castShadow = false;
  add(g, box(W, H, 0.14), wallM, 0, H / 2, -D / 2 - 0.07);
  add(g, box(0.14, H, D), wallM, -W / 2 - 0.07, H / 2, 0);
  add(g, box(W, 0.14, 0.05), trimM, 0, 0.07, -D / 2 + 0.02);

  // Area rug
  add(g, box(3.0, 0.025, 2.2), rugM, 0.45, 0.012, -0.15).castShadow = false;

  // Bed
  add(g, box(1.55, 0.95, 0.1), woodM, 0.45, 0.475, -1.52);
  add(g, box(1.55, 0.55, 0.1), woodM, 0.45, 0.275, 0.28);
  add(g, box(1.48, 0.36, 1.72), sheetM, 0.45, 0.22, -0.62);
  for (const px of [0.1, 0.8]) add(g, box(0.58, 0.15, 0.34), pillowM, px, 0.46, -1.28);

  // Nightstand + Yellow Lamp
  add(g, box(0.58, 0.56, 0.5), woodM, -1.05, 0.28, -1.32);
  add(g, cyl(0.06, 0.09, 0.18, 10), woodM, -1.05, 0.65, -1.32);
  add(g, cyl(0.09, 0.18, 0.25, 12), lampM, -1.05, 0.85, -1.32);

  // Wall clock + framed art
  add(g, cyl(0.28, 0.28, 0.06, 20), mat('#d96b45'), -1.2, 2.15, -D / 2 + 0.03, Math.PI / 2, 0, 0);
  add(g, cyl(0.22, 0.22, 0.07, 20), mat('#fff8e7'), -1.2, 2.15, -D / 2 + 0.035, Math.PI / 2, 0, 0);
  add(g, box(1.25, 0.74, 0.06), woodM, 0.45, 2.18, -D / 2 + 0.03);
  add(g, box(1.08, 0.58, 0.07), mat('#8abbe0'), 0.45, 2.18, -D / 2 + 0.035);

  return g;
}
