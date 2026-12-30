export const ASSET_META = {
  id: 'prop-drum-grill-v2', kind: 'prop',
  label: 'Oil-drum grill that is built up part by part (actor key "state")',
  anchors: { bottom_center: [0, 0, 0] },
  animatedParts: ['lid', 'legs', 'wheels', 'needle'],
  states: ['cut', 'lid', 'hinge', 'fall', 'coal', 'hot', 'legs', 'handle', 'ashfill', 'lift', 'can', 'vents', 'vent', 'meat', 'char',
    'grate', 'wheels', 'shelf', 'gauge', 'temp', 'ribs']
};

// Drum lies along x, lid opens toward the camera side from a back hinge. Every state is 0..1; parts drop in when it rises.
export function createAsset(kit) {
  const { THREE, mat, tex, add, box, cyl, sph, G } = kit;
  const R = 0.36, L = 1.25, H = 0.62;
  const root = G(), drum = G(); root.add(drum);
  const paint = mat('#454c57', tex.paint()), inside = new THREE.MeshBasicMaterial({ color: '#23262c', side: THREE.BackSide });
  const band = mat('#6a737f'), steel = mat('#c3cad3'), wood = mat('#c08350', tex.paint()), dark = mat('#2a2d33');
  const rust = mat('#8a6a55');

  const half = (parent, start) => {
    const geo = new THREE.CylinderGeometry(R, R, L, 40, 1, true, start, Math.PI);
    const shell = add(parent, geo, paint, 0, 0, 0); shell.rotation.z = Math.PI / 2;
    const inner = add(parent, geo, inside, 0, 0, 0); inner.rotation.z = Math.PI / 2; inner.userData.noInk = true;
    for (const x of [-L / 2, L / 2]) {
      const cap = add(parent, new THREE.CircleGeometry(R, 24, start, Math.PI), mat('#3c424c', null, { side: THREE.DoubleSide }), x, 0, 0);
      cap.rotation.y = Math.PI / 2;
    }
    for (const x of [-L / 2, -L / 6, L / 6, L / 2]) {
      const rim = add(parent, new THREE.TorusGeometry(R + 0.008, 0.016, 8, 32, Math.PI), band, x, 0, 0);
      rim.rotation.y = Math.PI / 2; rim.rotation.x = start === 0 ? 0 : Math.PI;
    }
  };
  const lower = G(); drum.add(lower); half(lower, Math.PI);
  // lid pivots on the back edge (z = -R)
  const hingeAt = G(); hingeAt.position.set(0, 0, -R); drum.add(hingeAt);
  const lid = G(); lid.position.set(0, 0, R); hingeAt.add(lid); half(lid, 0);
  const seam = G(); drum.add(seam);
  add(seam, box(L + 0.02, 0.014, 0.014), mat('#e9edf2'), 0, 0, R + 0.012);

  const part = (parent) => { const g = G(); parent.add(g); return g; };
  const hinge = part(drum);
  for (const x of [-0.38, 0.38]) { add(hinge, box(0.16, 0.14, 0.035), steel, x, 0, -R - 0.02); add(hinge, cyl(0.028, 0.028, 0.18, 12), dark, x, 0, -R - 0.045, 0, 0, Math.PI / 2); }

  const handle = part(lid);
  for (const x of [-0.2, 0.2]) add(handle, box(0.035, 0.035, 0.11), steel, x, 0.13, R);
  add(handle, cyl(0.035, 0.035, 0.5, 14), wood, 0, 0.13, R + 0.07, 0, 0, Math.PI / 2);

  const gauge = part(lid);
  const face = G(); face.position.set(0, 0.24, R * 0.79); face.rotation.x = -0.66; gauge.add(face);
  add(face, cyl(0.115, 0.115, 0.04, 28), dark, 0, 0, 0.015, Math.PI / 2, 0, 0);
  add(face, cyl(0.095, 0.095, 0.04, 28), mat('#fdf6e3'), 0, 0, 0.022, Math.PI / 2, 0, 0);
  for (const [a, c] of [[1.9, '#55c4e4'], [1.15, '#6fbf5a'], [0.4, '#ff542c']]) add(face, box(0.022, 0.05, 0.006), mat(c), Math.cos(a) * 0.066, Math.sin(a) * 0.066, 0.046, 0, 0, a - Math.PI / 2);
  const needle = G(); needle.position.z = 0.05; face.add(needle);
  add(needle, box(0.012, 0.085, 0.006), mat('#d7261e'), 0, 0.036, 0); add(needle, sph(0.014), dark, 0, 0, 0.004);

  const legs = part(root);
  const legMeshes = [];
  for (const x of [-0.46, 0.46]) for (const z of [-0.25, 0.25]) {
    const m = add(legs, cyl(0.032, 0.032, 1, 12), steel, x, 0, z); legMeshes.push(m);
    m.rotation.set(z * -0.5, 0, x * 0.22);
  }

  const coal = part(drum);
  const coalMats = [mat('#26211f'), mat('#3a2f2a'), mat('#ff6a1f', null, { emissive: '#ff5a0f', emissiveIntensity: 0.9 }), mat('#ffb02e', null, { emissive: '#ff8c1a', emissiveIntensity: 0.9 })];
  const lumps = Array.from({ length: 26 }, (_, i) => {
    const m = add(coal, new THREE.IcosahedronGeometry(0.062, 0), coalMats[0], -0.48 + (i % 9) * 0.12 + (i % 2) * 0.03, -0.25 + (i % 3) * 0.012, -0.11 + Math.floor(i / 9) * 0.11);
    m.rotation.set(i, i * 2.1, i * 0.7); return m;
  });
  const ashfill = part(drum);
  add(ashfill, box(1.02, 0.05, 0.36), mat('#b9b7b4'), 0, -0.285, 0);
  const lift = part(drum);
  for (let i = -5; i <= 5; i++) add(lift, cyl(0.012, 0.012, 0.42, 8), steel, i * 0.11, -0.235, 0, Math.PI / 2, 0, 0);
  const can = part(drum);
  for (let i = -3; i <= 3; i++) add(can, cyl(0.026, 0.026, 0.01, 12), dark, i * 0.07, -R - 0.004, 0.06).userData.noInk = true;
  add(can, cyl(0.15, 0.13, 0.2, 24), mat('#aeb7c0', tex.paint()), 0, -R - 0.15, 0.02);
  add(can, new THREE.TorusGeometry(0.15, 0.012, 8, 28), steel, 0, -R - 0.05, 0.02, Math.PI / 2, 0, 0);

  const vents = part(drum);
  const disc = (parent, x, y, z, rx, ry) => {
    const plate = G(); plate.position.set(x, y, z); plate.rotation.set(rx, ry, 0); parent.add(plate);
    add(plate, cyl(0.1, 0.1, 0.016, 28), steel, 0, 0, 0, Math.PI / 2, 0, 0);
    const holes = G(); plate.add(holes);
    for (let i = 0; i < 3; i++) { const a = i * 2.094; add(holes, cyl(0.028, 0.028, 0.01, 14), mat('#15161a'), Math.cos(a) * 0.052, Math.sin(a) * 0.052, 0.014, Math.PI / 2, 0, 0); }
    const cover = G(); plate.add(cover);
    for (let i = 0; i < 3; i++) { const a = i * 2.094; add(cover, sph(1), mat('#8d97a3'), Math.cos(a) * 0.052, Math.sin(a) * 0.052, 0.02).scale.set(0.034, 0.034, 0.008); }
    add(cover, sph(0.018), dark, 0, 0, 0.03);
    return cover;
  };
  const coverLow = disc(vents, 0.42, -0.17, R * 0.9, 0.42, 0);
  const coverHigh = disc(vents, -0.36, R * 0.86, R * 0.58, -0.96, 0);

  const steak = (parent, x, y, z) => {
    const g = G(); g.position.set(x, y, z); parent.add(g);
    const body = add(g, sph(1), mat('#c4483a'), 0, 0, 0); body.scale.set(0.11, 0.035, 0.08);
    const fat = add(g, sph(1), mat('#f4d7c4'), 0.05, 0.02, -0.02); fat.scale.set(0.045, 0.02, 0.03);
    return { g, body, fat };
  };
  const meat = part(drum);
  const steaks = [-0.34, 0, 0.34].map((x, i) => steak(meat, x, -0.17, i % 2 ? 0.07 : -0.03));
  const meatMats = [steaks[0].body.material, mat('#2a1a14'), steaks[0].fat.material, mat('#4a3a32')];

  const grate = part(drum);
  for (const z of [-R + 0.04, R - 0.04]) add(grate, box(L - 0.06, 0.035, 0.035), rust, 0, -0.03, z);
  for (let i = -8; i <= 8; i++) add(grate, cyl(0.011, 0.011, 2 * R - 0.08, 8), steel, i * 0.071, 0.0, 0, Math.PI / 2, 0, 0);

  const ribs = part(drum);
  for (let i = 0; i < 6; i++) {
    add(ribs, box(0.07, 0.05, 0.34), mat('#a8462c'), -0.2 + i * 0.08, 0.045, 0.02);
    add(ribs, sph(0.022), mat('#f3e7d3'), -0.2 + i * 0.08, 0.045, 0.2);
  }

  const wheels = part(root);
  const spin = [];
  add(wheels, cyl(0.02, 0.02, 0.72, 10), dark, -0.55, 0.13, 0, Math.PI / 2, 0, 0);
  for (const z of [-0.36, 0.36]) {
    const w = G(); w.position.set(-0.55, 0.13, z); wheels.add(w); spin.push(w);
    add(w, cyl(0.13, 0.13, 0.07, 24), dark, 0, 0, 0, Math.PI / 2, 0, 0);
    add(w, cyl(0.055, 0.055, 0.08, 16), mat('#e8b23a'), 0, 0, 0, Math.PI / 2, 0, 0);
    add(w, box(0.2, 0.022, 0.082), steel, 0, 0, 0);
  }

  const shelf = part(drum);
  for (let i = 0; i < 3; i++) add(shelf, box(L - 0.1, 0.03, 0.075), wood, 0, -0.06, R + 0.07 + i * 0.085);
  for (const x of [-0.45, 0.45]) add(shelf, box(0.03, 0.16, 0.03), steel, x, -0.14, R + 0.05, -0.6, 0, 0);

  const back = (x) => 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2);
  const show = (g, p, drop = 0.45) => {
    g.visible = p > 0.001;
    g.scale.setScalar(Math.max(0.001, back(Math.min(1, p))));
    g.position.y = (1 - Math.min(1, p)) * drop;
  };
  root.userData.state = (s, t) => {
    const v = (k) => s[k] || 0;
    const legs01 = v('legs'), y = R + (H + 0.2 - R) * legs01;
    drum.position.y = y;
    drum.rotation.z = Math.sin(t * 34) * 0.012 * v('shake');
    seam.visible = v('cut') > 0.01 && v('lid') < 0.02; seam.scale.x = Math.min(1, v('cut'));
    // lid: opens about the back hinge; "fall" slides it off into the grass
    const fall = v('fall');
    hingeAt.rotation.x = -v('lid') * 1.85 * (1 - fall);
    hingeAt.position.set(0, -(y - 0.1) * fall, -R - 0.75 * fall);
    lid.rotation.x = -fall * 2.2;
    show(hinge, v('hinge'), 0.3);
    show(handle, v('handle'), 0.3);
    show(gauge, v('gauge'), 0.35);
    needle.rotation.z = 1.2 - v('temp') * 2.4 + Math.sin(t * 9) * 0.03;
    legs.visible = legs01 > 0.001;
    const len = Math.max(0.02, (y - R * 0.72) * Math.min(1, legs01 * 1.4));
    legMeshes.forEach((m) => { m.scale.y = len; m.position.y = len / 2 + (v('wheels') > 0.5 && m.position.x < 0 ? 0.1 : 0); if (v('wheels') > 0.5 && m.position.x < 0) m.scale.y = Math.max(0.02, len - 0.1); });
    coal.visible = v('coal') > 0.001;
    const heat = v('hot');
    lumps.forEach((m, i) => {
      const k = Math.max(0, Math.min(1, v('coal') * 1.8 - (i % 9) * 0.09));
      m.scale.setScalar(Math.max(0.001, back(k)));
      m.position.y = -0.25 + (i % 3) * 0.012 + (1 - k) * 0.5 + v('lift') * 0.06;
      m.material = heat > 0.5 && i % 3 !== 1 ? coalMats[2 + ((i + Math.floor(t * 6)) % 2)] : coalMats[i % 2];
    });
    show(ashfill, v('ashfill'), 0.1);
    show(lift, v('lift'), -0.1); show(can, v('can'), -0.35);
    show(vents, v('vents'), 0.25);
    coverLow.rotation.z = coverHigh.rotation.z = (1 - v('vent')) * 1.047; // vent 0 = closed (covers on the holes), 1 = open
    meat.visible = v('meat') > 0.001;
    steaks.forEach((s2, i) => {
      const k = Math.max(0, Math.min(1, v('meat') * 1.6 - i * 0.25));
      s2.g.scale.setScalar(Math.max(0.001, back(k)));
      s2.g.position.y = (v('grate') > 0.5 ? 0.035 : -0.17) + (1 - k) * 0.7;
      s2.body.material = meatMats[v('char') > 0.5 ? 1 : 0]; s2.fat.material = meatMats[v('char') > 0.5 ? 3 : 2];
    });
    show(grate, v('grate'), 0.5);
    show(ribs, v('ribs'), 0.5);
    show(wheels, v('wheels'), 0.15);
    spin.forEach((w) => { w.rotation.z = -v('roll') * 9; });
    show(shelf, v('shelf'), 0.3);
  };
  root.userData.state({}, 0);
  return root;
}
