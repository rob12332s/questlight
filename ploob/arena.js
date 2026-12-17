/* Things that happen in front of Ploob: spark bursts, the duel, the rune stones, the wisps. window.Arena(K, S, ctx) */
window.Arena = (K, S, X) => {
const { T, taper, sheet, tex, clamp, mix, smooth } = K, { sin, cos, PI, abs, min, max, random, pow, sqrt } = Math, hypot = K.hypot;
const V = (x, y, z) => new T.Vector3(x, y, z), root = new T.Group(); S.add(root); root.updateMatrix(); root.matrixAutoUpdate = false;
const show = (g, v) => { g.visible = g.matrixWorldAutoUpdate = v; };              // what is hidden is not even positioned
/* build something the first time it is wanted */
const lazy = f => { let v; return () => v ||= f(); };
const add = (g, m, par = root) => { const q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = true; par.add(q); return q; };
const out = x => { x = clamp(x); return 1 - pow(1 - x, 3); }, pop = x => { x = clamp(x); return x <= 0 ? 0 : 1 + 2.4 * pow(x - 1, 3) + 1.4 * pow(x - 1, 2); };

/* ---------- sparks ---------- */
const N = 520, sp = new Float32Array(N * 3).fill(-99), sc = new Float32Array(N * 3), ss = new Float32Array(N), sv = new Float32Array(N * 10); let si = 0, alive = 0;
const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); sg.setAttribute('color', new T.BufferAttribute(sc, 3)); sg.setAttribute('s', new T.BufferAttribute(ss, 1));
const sm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { px: { value: 800 } }, vertexShader: 'attribute float s;attribute vec3 color;varying vec3 c;uniform float px;void main(){c=color;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=s*px/-m.z*2.;}', fragmentShader: 'varying vec3 c;void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float d=length(p);float a=pow(max(0.,1.-d),2.)+.8*max(0.,1.-d)*pow(max(0.,1.-min(p.x,p.y)*7.),2.);gl_FragColor=vec4(c*a*1.5,1.);}' });
const pts = new T.Points(sg, sm); pts.frustumCulled = false; pts.renderOrder = 9; pts.visible = pts.matrixAutoUpdate = false; S.add(pts); const tc = new T.Color();
function burst(p, col, n = 40, sped = 2, grav = 2.2, size = .06, life = 1.1) { for (let i = 0; i < n; i++) { const k = si++ % N, a = random() * 2 * PI, u = random() * 2 - 1, q = sqrt(1 - u * u), w = sped * (.25 + random() * .9); sp[k * 3] = p.x; sp[k * 3 + 1] = p.y; sp[k * 3 + 2] = p.z; tc.set(Array.isArray(col) ? col[random() * col.length | 0] : col); const o = k * 10; if (!sv[o + 3]) alive++; sv[o] = cos(a) * q * w; sv[o + 1] = u * w + grav * .35; sv[o + 2] = sin(a) * q * w; sv[o + 3] = life * (.5 + random() * .7); sv[o + 4] = 0; sv[o + 5] = tc.r; sv[o + 6] = tc.g; sv[o + 7] = tc.b; sv[o + 8] = size * (.5 + random()); sv[o + 9] = grav; } }
function sparks(dt) {
  if (!alive) { pts.visible = false; return; }
  for (let k = 0, o = 0; k < N; k++, o += 10) { if (!sv[o + 3]) continue; sv[o + 4] += dt; if (sv[o + 4] > sv[o + 3]) { sv[o + 3] = 0; alive--; ss[k] = 0; sp[k * 3 + 1] = -99; continue; } sv[o + 1] -= sv[o + 9] * dt; for (let q = 0; q < 3; q++) { sv[o + q] *= 1 - dt * 1.1; sp[k * 3 + q] += sv[o + q] * dt; } const f = 1 - sv[o + 4] / sv[o + 3]; sc[k * 3] = sv[o + 5] * f; sc[k * 3 + 1] = sv[o + 6] * f; sc[k * 3 + 2] = sv[o + 7] * f; ss[k] = sv[o + 8]; }
  pts.visible = true; const a = sg.attributes; a.position.needsUpdate = a.color.needsUpdate = a.s.needsUpdate = true;
}
const shockM = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { k: { value: 1 }, c: { value: new T.Color(1, 1, 1) } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float k;uniform vec3 c;void main(){float d=length(v-.5)*2.;float r=abs(d-k)*9.;gl_FragColor=vec4(c*max(0.,1.-r)*(1.-k)*1.3,1.);}' });
const shocks = [0, 1].map(() => { const m = new T.Mesh(new T.PlaneGeometry(4.4, 4.4), shockM()); m.visible = false; m.renderOrder = 8; S.add(m); m.t = 9; return m; }); let shi = 0;
function shock(p, col, flat) { const m = shocks[shi++ % 2]; m.position.copy(p); m.rotation.x = flat ? -PI / 2 : 0; m.material.uniforms.c.value.set(col); m.t = 0; m.visible = true; }

/* ---------- rock ---------- */
const rockGeo = lazy(() => { let s = 31; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, D = []; for (let i = 0; i < 30; i++) { const a = r() * 2 * PI, u = r() * 2 - 1, q = sqrt(1 - u * u); D.push([cos(a) * q, u, sin(a) * q, .40 + r() * .13]); } const g = new T.IcosahedronGeometry(1, 22), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let m = .56; for (const d of D) { const q = x * d[0] + y * d[1] + z * d[2]; if (q > .05) m = min(m, d[3] / q); } p.setXYZ(i, x * m, y * m * .94, z * m); } g.computeVertexNormals(); return g; });
function Rock() {
  const hot = { value: 1 }, m = new T.MeshPhysicalMaterial({ color: 0x6b6169, roughness: .78, clearcoat: .15, envMapIntensity: .7 });
  m.onBeforeCompile = s => { s.uniforms.uHot = hot; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;uniform float uHot;' + K.NOISE).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.55+.9*vn(vO*9.)*vn(vO*23.)+.25*vn(vO*60.);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{vec3 q=vO*4.2+vn(vO*9.)*.5;float e=abs(vn(q)-.5);float l=smoothstep(.030,.0,e)+.35*smoothstep(.09,.0,e);totalEmissiveRadiance+=vec3(1.,.26,.04)*l*uHot*2.6;}'); };
  const g = new T.Group(); add(rockGeo(), m, g); return { g, hot, type: 'rock', set() {} };
}
/* ---------- tentacle ---------- */
function Tentacle() {
  const SG = 40, RG = 14, n = (SG + 1) * (RG + 1), P = new Float32Array(n * 3), Q = new Float32Array(n * 3), C = new Float32Array(n * 3), O = new Float32Array(n * 2), ix = [], geo = new T.BufferGeometry();
  for (let i = 0; i <= SG; i++) for (let j = 0; j <= RG; j++) { const k = i * (RG + 1) + j, t = i / SG, inner = max(0, cos(j / RG * 2 * PI)); C[k * 3] = mix(.55, 1, t); C[k * 3 + 1] = mix(.5, .9, t); C[k * 3 + 2] = mix(.6, 1, t); O[k * 2] = smooth(.35, .9, inner) * .55; O[k * 2 + 1] = 0; if (i < SG && j < RG) { const b = k + RG + 1; ix.push(k, b, k + 1, k + 1, b, b + 1); } }
  geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(Q, 3)); geo.setAttribute('color', new T.BufferAttribute(C, 3)); geo.setAttribute('tone', new T.BufferAttribute(O, 2)); const iA = new T.BufferAttribute(new Uint16Array(ix), 1), iB = new T.BufferAttribute(new Uint16Array(ix.map((_, i) => ix[i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i])), 1); geo.setIndex(iA);
  const g = new T.Group(), m = add(geo, X.skin(), g); m.frustumCulled = false;
  const CN = 13, cups = new T.InstancedMesh(new T.TorusGeometry(.05, .021, 8, 16), new T.MeshPhysicalMaterial({ color: 0xf0a2a8, roughness: .35, clearcoat: .6 }), CN); cups.frustumCulled = false; g.add(cups); const M = new T.Object3D();
  return { g, type: 'tentacle', set({ curl = 3.6, sway = 0, sq = 1, dir = 1, t = 0 }) {
    geo.setIndex(dir > 0 ? iB : iA); let x = 0, y = -.58, a = 0; const ds = 1.62 / SG; let c = 0;
    for (let i = 0; i <= SG; i++) {
      const s = i / SG; a = dir * (sway * s * 1.5 + curl * pow(s, 2.4)) + .22 * sin(t * 4.2 + s * 5) * s; if (i) { x += sin(a) * ds; y += cos(a) * ds; }
      const r = mix(.185, .032, pow(s, .85)) * (i === SG ? .2 : 1), nx = cos(a) * dir, ny = -sin(a) * dir, Y = -.58 + (y + .58) * sq, wd = 1 + (1 - sq) * 1.1;
      for (let j = 0; j <= RG; j++) { const h = j / RG * 2 * PI, u = cos(h), v = sin(h), k = (i * (RG + 1) + j) * 3; P[k] = (x + nx * u * r) * wd; P[k + 1] = Y + ny * u * r * mix(.5, 1, sq); P[k + 2] = v * r * wd; Q[k] = nx * u; Q[k + 1] = ny * u; Q[k + 2] = v; }
      if (i > 5 && i % 2 === 0 && c < CN && i < 33) { M.position.set((x + nx * r * .96) * wd, Y + ny * r * .96 * sq, 0); M.rotation.set(0, 0, 0); M.lookAt(M.position.x + nx, M.position.y + ny, 0); M.scale.setScalar(r * 5.4); M.updateMatrix(); cups.setMatrixAt(c++, M.matrix); }
    } for (; c < CN; c++) cups.setMatrixAt(c, M.matrix); cups.instanceMatrix.needsUpdate = geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
  } };
}
/* ---------- paper: six strips that behave as one sheet until something goes wrong ---------- */
const parch = lazy(() => tex(768, 960, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 100, w / 2, h / 2, 640); g.addColorStop(0, '#f6e6c0'); g.addColorStop(.75, '#e3c891'); g.addColorStop(1, '#a3733c'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = '#4a1c12'; c.lineCap = 'round'; c.lineWidth = 5; c.strokeRect(44, 44, w - 88, h - 88); c.save(); c.translate(w / 2, 250); for (const r of [120, 98]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); } c.scale(17, 17); c.lineWidth = .7; K.hall.glyph(c, 12); c.restore(); for (let y = 0; y < 8; y++) for (let x = 0; x < 11; x++) { c.save(); c.translate(118 + x * 53, 450 + y * 54); c.scale(3.6, 3.6); c.lineWidth = .9; K.hall.glyph(c, y * 17 + x * 5 + 4); c.restore(); } c.fillStyle = '#9c1230'; c.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI, r = 46 + 5 * sin(i * 2.7); c.lineTo(w - 150 + cos(a) * r, h - 130 + sin(a) * r); } c.fill(); }));
function Paper() {
  const NS = 6, A = 5, B = 26, nv = (A + 1) * (B + 1), n = NS * nv, P = new Float32Array(n * 3), Q = new Float32Array(n * 3), UV = new Float32Array(n * 2), ix = [], geo = new T.BufferGeometry();
  for (let s = 0; s < NS; s++) for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const k = s * nv + j * (A + 1) + i; UV[k * 2] = (s + i / A) / NS; UV[k * 2 + 1] = 1 - j / B; if (i < A && j < B) { const b = k + A + 1; ix.push(k, b, k + 1, b, b + 1, k + 1); } }
  geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(Q, 3)); geo.setAttribute('uv', new T.BufferAttribute(UV, 2)); geo.setIndex(ix);
  const g = new T.Group(), mat = new T.MeshStandardMaterial({ map: parch(), roughness: .75, side: T.DoubleSide, emissive: 0xffe0a0, emissiveMap: parch(), emissiveIntensity: .10 }), m = add(geo, mat, g); m.frustumCulled = false;
  return { g, type: 'paper', mat, set({ wrap = 0, shred = 0, t = 0, r = .52 }) {
    for (let i = 0; i < n; i++) {
      const s = i / nv | 0, o = s - 2.5, f = shred, u = UV[i * 2], v = UV[i * 2 + 1]; let x = (u - .5) * 1.06, y = (v - .5) * 1.34, z = .07 * sin(x * 4 + t * 3) + .05 * sin(y * 5 - t * 2.4) + .22 * pow(abs(y) / .67, 4) * .5;
      if (wrap > 0) { const lo = (u - .5) * 2 * PI * 1.02, la = (v - .5) * PI * .98, R = r + .045 + .035 * sin(lo * 7 + la * 5) * sin(la * 9), w = smooth(0, 1, clamp(wrap * 1.5 - abs(u - .5) * .9)); x = mix(x, sin(lo) * cos(la) * R, w); y = mix(y, sin(la) * R, w); z = mix(z, cos(lo) * cos(la) * R, w); }
      if (f > 0) { const cy = cos(f * (2 + s) + s), sy = sin(f * (2 + s) + s), yy = y, zz = z; x = x + o * f * .34 + sin(v * 9 + s) * .05 * f; y = mix(y, yy * cy - zz * sy, min(1, f)) - f * f * (.9 + (s % 3) * .25) + f * .35; z = mix(z, yy * sy + zz * cy, min(1, f)) + f * (s % 2 ? .5 : -.1); }
      P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; }
    Q.fill(0); for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, ux = P[c] - P[b], uy = P[c + 1] - P[b + 1], uz = P[c + 2] - P[b + 2], vx = P[a] - P[b], vy = P[a + 1] - P[b + 1], vz = P[a + 2] - P[b + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; Q[a] += x; Q[a + 1] += y; Q[a + 2] += z; Q[b] += x; Q[b + 1] += y; Q[b + 2] += z; Q[c] += x; Q[c + 1] += y; Q[c + 2] += z; }
    for (let i = 0; i < n * 3; i += 3) { const l = hypot(Q[i], Q[i + 1], Q[i + 2]) || 1; Q[i] /= l; Q[i + 1] /= l; Q[i + 2] /= l; }
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
  } };
}

