export const ASSET_META = {
  id: 'world-backyard-set-v1',
  kind: 'set',
  label: 'Recurring Backyard Set with String Lights & Gingham Table (Videos 1, 5, 7)',
  anchors: {
    center_lawn: [0, 0, 0.8],
    patio_center: [-2.0, 0.04, -1.2],
    table_top: [-2.0, 0.82, -1.2]
  }
};

export function createAsset(kit, o = {}) {
  const { THREE, mat, tex, add, box, cyl, sph, props, G } = kit;
  const g = G();

  // Wide lawn
  const lawn = add(g, new THREE.PlaneGeometry(80, 80), mat('#97d466', tex.grass(10, 10)), 0, 0, 0, -Math.PI / 2, 0, 0);
  lawn.castShadow = false;

  // Paver patio
  const patio = add(g, box(4.6, 0.05, 3.2), mat('#ffffff', tex.tileFloor('#d4c9b8', '#c6baaa', 5, 4)), -2.0, 0.025, -1.2);
  patio.castShadow = false;

  // Fence, houses, trees, bushes using bruhtester's own props
  const fence = props.fence({ len: 26, h: 1.85 });
  fence.position.set(0, 0, -5.2);
  g.add(fence);

  for (const [hx, hc, hr] of [[-7.5, '#e8b54a', '#6d5a80'], [1.5, '#d9806a', '#46597a'], [9.5, '#a987c4', '#9c4a3c']]) {
    const h = props.house({ color: hc, roof: hr });
    h.position.set(hx, 0, -9.2);
    g.add(h);
  }

  // Picnic table with red/white gingham tablecloth
  const tbl = props.table({ w: 2.3 });
  tbl.position.set(-2.0, 0.05, -1.2);
  g.add(tbl);
  add(g, box(2.36, 0.09, 1.05), mat('#ffffff', tex.gingham('#e35d52', '#fffaf4', 3, 2)), -2.0, 0.83, -1.2);

  // Teal cooler box
  add(g, box(0.76, 0.44, 0.46), mat('#4ea8a6'), 2.6, 0.22, -3.8);
  add(g, box(0.8, 0.08, 0.5), mat('#f5efe6'), 2.6, 0.46, -3.8);

  // Overhead patio string lights
  const poleM = mat('#3b4252');
  const bulbM = mat('#fef08a', null, { emissive: '#a1861d' });
  for (const px of [-4.4, 4.4]) add(g, cyl(0.04, 0.04, 3.1, 8), poleM, px, 1.55, -4.6);
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const bx = -4.2 + t * 8.4;
    const sag = Math.sin(t * Math.PI) * 0.34;
    add(g, sph(0.065), bulbM, bx, 3.0 - sag, -4.6);
  }

  const tr = props.tree({ seed: 7, height: 3.4 });
  tr.position.set(4.8, 0, -4.4);
  g.add(tr);
  const bs = props.bush({ r: 0.78, color: '#589643' });
  bs.position.set(-4.8, 0, -4.4);
  g.add(bs);

  for (const [cx, cy, cz] of [[-8, 9, -20], [4, 11, -24], [11, 8, -19]]) {
    const cl = props.cloud();
    cl.position.set(cx, cy, cz);
    g.add(cl);
  }

  return g;
}
