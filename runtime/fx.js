// Deterministic 3D effects + SVG icons. Every effect is a pure function of time, so any frame can be rendered
// alone (parallel chunks give identical results).  Factory: (spec, kit) -> {obj, update(tau, t)}.
import { THREE, mat, rng, G } from './kit.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const back = x => 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2);
const flat = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1, side: THREE.DoubleSide });
// toon + emissive: reads as flat colour but still receives ink outlines
const inked = c => mat(c, null, { emissive: c, emissiveIntensity: .35 });
const mesh = (p, geo, m) => { const o = new THREE.Mesh(geo, m); p.add(o); return o; };

// A cloud puff = flat two-tone fill + dark back-face hull. All hulls draw first without depth writes and all fills
// draw over them, so overlapping puffs merge into one silhouette. Alpha .5 tells the ink pass "no lines here".
const HULL = new THREE.MeshBasicMaterial({ color: '#1b1613', side: THREE.BackSide, depthWrite: false });
const cloudMats = new Map();
function cloudMat(color) {
  if (!cloudMats.has(color)) cloudMats.set(color, new THREE.ShaderMaterial({ blending: THREE.NoBlending,
    uniforms: { lit: { value: new THREE.Color(color) }, shade: { value: new THREE.Color(color).multiplyScalar(.66) } },
    vertexShader: 'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 lit,shade;varying vec3 n;void main(){gl_FragColor=vec4(mix(shade,lit,step(-.12,dot(normalize(n),normalize(vec3(.35,.8,.3))))),.5);}' }));
  return cloudMats.get(color);
}
const BALL = new THREE.SphereGeometry(1, 20, 14);
function cloud(parent, color) {
  const g = G(), fill = new THREE.Mesh(BALL, cloudMat(color)), hull = new THREE.Mesh(BALL, HULL);
  hull.renderOrder = 1; fill.renderOrder = 2; fill.userData.noInk = hull.userData.noInk = true; g.add(hull, fill); parent.add(g);
  g.userData.size = r => { g.scale.setScalar(Math.max(.0001, r)); hull.scale.setScalar(1 + .011 / Math.max(.03, r)); g.visible = r > .004; };
  return g;
}

function puffs(spec, { color, n, rise, spread, size, life }) {
  const obj = G(), r = rng(spec.seed || 21);
  const P = Array.from({ length: n }, (_, i) => ({ m: cloud(obj, color), o: i / n, x: r() - .5, z: r() - .5, s: .8 + r() * .45, p: r() * 6 }));
  return { obj, update(tau) { for (const p of P) { const k = (tau / life + p.o) % 1, on = tau / life >= p.o || spec.prewarm;
    const grow = Math.min(1, .45 + k * 3) * (.55 + .9 * k) * (k > .78 ? (1 - k) / .22 : 1);
    p.m.position.set(p.x * spread * (.4 + k * 2) + Math.sin(tau * 1.7 + p.p) * .04 * k + k * k * (spec.drift ?? .18), k * rise, p.z * spread * (.4 + k * 2));
    p.m.userData.size(on ? size * p.s * grow : 0); } } };
}