/* ---------- the duel ---------- */
const mkDuel = lazy(() => {
  const g = new T.Group(); root.add(g); show(g, false); const Z = 2.15, Y0 = 1.02, XX = 1.06, MK = { rock: Rock, paper: Paper, tentacle: Tentacle }, COL = { rock: 0xff5a1a, paper: 0xffe1a0, tentacle: 0x39f0cc };
  const side = [-1, 1].map(s => { const o = {}; for (const k in MK) { const q = MK[k](); show(q.g, false); g.add(q.g); q.set({}); o[k] = q; }
    const orb = add(new T.SphereGeometry(.40, 40, 28), new T.MeshPhysicalMaterial({ color: s < 0 ? 0x2a0410 : 0x031c19, roughness: .06, clearcoat: 1, envMapIntensity: 1.6, emissive: s < 0 ? 0xff2d55 : 0x1fe0b8, emissiveIntensity: .35 }), g); orb.visible = false;
    const pad = add(new T.PlaneGeometry(1.5, 1.5), new T.MeshBasicMaterial({ map: K.hall.ringM.map, color: s < 0 ? 0xff3d63 : 0x2fe6c2, transparent: true, blending: T.AdditiveBlending, depthWrite: false }), g); pad.rotation.x = -PI / 2 + .25; pad.position.set(s * XX, Y0 - .72, Z); return { s, o, orb, pad }; });
  let ph = 'off', c = 0, A = null, B = null, win = 0, hit = null, done = false, bob = 9;
  const hide = () => side.forEach(d => { for (const k in d.o) show(d.o[k].g, false); });
  const api = { g,
    fast: () => ph === 'clash' || bob < .4, on: () => ph !== 'off',
    show(on) { show(g, on); ph = on ? 'orbs' : 'off'; hide(); side.forEach(d => d.orb.visible = on); c = 0; },
    orbs() { ph = 'orbs'; hide(); side.forEach(d => { d.orb.visible = true; }); c = 0; }, count() { bob = 0; },
    reveal(a, b, w, onHit) { hide(); side.forEach(d => d.orb.visible = false); A = side[0].o[a]; B = side[1].o[b]; win = w; hit = onHit; done = false; show(A.g, true); show(B.g, true); ph = 'clash'; c = 0; for (const d of side) burst(V(d.s * XX, Y0, Z), [COL[d.s < 0 ? a : b], 0xffffff], 34, 2.4, 1.4, .07, .8); },
    update(t, dt) {
      if (ph === 'off') return; c += dt; bob += dt; side.forEach(d => d.pad.rotation.z = d.s * t * .5);
      if (ph === 'orbs') { const b = bob < .38 ? sin(bob / .38 * PI) : 0; side.forEach(d => { const s = pop(c * 2.4); d.orb.position.set(d.s * XX, Y0 + .06 * sin(t * 2 + d.s) + b * .42, Z); d.orb.scale.set(s * (1 - b * .08), s * (1 + b * .14), s); d.orb.material.emissiveIntensity = .06 + b * .5; }); return; }
      const k = c - .62, pp = pop(c * 2.6), end = 1 - smooth(2.5, 2.85, k), put = (o, x, y, s = 1, ry = 0, rz = 0, z = Z) => { o.g.position.set(x, y, z); o.g.scale.setScalar(max(.0001, s * pp * end)); o.g.rotation.set(0, ry, rz); };
      const idle = (o, s) => { if (o.hot) o.hot.value = 1 + .35 * sin(t * 5); o.set({ t, dir: -s }); put(o, s * XX, Y0 + .05 * sin(t * 3 + s), 1, o.type === 'rock' ? t * .6 : o.type === 'paper' ? -s * .25 : 0); };
      const bang = (x, y, z, col, flat) => { if (done) return; done = true; const p = V(x, y, z); shock(p, col, flat); hit?.(p); };
      if (k < 0) { idle(A, -1); idle(B, 1); return; }
      if (!win) { const q = k < .30 ? out(k / .30) * .68 : .68 - .52 * out((k - .30) / .5); for (const [o, s] of [[A, -1], [B, 1]]) { o.set({ t, dir: -s, sway: k < .5 ? .7 : 0 }); put(o, s * (XX - q), Y0 + .04 * sin(t * 9 + s), 1, o.type === 'paper' ? -s * .3 : s * k * 2, s * (k < .3 ? -.25 * q : .18 * sin(t * 12) * (1 - smooth(.3, 1.2, k)))); } if (k > .27) { bang(0, Y0, Z + .2, 0xffffff); } return; }
      const W = win > 0 ? A : B, Lo = win > 0 ? B : A, s = win > 0 ? -1 : 1, X1 = s * XX, X2 = -s * XX;
      if (W.type === 'rock') {
        const a = out(k / .34), d = clamp((k - .46) / .13), bn = k > .59 ? .22 * abs(sin((k - .59) * 8)) * Math.exp(-(k - .59) * 4) : 0; put(W, mix(X1, X2, a), k < .46 ? mix(Y0, 2.62, a) : mix(2.62, .78, d * d) + bn, 1 + .15 * a, t * .8 + a * 2, a * s * -2.2); W.hot.value = 1 + a * 1.6;
        const q = smooth(.50, .60, k); Lo.set({ t: t * (q ? 3 : 1), dir: s, curl: mix(3.6, 1.2, q), sway: mix(k > .2 ? -.5 * smooth(.1, .4, k) : 0, 1.2, q), sq: mix(1, .20 + .05 * sin(t * 18) * Math.exp(-(k - .6) * 2), q) }); put(Lo, X2, Y0 - .10 * q, 1, 0, 0, Z - .02); if (d >= 1) { if (!done) { burst(V(X2, .55, Z + .3), [0xff7a2a, 0x9a8a80, 0xffc56b], 80, 4, 5, .08, 1.1); } bang(X2, .42, Z, 0xff7a2a, true); }
      } else if (W.type === 'tentacle') {
        const a = out(k / .3), l1 = sin(clamp((k - .28) / .24) * PI), l2 = sin(clamp((k - .54) / .26) * PI), l = max(l1, l2); W.set({ t, dir: -s, curl: mix(3.6, -.9, l), sway: mix(-.25 * a, 1.25, l) }); put(W, mix(X1, X2 + s * 1.05, a), Y0 + .02, 1.12, 0, s * .12 * l);
        const f = .22 * smooth(.38, .44, k) + (k > .64 ? (k - .64) * 1.0 : 0); Lo.set({ t: t + f * 2, shred: f }); put(Lo, X2 - s * .05 * l1, Y0, 1, s * .25 * (1 - f)); if (k > .40 && k - dt <= .40) { burst(V(X2, Y0 + .2, Z + .2), [0xffe1a0, 0xd9b36c], 26, 2.4, 2, .05, .7); X.sfx?.('rip'); } if (k > .66) { if (!done) burst(V(X2, Y0, Z + .2), [0xffe1a0, 0x39f0cc, 0xd9b36c], 80, 3.4, 2.4, .07, 1.2); bang(X2, Y0, Z, 0x39f0cc); }
      } else {
        const a = out(k / .34), w = smooth(.26, .62, k), z = smooth(.66, .80, k), dr = k > 1.05 ? pow(k - 1.05, 2) * 3 : 0, y = max(.68, mix(Y0, Y0 + .18, w) - dr), sc2 = 1 - .30 * z; W.set({ t, wrap: w }); put(W, mix(X1, X2, a), (k < .34 ? mix(Y0, Y0 + .10, a) + sin(a * PI) * .7 : y), sc2, mix(-s * .25, w * 2.2, w) + z * 3 * out((k - .66) / .9)); W.mat.emissiveIntensity = .1 + .35 * w * (1 - z);
        Lo.hot.value = (1 - w) * 1.2; put(Lo, X2, y, sc2 * mix(1, .88, w), t * .6); if (k > .70) { if (!done) burst(V(X2, Y0 + .1, Z + .3), [0xd9a860, 0xffe1a0, 0x8a7a70], 54, 3.4, 1, .055, 1.2); bang(X2, Y0 + .1, Z, 0xffe1a0); }
      }
    },
  }; return api;
}), D = { v: null };
const getD = () => D.v ||= mkDuel(), duel = { show(on) { if (on || D.v) getD().show(on); }, orbs() { getD().orbs(); }, count() { getD().count(); }, reveal(...a) { getD().reveal(...a); }, update(t, dt) { D.v?.update(t, dt); } };

