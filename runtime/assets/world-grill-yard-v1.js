export const ASSET_META = {
  id: 'world-grill-yard-v1', kind: 'set', label: 'Backyard diorama: deck, layered hills, sun, houses, shade tree, workbench, picnic table',
  anchors: {}, animatedParts: ['clouds']
};

export function createAsset(kit) {
  const { THREE, mat, tex, add, box, cyl, sph, G, rng, props } = kit;
  const g = G(), r = rng(91);
  const put = (name, o, x, y, z, ry = 0) => { const p = props[name](o); p.position.set(x, y, z); p.rotation.y = ry; g.add(p); return p; };
  const flat = (c) => new THREE.MeshBasicMaterial({ color: c });

  // ground with mown bands, tufts, pebbles and fallen leaves
  add(g, box(80, 0.1, 80), mat('#8fd05f', tex.grass(14, 14)), 0, -0.05, 0).receiveShadow = true;
  for (let i = 0; i < 260; i++) {
    const x = (r() - 0.5) * 18, z = (r() - 0.5) * 12 - 1;
    if (Math.abs(x) < 2.3 && z > -1.5 && z < 1.5) continue;
    const t = add(g, new THREE.ConeGeometry(0.018, 0.09 + r() * 0.08, 4), mat(r() > 0.5 ? '#5da83c' : '#79bf4a'), x, 0.05, z);
    t.rotation.z = (r() - 0.5) * 0.7; t.userData.noInk = true;
  }
  for (let i = 0; i < 46; i++) {
    const m = add(g, new THREE.IcosahedronGeometry(0.03 + r() * 0.05, 0), mat(['#c9c2b4', '#e0a84b', '#d46a3a', '#f6f1e4'][i % 4]), (r() - 0.5) * 14, 0.02, (r() - 0.5) * 9);
    m.scale.y = 0.35;
  }

  // stepping stones
  for (const [x, z] of [[-2.2, 1.5], [-2.8, 2.15], [-3.5, 2.6]]) add(g, cyl(0.34, 0.36, 0.05, 9), mat('#d8cfbd'), x, 0.025, z);

  // workbench with tools (left)
  const wood = mat('#a5683d', tex.paint()), metal = mat('#c3cad3'), dark = mat('#2a2d33');
  add(g, box(1.3, 0.08, 0.6), wood, -3.0, 0.86, -1.3);
  for (const x of [-3.58, -2.42]) for (const z of [-1.54, -1.06]) add(g, box(0.07, 0.84, 0.07), wood, x, 0.43, z);
  add(g, box(1.3, 0.8, 0.05), mat('#d9b47e', tex.tiles(8, 5)), -3.0, 1.34, -1.62);
  for (let i = 0; i < 5; i++) { add(g, box(0.04, 0.34, 0.03), metal, -3.45 + i * 0.22, 1.4, -1.57, 0, 0, (i - 2) * 0.07); add(g, box(0.13, 0.08, 0.05), i % 2 ? dark : mat('#d9482f'), -3.45 + i * 0.22 - (i - 2) * 0.012, 1.6, -1.56); }
  add(g, box(0.4, 0.2, 0.26), mat('#d9482f'), -3.3, 1.0, -1.25);
  add(g, cyl(0.07, 0.07, 0.16, 16), mat('#5b8fc4'), -2.65, 0.98, -1.2);

  // picnic table with plates and a cooler, behind the work area so it never blocks the grill
  const picnic = G(); picnic.position.set(-0.6, 0, -2.2); g.add(picnic);
  add(picnic, box(1.25, 0.07, 0.75), mat('#d0915a', tex.planks(4, 2)), 3.1, 0.74, -0.9);
  for (const x of [2.6, 3.6]) add(picnic, box(0.08, 0.72, 0.6), wood, x, 0.37, -0.9);
  for (const [x, z] of [[2.85, -0.8], [3.35, -1.02]]) { add(picnic, cyl(0.15, 0.13, 0.025, 24), mat('#ffffff'), x, 0.79, z); add(picnic, sph(1), mat('#7fbf5a'), x + 0.03, 0.82, z).scale.set(0.05, 0.028, 0.05); }
  add(picnic, cyl(0.05, 0.045, 0.17, 14), mat('#e8392f'), 3.6, 0.865, -0.72);
  add(picnic, box(0.52, 0.34, 0.36), mat('#3f7fc4'), 3.85, 0.17, 0.2); add(picnic, box(0.56, 0.08, 0.4), mat('#f4f4f0'), 3.85, 0.38, 0.2);

  // shade tree with a clear patch of shadow (far right)
  put('tree', { seed: 3 }, 7.0, 0, -2.6);
  put('tree', { seed: 8 }, -6.4, 0, -3.2);
  add(g, cyl(1.6, 1.6, 0.012, 40), mat('#6faf48'), 5.9, 0.007, -0.6).userData.noInk = true;
  for (const [x, z, s] of [[-4.7, -2.7, 0.55], [1.7, -3.7, 0.5], [4.9, -3.4, 0.65], [-1.9, -3.8, 0.4]]) put('bush', { r: s }, x, 0, z);
  for (let i = 0; i < 40; i++) {
    const x = -5 + r() * 10, z = -3.3 - r() * 0.8;
    add(g, sph(0.04), mat(['#ffffff', '#ffd23f', '#f48fb1'][i % 3]), x, 0.12, z);
    add(g, cyl(0.008, 0.008, 0.12, 5), mat('#5da83c'), x, 0.06, z).userData.noInk = true;
  }

  put('fence', { len: 34 }, 0, 0, -4.6);
  [[-7.6, '#e8b54a', '#6d5a80'], [-0.6, '#d9806a', '#46597a'], [7.4, '#a987c4', '#9c4a3c']].forEach(([x, c, roof]) => put('house', { color: c, roof }, x, 0, -10));
  put('hill', { color: '#a8cfb2', w: 16, h: 7, d: 4 }, -9, -0.4, -19);
  put('hill', { color: '#7fbf92', w: 18, h: 9, d: 4 }, 4, -0.6, -23);
  put('hill', { color: '#d9b576', w: 13, h: 5.5, d: 4 }, 12, -0.3, -17);

  // big flat sun with a halo, flat cartoon clouds that drift
  add(g, new THREE.CircleGeometry(2.3, 40), flat('#ffe9a3'), -6.2, 9.6, -24);
  add(g, new THREE.CircleGeometry(1.55, 40), flat('#ffc93c'), -6.2, 9.6, -23.9);
  const clouds = [[-1, 8.6, -22, 1], [8.5, 10.8, -23, 1.25], [-13, 7.2, -21, 0.85], [15, 7.4, -22, 0.9]].map(([x, y, z, s]) => {
    const c = G(); c.position.set(x, y, z); g.add(c);
    for (const [dx, dy, rr] of [[0, 0, 1], [1.05, -0.12, 0.72], [-1.05, -0.18, 0.66], [0.4, 0.45, 0.68]]) add(c, new THREE.CircleGeometry(rr * s, 28), flat('#fffdf6'), dx * s, dy * s, (rr % 0.3) * 0.05);
    c.userData.x0 = x; return c;
  });
  g.userData.tick = (t) => clouds.forEach((c, i) => { c.position.x = c.userData.x0 + Math.sin(t * 0.07 + i) * 1.2 + t * 0.05; });
  return g;
}