export const FX = {
  smoke: s => puffs(s, { color: s.color || '#b9bec6', n: s.n || 26, rise: s.height || 2, spread: .22, size: s.size || .24, life: 2.4 }),
  sparks(spec) { // welding / drilling / cutting
    const obj = G(), r = rng(spec.seed || 17), geo = new THREE.TetrahedronGeometry(.018);
    const P = Array.from({ length: spec.n || 34 }, (_, i) => ({ m: mesh(obj, geo, flat(i % 3 ? '#ffd23f' : '#fff6c2')), a: r() * 6.283, up: r() * 1.6 - .2, v: .8 + r() * 1.5, o: r() }));
    const core = mesh(obj, new THREE.IcosahedronGeometry(.045, 0), flat('#ffffff'));
    return { obj, update(tau) { core.scale.setScalar(.7 + .6 * Math.abs(Math.sin(tau * 37))); for (const p of P) { const k = (tau * 2.2 + p.o) % 1, s = k * .45;
      p.m.position.set(Math.cos(p.a) * p.v * s, p.up * p.v * s - 2.4 * s * s, Math.sin(p.a) * p.v * s); p.m.scale.setScalar((1 - k) * (spec.size || 1.4)); p.m.rotation.set(k * 9, p.a, 0); } } };
  },
  dust(spec) {
    const obj = G(), r = rng(spec.seed || 4), n = spec.n || 11, s = spec.size || .14;
    const P = Array.from({ length: n }, (_, i) => ({ m: cloud(obj, spec.color || '#d9c7a3'), a: i / n * 6.283 + r() * .5, s: .7 + r() * .6 }));
    return { obj, update(tau) { const k = clamp(tau / .55); for (const p of P) { p.m.position.set(Math.cos(p.a) * k * .7, .07 + k * .14, Math.sin(p.a) * k * .7); p.m.userData.size(s * p.s * Math.sin(Math.PI * clamp(k * .9 + .1))); } } };
  },
  fire(spec) {
    const obj = G(), r = rng(spec.seed || 8), s = spec.size || 1;
    const F = Array.from({ length: spec.n || 9 }, (_, i) => { const c = ['#ff5a1f', '#ff9a1f', '#ffd23f'][i % 3];
      const m = mesh(obj, new THREE.ConeGeometry(.11 - (i % 3) * .022, .45 - (i % 3) * .07, 7), flat(c));
      return { m, x: (r() - .5) * .42, z: (r() - .5) * .3 + (i % 3) * .04, p: r() * 6 }; });
    return { obj, update(tau) { for (const f of F) { const k = 1 + .28 * Math.sin(tau * 13 + f.p) + .12 * Math.sin(tau * 23 + f.p * 2);
      f.m.scale.set(s, s * k, s); f.m.position.set(f.x * s, .2 * s * k, f.z * s); f.m.rotation.z = Math.sin(tau * 9 + f.p) * .12; } } };
  },
  burst(spec) { // cartoon explosion: flash star, toon puffs, flying shards
    const obj = G(), r = rng(spec.seed || 13), s = spec.size || 1;
    const star = mesh(obj, new THREE.IcosahedronGeometry(.5, 0), flat('#ffe27a', .95));
    const sg = new THREE.TetrahedronGeometry(.09);
    const dir = () => { const a = r() * 6.283, y = r() * .9; return new THREE.Vector3(Math.cos(a), y, Math.sin(a)); };
    const P = Array.from({ length: 16 }, (_, i) => ({ m: cloud(obj, ['#ff7a2f', '#ffb13b', '#8a8f98', '#c9ccd2'][i % 4]), d: dir(), s: .16 + r() * .2 }));
    const S = Array.from({ length: 14 }, () => ({ m: mesh(obj, sg, mat(spec.shard || '#7a5232')), d: dir(), v: 2 + r() * 2.5 }));
    return { obj, update(tau) { const k = clamp(tau / 1.1); star.visible = tau < .14; star.scale.setScalar(s * (.5 + tau * 9)); star.rotation.set(tau * 9, tau * 7, 0);
      for (const p of P) { p.m.position.copy(p.d).multiplyScalar(s * (.2 + (1 - Math.pow(1 - k, 3)) * 1.1)); p.m.userData.size(s * p.s * Math.max(0, Math.sin(Math.PI * clamp(k * .92 + .08)))); }
      for (const q of S) { q.m.visible = tau < 1.1; q.m.position.copy(q.d).multiplyScalar(s * q.v * tau); q.m.position.y -= 3.2 * tau * tau; q.m.rotation.set(tau * q.v * 3, tau * 5, 0); } } };
  },
  sparkle(spec) {
    const obj = G(), r = rng(spec.seed || 3), R = spec.radius || .45;
    const sh = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? .02 : .09; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
    const geo = new THREE.ShapeGeometry(sh);
    const S = Array.from({ length: spec.n || 7 }, () => ({ m: mesh(obj, geo, flat(spec.color || '#fff6b0')), x: (r() - .5) * 2 * R, y: r() * R, z: (r() - .5) * R, p: r() }));
    return { obj, update(tau, t, cam) { for (const s of S) { const k = (tau * 1.6 + s.p) % 1; s.m.position.set(s.x, s.y, s.z); s.m.scale.setScalar(Math.sin(Math.PI * k) * (spec.size || 1)); s.m.quaternion.copy(cam.quaternion); } } };
  },
  rain(spec) {
    const n = spec.n || 700, area = spec.area || 9, H = 7, r = rng(spec.seed || 31);
    const obj = new THREE.InstancedMesh(new THREE.BoxGeometry(.008, .42, .008), flat('#e8f4ff', .5), n), d = new THREE.Object3D();
    const P = Array.from({ length: n }, () => [(r() - .5) * area, r() * H, (r() - .5) * area, 7 + r() * 4]);
    obj.frustumCulled = false;
    return { obj, update(tau) { const wind = spec.wind ?? .12; P.forEach(([x, y, z, v], i) => { const yy = (((y - tau * v) % H) + H) % H; d.position.set(x + (H - yy) * wind, yy, z); d.rotation.z = wind; d.updateMatrix(); obj.setMatrixAt(i, d.matrix); }); obj.instanceMatrix.needsUpdate = true; } };
  },
  debris(spec) { // wind-blown bits / leaves streaming across the scene
    const obj = G(), r = rng(spec.seed || 41), W = spec.area || 10;
    const geo = new THREE.BoxGeometry(.09, .012, .05);
    const P = Array.from({ length: spec.n || 60 }, () => ({ m: mesh(obj, geo, mat(spec.color || '#8a7a4a')), x: r() * W, y: .1 + r() * 2.6, z: (r() - .5) * W * .6, v: 2.5 + r() * 3, p: r() * 6 }));
    return { obj, update(tau) { for (const p of P) { p.m.position.set(((p.x + tau * p.v) % W) - W / 2, p.y + Math.sin(tau * 5 + p.p) * .15, p.z); p.m.rotation.set(tau * p.v, tau * 3 + p.p, p.p); } } };
  },
  spinArrow(spec) { // curved arrow ring showing rotation; dir: 1 or -1
    const obj = G(), R = spec.radius || .4, dir = spec.dir || 1, s = G(), c = inked(spec.color || '#3fb6f2');
    mesh(s, new THREE.TorusGeometry(R, R * .075, 8, 48, 4.7), c);
    const a = dir > 0 ? 4.7 : 0, h = mesh(s, new THREE.ConeGeometry(R * .2, R * .42, 12), c);
    h.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); h.rotation.z = a + (dir > 0 ? 0 : Math.PI);
    s.rotation.x = -Math.PI / 2; obj.add(s); if (spec.tilt) obj.rotation.x = spec.tilt;
    return { obj, update(tau) { s.rotation.z = tau * (spec.speed || 3) * dir; obj.scale.setScalar(Math.max(.001, back(clamp(tau / .3)))); } };
  },
  forceArrow(spec) { // straight fat arrow that bobs along its direction
    const obj = G(), inner = G(), L = spec.length || .8, c = inked(spec.color || '#ffb21f');
    const sh = mesh(inner, new THREE.CylinderGeometry(.045, .045, L * .65, 12), c); sh.position.y = L * .325;
    const hd = mesh(inner, new THREE.ConeGeometry(.13, L * .35, 16), c); hd.position.y = L * .825;
    obj.add(inner); const d = new THREE.Vector3(...(spec.dir || [0, 1, 0])).normalize();
    obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    return { obj, update(tau) { inner.position.y = Math.sin(tau * 6) * .07; inner.scale.set(1, Math.max(.001, back(clamp(tau / .28))), 1); } };
  },
  blurDisc(spec) { // fast propeller / fan / wheel blur
    const obj = G(), R = spec.radius || .35, c = spec.color || '#ffd27a';
    const disc = mesh(obj, new THREE.CircleGeometry(R, 36), flat(c, .34)); disc.rotation.x = -Math.PI / 2;
    obj.rotation.x = spec.tilt || 0;
    const blades = G(); for (let i = 0; i < 3; i++) { const b = mesh(blades, new THREE.RingGeometry(R * .2, R * .96, 20, 1, i * 2.09, .42), flat(c, .4)); b.rotation.x = -Math.PI / 2; } blades.position.y = .002; obj.add(blades);
    return { obj, update(tau) { blades.rotation.y = tau * (spec.speed || 37) * (spec.dir || 1); } };
  },
  ripple(spec) {
    const obj = G(), R = spec.radius || .6;
    const rings = [0, 1, 2].map(() => { const m = mesh(obj, new THREE.RingGeometry(.9, 1, 48), flat(spec.color || '#eaf8ff', .8)); m.rotation.x = -Math.PI / 2; return m; });
    return { obj, update(tau) { rings.forEach((m, i) => { const k = (tau * .8 + i / 3) % 1; m.scale.setScalar(R * (.25 + k)); m.material.opacity = .8 * (1 - k); }); } };
  },
  beam(spec) { // light cone (abduction / spotlight)
    const h = spec.height || 4, obj = G();
    const m = mesh(obj, new THREE.CylinderGeometry(spec.top || .25, spec.radius || .9, h, 32, 1, true), flat(spec.color || '#d9ff7a', .28)); m.position.y = h / 2;
    return { obj, update(tau) { m.material.opacity = (.24 + .07 * Math.sin(tau * 11)) * clamp(tau / .25); } };
  },
};

