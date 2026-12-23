export const ASSET_META = {
  id: 'prop-alien-v1',
  kind: 'prop',
  label: 'Cartoon Pet Alien (Video 5)',
  anchors: { bottom_center: [0, 0, 0], head_top: [0, 1.15, 0] }
};

export function createAsset(kit, o = {}) {
  const { THREE, mat, tex, add, cyl, sph, cap, G, normalize } = kit;
  const g = G();
  const root = G();
  g.add(root);

  const skinM = mat(o.color || '#6bc451', tex.paint());
  const eyeM = new THREE.MeshBasicMaterial({ color: '#141418' });

  // Slender alien torso
  add(root, cap(0.11, 0.28), skinM, 0, 0.58, 0).scale.set(1.0, 1.0, 0.78);

  // Oversized alien head + glossy black almond eyes
  const head = G();
  head.position.set(0, 0.94, 0);
  root.add(head);
  add(head, sph(0.18), skinM, 0, 0, 0).scale.set(0.95, 1.18, 0.92);
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(sph(0.068), eyeM);
    e.scale.set(1.15, 0.7, 0.45);
    e.position.set(sx * 0.072, -0.01, 0.145);
    e.rotation.z = sx * 0.32;
    head.add(e);
  }

  // Optional cone party hat (Video 5)
  if (o.partyHat !== false) {
    add(head, new THREE.ConeGeometry(0.11, 0.28, 14), mat(o.hatColor || '#e0537a'), 0, 0.29, 0);
    add(head, sph(0.036), mat('#f4c63d'), 0, 0.44, 0);
  }

  // Limbs
  const arms = [-1, 1].map((s) => {
    const a = G();
    a.position.set(s * 0.14, 0.72, 0);
    add(a, cap(0.034, 0.28), skinM, 0, -0.15, 0, 0, 0, s * 0.12);
    root.add(a);
    return a;
  });
  const legs = [-1, 1].map((s) => {
    const l = G();
    l.position.set(s * 0.068, 0.4, 0);
    add(l, cap(0.04, 0.3), skinM, 0, -0.18, 0);
    add(l, sph(0.055), skinM, 0, -0.36, 0.03).scale.set(0.9, 0.65, 1.4);
    root.add(l);
    return l;
  });

  g.userData.stride = 1.4;
  g.userData.pose = (anim, t, ph = 0, sp = 0) => {
    if ((anim === 'walk' || anim === 'run') && sp < 0.05) anim = 'idle';
    if (anim === 'walk' || anim === 'run') {
      const q = Math.sin(ph) * 0.45;
      legs[0].rotation.x = q; legs[1].rotation.x = -q;
      arms[0].rotation.x = -q * 0.7; arms[1].rotation.x = q * 0.7;
      root.position.y = Math.abs(Math.sin(ph)) * 0.025;
    } else {
      legs[0].rotation.x = legs[1].rotation.x = 0;
      arms[0].rotation.x = arms[1].rotation.x = 0;
      root.position.y = Math.sin(t * 2.5) * 0.008;
      head.rotation.y = Math.sin(t * 1.1) * 0.12;
    }
  };
  g.userData.pose('idle', 0);
  return normalize(g, { targetHeight: o.height || 1.15 });
}