/* ---------- four rune stones ---------- */
const RC = [0xff3158, 0x2fe6c2, 0xffb43c, 0x7d7bff], mkRunes = lazy(() => {
  const g = new T.Group(); root.add(g); show(g, false); const PZ = [[-1.62, 2.75], [1.62, 2.75], [-1.75, 1.15], [1.75, 1.15]]; let on = 0, goal = 0;
  const slab = rockGeo().clone().scale(.92, 1.14, .40); slab.computeVertexNormals();
  const st = PZ.map(([x, y], i) => { const q = new T.Group(); g.add(q); q.position.set(x, y, 1.0); const m = add(slab, new T.MeshPhysicalMaterial({ color: 0x5c545d, roughness: .7, clearcoat: .3, emissive: RC[i], emissiveIntensity: .02 }), q); m.rotation.z = i * 1.3;
    const tx = tex(256, 256, c => { c.translate(128, 128); c.strokeStyle = '#fff'; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 15; c.beginPath(); if (i === 0) { c.moveTo(-50, 74); c.lineTo(-50, -74); c.lineTo(48, -18); c.lineTo(-50, 22); } if (i === 1) { c.arc(0, -22, 42, 0, 7); c.moveTo(0, 20); c.lineTo(0, 82); c.moveTo(-34, 54); c.lineTo(34, 54); } if (i === 2) { c.moveTo(0, -80); c.lineTo(62, 46); c.lineTo(-62, 46); c.closePath(); c.moveTo(0, -18); c.lineTo(0, 84); } if (i === 3) { c.moveTo(-56, -70); c.lineTo(56, 70); c.moveTo(56, -70); c.lineTo(-56, 70); c.moveTo(-66, 0); c.lineTo(66, 0); } c.shadowColor = '#fff'; c.shadowBlur = 10; c.stroke(); }, false);
    const r = add(new T.PlaneGeometry(.60, .60), new T.MeshBasicMaterial({ map: tx, color: RC[i], transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }), q); r.position.z = .225; r.renderOrder = 5; return { q, m, r, lit: 0, x, y, c: new T.Color(RC[i]) }; });
  const beam = add(new T.CylinderGeometry(.018, .018, 1, 8, 1, true), new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), g); beam.visible = false; beam.castShadow = false; let bt = 0, bi = 0; const a = V(), b = V(), up = V(0, 1, 0);
  const d = V(); return { g, st, show(v) { goal = v ? 1 : 0; if (v) show(g, true); }, light(i, secs, cast) { st[i].lit = 1; st[i].hold = secs; if (cast) { bt = .28; bi = i; } burst(V(st[i].x, st[i].y, 1.35), RC[i], 16, 1.6, .5, .06, .7); }, pick(ray) { if (!g.visible) return -1; const h = ray.intersectObjects(st.map(s => s.q), true)[0]; return h ? st.findIndex(s => { let o = h.object; while (o) { if (o === s.q) return true; o = o.parent; } return false; }) : -1; }, fail() { st.forEach(s => { s.lit = 1; s.hold = .5; }); },
    update(t, dt, orb) { on += (goal - on) * min(1, dt * 5); if (!goal && on < .02) { show(g, false); return; } if (!g.visible) return; st.forEach((s, i) => { if (s.hold > 0) s.hold -= dt; else s.lit *= 1 - min(1, dt * 7); s.q.position.set(s.x * (2 - on), s.y + .07 * sin(t * 1.3 + i * 1.7), 1.0 + s.lit * .25); s.q.scale.setScalar(max(.001, on * (1 + s.lit * .14))); s.q.rotation.set(.04 * sin(t + i), -s.x * .16 + .06 * sin(t * .8 + i), 0); s.m.material.emissiveIntensity = .03 + s.lit * .30; s.r.material.color.copy(s.c).multiplyScalar(.55 + s.lit * 3.4); });
      bt -= dt; beam.visible = bt > 0; if (bt > 0) { orb(a); b.copy(st[bi].q.position); d.copy(b).sub(a); const l = d.length(); beam.position.copy(a).addScaledVector(d, .5); beam.quaternion.setFromUnitVectors(up, d.normalize()); beam.scale.set(1, l, 1); beam.material.color.copy(st[bi].c).multiplyScalar(5); } } };
}), Q = { v: null };
const getQ = () => Q.v ||= mkRunes(), runes = { show(v) { if (v || Q.v) getQ().show(v); }, light(...a) { getQ().light(...a); }, pick: r => Q.v ? Q.v.pick(r) : -1, fail() { getQ().fail(); }, update(t, dt, orb) { if (Q.v?.g.visible) Q.v.update(t, dt, orb); } };