const I = (body, vb = '0 0 100 100') => `<svg viewBox="${vb}" width="100%" height="100%" stroke="#1b1b1b" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" fill="none">${body}</svg>`;
export const ICONS = {
  anger: I('<g stroke="#e8392f" stroke-width="11"><path d="M38 12q4 22-26 26M62 12q-4 22 26 26M38 88q4-22-26-26M62 88q-4-22 26-26"/></g>'),
  question: I('<path d="M32 34c0-24 38-24 38 0 0 16-20 14-20 34" stroke="#f5a623" stroke-width="15"/><circle cx="50" cy="88" r="8" fill="#f5a623" stroke="none"/>'),
  exclaim: I('<path d="M50 12v50" stroke="#e8392f" stroke-width="17"/><circle cx="50" cy="86" r="9" fill="#e8392f" stroke="none"/>'),
  heart: I('<path d="M50 86C-8 46 18 8 50 34 82 8 108 46 50 86Z" fill="#e8392f"/>'),
  check: I('<path d="M14 54l24 24 48-54" stroke="#1b1b1b" stroke-width="24"/><path d="M14 54l24 24 48-54" stroke="#4fc34a" stroke-width="13"/>'),
  cross: I('<path d="M20 20l60 60M80 20L20 80" stroke="#1b1b1b" stroke-width="25"/><path d="M20 20l60 60M80 20L20 80" stroke="#e8392f" stroke-width="14"/>'),
  no: I('<circle cx="50" cy="50" r="42" stroke="#e8392f" stroke-width="11"/><path d="M21 21l58 58" stroke="#e8392f" stroke-width="11"/>'),
  star: I('<path d="M50 8l12 27 30 3-23 20 7 30-26-16-26 16 7-30L8 38l30-3z" fill="#ffc93c"/>'),
  clock: I('<circle cx="50" cy="50" r="38" fill="#fff"/><path d="M50 26v26l18 10"/>'),
  sun: I('<circle cx="50" cy="50" r="21" fill="#ffc93c"/><path d="M50 8v10M50 82v10M8 50h10M82 50h10M20 20l8 8M72 72l8 8M80 20l-8 8M28 72l-8 8"/>'),
  moon: I('<path d="M64 14a38 38 0 1 0 22 56 32 32 0 0 1-22-56Z" fill="#ffe27a"/>'),
  cloud: I('<path d="M28 72a18 18 0 0 1 2-36 24 24 0 0 1 45 4 16 16 0 0 1-2 32z" fill="#fff"/>'),
  drop: I('<path d="M50 10C30 40 22 52 22 64a28 28 0 0 0 56 0c0-12-8-24-28-54Z" fill="#5bbdf0"/>'),
  bolt: I('<path d="M56 8L22 56h24l-6 36 38-52H52z" fill="#ffc93c"/>'),
  house: I('<path d="M14 46L50 16l36 30v40H14z" fill="#e8b54a"/><path d="M40 86V60h20v26" fill="#8a4b34"/>'),
  phone: I('<rect x="30" y="10" width="40" height="80" rx="8" fill="#5bbdf0"/><path d="M44 80h12"/>'),
  food: I('<path d="M12 24q38-18 76 0L50 92z" fill="#ffd36b"/><circle cx="40" cy="38" r="7" fill="#c8442f"/><circle cx="60" cy="46" r="7" fill="#c8442f"/><circle cx="50" cy="66" r="6" fill="#c8442f"/>'),
  money: I('<rect x="8" y="28" width="84" height="44" rx="6" fill="#7fbf7a"/><circle cx="50" cy="50" r="12" fill="#f4e3b0"/>'),
  zzz: I('<path d="M12 46h28L12 82h28M52 16h34L52 56h34" stroke="#3f7fd9" stroke-width="10"/>'),
};
