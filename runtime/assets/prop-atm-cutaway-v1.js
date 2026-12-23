export const ASSET_META = {
  id: 'prop-atm-cutaway-v1',
  kind: 'prop',
  label: 'ATM Cutaway Machine (Video 4)',
  anchors: { bottom_center: [0, 0, 0], keypad_front: [0, 1.02, 0.45], cash_slot: [0, 1.15, 0.42] },
  animatedParts: ['dispensed_bill']
};

export function createAsset(kit, o = {}) {
  const { mat, tex, label, add, box, cyl, G, normalize } = kit;
  const g = G();

  const blueM = mat('#3b73d8', tex.paint());
  const greyM = mat('#b4bcc8');
  const darkM = mat('#3b4252');
  const scrM = mat('#2b59a8');
  const rollM = mat('#ea8635');
  const billM = mat('#74b86a');
  const battM = mat('#45a85b');
  const glassM = mat('#d9effc', null, { transparent: true, opacity: 0.28, depthWrite: false });

  add(g, box(0.86, 1.85, 0.08), blueM, 0, 0.925, -0.34);
  add(g, box(0.08, 1.85, 0.76), blueM, 0.39, 0.925, 0);
  add(g, box(0.86, 0.08, 0.76), greyM, 0, 0.04, 0);
  add(g, box(0.86, 0.1, 0.76), blueM, 0, 1.82, 0);

  // Yellow ATM Header + label
  add(g, box(0.86, 0.24, 0.12), mat('#f4c63d'), 0, 1.78, 0.36);
  const hdr = label(o.header || 'ATM', { w: 0.72, h: 0.2, color: '#1b3d7a', size: 170 });
  hdr.position.set(0, 1.78, 0.425);
  g.add(hdr);

  add(g, box(0.76, 0.92, 0.08), blueM, 0.04, 0.46, 0.34);
  add(g, box(0.72, 0.54, 0.1), darkM, 0.04, 1.38, 0.31);
  add(g, box(0.56, 0.38, 0.12), scrM, 0.04, 1.38, 0.315);

  const scrLbl = label(o.screenText || 'ENTER PIN', { w: 0.5, h: 0.18, color: '#ffffff', size: 92 });
  scrLbl.position.set(0.04, 1.4, 0.382);
  g.add(scrLbl);

  // Slanted keypad deck + colored keys
  add(g, box(0.76, 0.07, 0.28), greyM, 0.04, 0.96, 0.44, 0.22, 0, 0);
  add(g, box(0.32, 0.03, 0.18), darkM, -0.02, 0.995, 0.44, 0.22, 0, 0);
  for (const [idx, c] of [[0, '#e05344'], [1, '#f2c14e'], [2, '#4ea854']]) {
    add(g, box(0.06, 0.03, 0.045), mat(c), 0.22, 1.01 - idx * 0.012, 0.39 + idx * 0.055, 0.22, 0, 0);
  }

  // Cutaway cash cassettes ($10/$20/$50/$100) + orange rollers
  const cols = ['#e07a9a', '#9c78c8', '#e59a4c', '#58ad62'];
  cols.forEach((c, i) => {
    const y = 0.22 + i * 0.22;
    add(g, box(0.46, 0.17, 0.42), mat(c), -0.1, y, -0.05);
    add(g, cyl(0.048, 0.048, 0.36, 12), rollM, 0.18, y, -0.05, Math.PI / 2, 0, 0);
  });

  for (const rz of [-0.14, 0.06]) add(g, box(0.035, 1.15, 0.035), darkM, 0.25, 0.72, rz);
  add(g, box(0.7, 0.03, 0.52), greyM, 0, 1.08, -0.04);
  add(g, box(0.32, 0.24, 0.24), battM, -0.14, 1.22, -0.1);

  const bill = add(g, box(0.16, 0.01, 0.09), billM, 0.04, 1.12, 0.41);
  bill.name = 'dispensed_bill';

  const glass = add(g, box(0.02, 1.72, 0.7), glassM, -0.42, 0.92, 0);
  glass.castShadow = false;

  g.userData.tick = (t) => { bill.position.z = 0.41 + Math.sin(t * 3.0) * 0.04; };
  return normalize(g, { targetHeight: o.height || 1.9 });
}