/* ---------- wisps to catch ---------- */
const ghost = (body, glow, kind) => tex(256, 256, c => { let g = c.createRadialGradient(128, 128, 20, 128, 128, 126); g.addColorStop(0, glow + 'cc'); g.addColorStop(.45, glow + '44'); g.addColorStop(1, glow + '00'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  if (kind === 'skull') { c.fillStyle = body; c.beginPath(); c.arc(0, -10, 50, 0, 7); c.fill(); c.beginPath(); c.roundRect(-28, 22, 56, 36, 9); c.fill(); c.fillStyle = '#2b0209'; c.beginPath(); c.ellipse(-20, -6, 15, 18, .25, 0, 7); c.ellipse(20, -6, 15, 18, -.25, 0, 7); c.fill(); c.beginPath(); c.moveTo(0, 12); c.lineTo(-7, 26); c.lineTo(7, 26); c.fill(); for (const x of [-14, 0, 14]) c.fillRect(x - 2, 38, 4, 20); c.fillStyle = '#ff5b5b'; c.beginPath(); c.arc(-19, -4, 5, 0, 7); c.arc(19, -4, 5, 0, 7); c.fill(); return; }
  c.fillStyle = body; c.beginPath(); c.moveTo(-46, 10); c.bezierCurveTo(-48, -60, 48, -60, 46, 10); c.bezierCurveTo(46, 44, 34, 52, 26, 74); c.bezierCurveTo(18, 52, 8, 60, 2, 92); c.bezierCurveTo(-6, 58, -16, 54, -24, 72); c.bezierCurveTo(-34, 50, -46, 44, -46, 10); c.fill(); c.fillStyle = '#14212a'; c.beginPath(); c.ellipse(-16, -4, 10, 14, 0, 0, 7); c.ellipse(18, -4, 10, 14, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(1, 22, 8, 6, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-13, -9, 4, 0, 7); c.arc(21, -9, 4, 0, 7); c.fill();
  if (kind === 'gold') { c.fillStyle = '#fff2b8'; c.beginPath(); c.moveTo(-30, -46); c.lineTo(-36, -82); c.lineTo(-14, -62); c.lineTo(0, -90); c.lineTo(14, -62); c.lineTo(36, -82); c.lineTo(30, -46); c.fill(); } });
const wisps = (() => {
  const TY = { wisp: [lazy(() => ghost('#c9fff0', '#2fe6c2', 'wisp')), 0x2fe6c2, 1], gold: [lazy(() => ghost('#ffe9a0', '#ffb43c', 'gold')), 0xffc24d, 5], skull: [lazy(() => ghost('#ffd9cf', '#ff2d4a', 'skull')), 0xff3158, -3] }; const mats = {}, dress = lazy(() => { for (const k in TY) mats[k] = new T.SpriteMaterial({ map: TY[k][0](), transparent: true, depthWrite: false, depthTest: false, toneMapped: false, color: new T.Color(1.25, 1.25, 1.25) }); return mats; }), G = new T.Group(); show(G, false); G.matrixAutoUpdate = false; S.add(G);
  const P = Array.from({ length: 18 }, () => { const s = new T.Sprite(); s.visible = false; s.renderOrder = 10; G.add(s); return { s, on: false }; }); let go = false, next = 0, el = 0, B = null;
  return { dress, sprite: P[0].s, on: () => go, start(bounds) { dress(); show(G, true); go = true; el = 0; next = 0; B = bounds; P.forEach(p => { p.on = false; p.s.visible = false; }); }, stop() { go = false; show(G, false); P.forEach(p => { if (p.on) burst(p.s.position, 0x2fe6c2, 8, 1.2, 0, .05, .6); p.on = false; p.s.visible = false; }); }, list: P,
    hit(px, py, scr, R) { let best = null, bd = R; for (const p of P) if (p.on) { const q = scr(p.s.position), d = hypot(q.x - px, q.y - py); if (d < bd) { bd = d; best = p; } } if (!best) return null; best.on = false; best.s.visible = false; burst(best.s.position, [TY[best.k][1], 0xffffff], best.k === 'gold' ? 60 : 26, 2.6, .6, .07, .9); return { kind: best.k, value: TY[best.k][2], at: scr(best.s.position) }; },
    update(t, dt) { if (!go) return; el += dt; next -= dt; const b = B(), w = b.x1 - b.x0, h = b.y1 - b.y0, u = min(w, h); if (next < 0) { next = max(.26, .78 - el * .020); const p = P.find(p => !p.on); if (p) { const r = random(), sd = random() < .5 ? -1 : 1; p.k = r < .09 ? 'gold' : r < .30 + min(.1, el * .004) ? 'skull' : 'wisp'; p.on = true; p.s.material = mats[p.k]; p.x = sd < 0 ? b.x0 - .3 : b.x1 + .3; p.y = b.y0 + h * (.12 + random() * .76); p.v = -sd * w * (p.k === 'gold' ? .46 : .20 + random() * .13 + el * .005); p.a = h * (.05 + random() * .12); p.p = random() * 7; p.f = 1.4 + random() * 2; p.z = clamp(u * (p.k === 'gold' ? .17 : .20), .34, .95); p.s.visible = true; } } for (const p of P) if (p.on) { p.x += p.v * dt; const y = p.y + sin(t * p.f + p.p) * p.a; p.s.position.set(p.x, y, 1.9); const q = p.z * (1 + .07 * sin(t * 6 + p.p)); p.s.scale.set(q, q, 1); p.s.material.rotation = 0; if (random() < dt * 9) burst(p.s.position, TY[p.k][1], 1, .25, -.2, .05, .7); if (p.x < b.x0 - .6 || p.x > b.x1 + .6) { p.on = false; p.s.visible = false; } } } };
})();

return { duel, runes, wisps, burst, shock, sm,
  busy: () => !!(D.v?.on() || Q.v?.g.visible || wisps.on() || alive), fast: () => !!D.v?.fast(),
  prepare: () => [() => { getD(); }, () => { getQ(); }, () => { const m = wisps.dress(); wisps.sprite.material = m.wisp; }], textures: () => [parch(), ...getQ().st.map(s => s.r.material.map), ...Object.values(wisps.dress()).map(m => m.map)],
  update(t, dt, px) { sm.uniforms.px.value = px; sparks(dt); for (const m of shocks) if (m.visible) { m.t += dt; m.material.uniforms.k.value = min(1, m.t / .7); if (m.t > .7) m.visible = false; } duel.update(t, dt); runes.update(t, dt, X.orb); wisps.update(t, dt); } };
};
