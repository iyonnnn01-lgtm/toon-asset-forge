export const ASSET_META = {
  id: 'world-parking-lot-v1',
  kind: 'set',
  label: 'Asphalt Parking Lot & Curb Set (Video 2)',
  anchors: {
    parking_spot_center: [0, 0, 0],
    sidewalk_center: [0, 0.14, -4.8]
  }
};

export function createAsset(kit, o = {}) {
  const { THREE, mat, tex, add, box, props, G } = kit;
  const g = G();

  // Wide asphalt parking lot with double yellow lines
  const road = add(g, new THREE.PlaneGeometry(70, 70), mat('#ffffff', tex.asphalt(true, 6, 6)), 0, 0, 0, -Math.PI / 2, 0, 0);
  road.castShadow = false;

  // Raised concrete sidewalk curb along back
  const curb = add(g, box(32, 0.14, 3.6), mat('#ffffff', tex.tileFloor('#dcd3c4', '#cfc4b2', 12, 2)), 0, 0.07, -5.2);
  curb.castShadow = false;

  // Storefront brick building behind curb
  const bldg = props.building({ w: 14, h: 4.8, sign: o.sign || 'MARKET', color: '#c45b43' });
  bldg.position.set(0, 0.14, -8.2);
  g.add(bldg);

  // Streetlamps & trees flanking building
  for (const sx of [-5.2, 5.2]) {
    const lm = props.lamp();
    lm.position.set(sx, 0.14, -3.8);
    g.add(lm);
  }
  for (const tx of [-9.5, 9.5]) {
    const tr = props.tree({ seed: tx > 0 ? 4 : 9, height: 3.2 });
    tr.position.set(tx, 0, -5.5);
    g.add(tr);
  }
  for (const [cx, cy, cz] of [[-9, 9, -22], [5, 11, -25]]) {
    const cl = props.cloud();
    cl.position.set(cx, cy, cz);
    g.add(cl);
  }

  return g;
}
