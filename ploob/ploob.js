/* Chancellor Ploob: the 3D character. Exposes window.Ploob.mount(canvas, opts) */
(() => {
const T = window.THREE;
if (!T) { window.Ploob = null; return; }
const { sin, cos, PI, abs, min, max, sqrt, exp, pow } = Math, hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c);   // Math.hypot is many times slower
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------- sculpting: distance fields turned into smooth meshes ---------- */
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  x -= cx; y -= cy; z -= cz;
  const k0 = hypot(x / rx, y / ry, z / rz), k1 = hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return k1 < 1e-9 ? -min(rx, ry, rz) : k0 * (k0 - 1) / k1;
};
const cap = (x, y, z, a, b, ra, rb) => {
  const px = x - a[0], py = y - a[1], pz = z - a[2], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
  return hypot(px - bx * h, py - by * h, pz - bz * h) - mix(ra, rb, h);
};

function mesher(sdf, lo, hi, step, paint, tone) {           // naive surface nets
  const nx = Math.ceil((hi[0] - lo[0]) / step) + 1, ny = Math.ceil((hi[1] - lo[1]) / step) + 1, nz = Math.ceil((hi[2] - lo[2]) / step) + 1, nxy = nx * ny;
  const f = new Float32Array(nxy * nz), id = new Int32Array(nxy * nz).fill(-1), at = (i, j, k) => i + nx * j + nxy * k;
  // one look at the middle of every 4x4x4 block first: blocks well clear of the surface are never sampled
  const bx = (nx + 3) >> 2, by = (ny + 3) >> 2, bz = (nz + 3) >> 2, far = new Uint8Array(bx * by * bz), clear = step * 5.6, fb = (i, j, k) => far[(i >> 2) + bx * ((j >> 2) + by * (k >> 2))];
  for (let k = 0, b = 0; k < bz; k++) for (let j = 0; j < by; j++) for (let i = 0; i < bx; i++, b++) {
    const d = sdf(lo[0] + (i * 4 + 1.5) * step, lo[1] + (j * 4 + 1.5) * step, lo[2] + (k * 4 + 1.5) * step), i1 = min(nx, i * 4 + 4), j1 = min(ny, j * 4 + 4), k1 = min(nz, k * 4 + 4), off = abs(d) > clear, s = d < 0 ? -1 : 1; far[b] = off;
    for (let z = k * 4; z < k1; z++) for (let y = j * 4; y < j1; y++) for (let x = i * 4; x < i1; x++) f[at(x, y, z)] = off ? s : sdf(lo[0] + x * step, lo[1] + y * step, lo[2] + z * step);
  }
  const pos = [], idx = [], c = new Float64Array(8);
  const E = [0,1, 0,2, 0,4, 1,3, 1,5, 2,3, 2,6, 3,7, 4,5, 4,6, 5,7, 6,7];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    if (fb(i, j, k)) { i |= 3; continue; }
    const o = at(i, j, k); let m = 0;
    for (let q = 0; q < 8; q++) { c[q] = f[o + (q & 1) + (q >> 1 & 1) * nx + (q >> 2) * nxy]; if (c[q] < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0;
    for (let e = 0; e < 24; e += 2) { const a = E[e], b = E[e + 1]; if ((m >> a & 1) !== (m >> b & 1)) {
      const t = c[a] / (c[a] - c[b]); n++;
      x += mix(a & 1, b & 1, t); y += mix(a >> 1 & 1, b >> 1 & 1, t); z += mix(a >> 2, b >> 2, t);
    } }
    id[o] = pos.length / 3;
    pos.push(lo[0] + (i + x / n) * step, lo[1] + (j + y / n) * step, lo[2] + (k + z / n) * step);
  }
  const quad = (a, b, c, d, flip) => flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c);
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    if (fb(i, j, k)) { i |= 3; continue; }
    const s = f[at(i, j, k)] < 0;
    if (s !== f[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j - 1, k)], id[at(i, j, k)], !s);
    if (s !== f[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k - 1)], id[at(i, j, k)], !s);
    if (s !== f[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i - 1, j, k)], id[at(i, j, k)], !s);
  }
  const P = new Float32Array(pos), N = new Float32Array(P.length), C = new Float32Array(P.length), O = new Float32Array(P.length / 3 * 2), e = step * .5;
  for (let v = 0; v < P.length; v += 3) {
    let x = P[v], y = P[v + 1], z = P[v + 2], gx, gy, gz, l;
    for (let r = 0; r < 2; r++) {
      const d = r ? 0 : sdf(x, y, z);
      gx = sdf(x + e, y, z) - sdf(x - e, y, z); gy = sdf(x, y + e, z) - sdf(x, y - e, z); gz = sdf(x, y, z + e) - sdf(x, y, z - e);
      l = hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
      if (r === 0) { x -= gx * d * .8; y -= gy * d * .8; z -= gz * d * .8; }
    }
    P[v] = x; P[v + 1] = y; P[v + 2] = z; N[v] = gx; N[v + 1] = gy; N[v + 2] = gz;
    if (tone) { const q = tone(x, y, z); O[v / 3 * 2] = q[0]; O[v / 3 * 2 + 1] = q[1]; }
    const c = paint ? paint(x, y, z) : [1, 1, 1]; C[v] = c[0]; C[v + 1] = c[1]; C[v + 2] = c[2];
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3));
  g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('tone', new T.BufferAttribute(O, 2)); g.setIndex(idx);
  return g;
}

/* a tube whose radius changes along its length, with round ends */
function taper(points, rad, seg = 48, ring = 14, paint, tone) {
  const cv = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), fr = cv.computeFrenetFrames(seg, false);
  const p = [], n = [], c = [], to = [], ix = [], v = new T.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, o = cv.getPointAt(t), r = rad(t);
    for (let j = 0; j <= ring; j++) {
      const a = j / ring * 2 * PI;
      v.set(0, 0, 0).addScaledVector(fr.normals[i], cos(a)).addScaledVector(fr.binormals[i], sin(a));
      p.push(o.x + v.x * r, o.y + v.y * r, o.z + v.z * r); n.push(v.x, v.y, v.z);
      const q = paint ? paint(t) : [1, 1, 1]; c.push(...q); to.push(...(tone ? tone(t) : [0, 0]));
      if (i < seg && j < ring) { const A = i * (ring + 1) + j, B = A + ring + 1; ix.push(A, A + 1, B, A + 1, B + 1, B); }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('tone', new T.Float32BufferAttribute(to, 2)); g.setIndex(ix);
  return g;
}
/* a sheet from a function of (u,v) */
function sheet(fn, nu, nv, u0 = 0, u1 = 1, v0 = 0, v1 = 1) {
  const p = [], uv = [], ix = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = mix(u0, u1, i / nu), v = mix(v0, v1, j / nv); p.push(...fn(u, v)); uv.push(u, v);
    if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ix); g.computeVertexNormals(); return g;
}
const tex = (w, h, draw, srgb = true) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
};
/* join still meshes that share a material into one, so each costs one draw instead of many */
function weld(par, skip = []) {
  const no = new Set(skip), by = new Map(), one = new T.Matrix4();
  const walk = (o, m) => { for (const c of o.children) { if (no.has(c)) continue; c.updateMatrix(); const w = m.clone().multiply(c.matrix);
    if (c.isMesh && !c.isInstancedMesh && !c.geometry.isInstancedBufferGeometry && !(c.material.userData.local && !w.equals(one))) { const k = [c.material.uuid, c.castShadow, c.receiveShadow, c.renderOrder].join(); by.has(k) ? by.get(k).push([c, w]) : by.set(k, [[c, w]]); }
    walk(c, w); } };
  walk(par, one);
  for (const list of by.values()) { if (list.length < 2) continue;
    const m0 = list[0][0], mt = m0.material, names = [['position', 3], ['normal', 3]]; if (mt.map || mt.emissiveMap || mt.isShaderMaterial) names.push(['uv', 2]); if (mt.vertexColors) names.push(['color', 3]);
    let nv = 0, ni = 0; for (const [c] of list) { const g = c.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const g = new T.BufferGeometry(), ix = new (nv > 65535 ? Uint32Array : Uint16Array)(ni); for (const [n, z] of names) g.setAttribute(n, new T.BufferAttribute(new Float32Array(nv * z).fill(n === 'color' ? 1 : 0), z));
    let v = 0, q = 0; for (const [c, w] of list) { const src = c.geometry.clone().applyMatrix4(w), n = src.attributes.position.count, flip = w.determinant() < 0, m = src.index ? src.index.count : n;
      for (const [k, z] of names) if (src.attributes[k]) g.attributes[k].array.set(src.attributes[k].array, v * z);
      for (let i = 0; i < m; i++) { const j = flip ? i - i % 3 + [0, 2, 1][i % 3] : i; ix[q++] = v + (src.index ? src.index.array[j] : j); } v += n; c.removeFromParent(); }
    g.setIndex(new T.BufferAttribute(ix, 1)); const o = new T.Mesh(g, mt); o.castShadow = m0.castShadow; o.receiveShadow = m0.receiveShadow; o.renderOrder = m0.renderOrder; par.add(o); }
  const prune = o => { for (const c of o.children.slice()) { prune(c); if (c.isGroup && !c.children.length && !no.has(c)) o.remove(c); } }; for (const c of par.children.slice()) if (!no.has(c)) { prune(c); if (c.isGroup && !c.children.length) par.remove(c); }
  return par;
}
/* things that never move on their own keep their matrix */
const pin = (root, live) => root.traverse(o => { if (live.has(o)) return; o.updateMatrix(); o.matrixAutoUpdate = false; });
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- the head ---------- */
const EYE = [.415, .015, .56], ER = .325;
function headSDF(x, y, z) {
  const ax = abs(x);
  let d = ell(x, y, z, 0, .16, -.04, 1.0, .80, .84);
  d = smin(d, ell(ax, y, z, .46, -.34, .30, .44, .36, .42), .30);
  d = smin(d, ell(x, y, z, 0, -.40, .40, .46, .30, .36), .26);
  d = smin(d, cap(ax, y, (z + .04) * 1.5, [.84, .02, 0], [1.26, .20, -.10], .21, .055), .16);   // ears
  d = smax(d, -ell(ax, y, (z - .16) * .8, 1.06, .10, .13, .17, .085, .10), .08);
  d = smax(d, -(hypot(ax - EYE[0], y - EYE[1], z - EYE[2] - .04) - ER * 1.01), .07);               // sockets
  d = smin(d, ell(x, y, z, 0, -.17, .80, .10, .075, .08), .12);                                     // nose nub
  d = smax(d, -(hypot(ax - .045, y + .185, z - .905) - .022), .03);
  return d;
}
const headZ = (x, y) => { let z = 1.5; for (let i = 0; i < 40; i++) { const d = headSDF(x, y, z); if (d < .0015) break; z -= d * .8; if (z < -1) break; } return z; };

const SPOTS = []; seed = 11;
for (let i = 0; i < 26; i++) { const a = rnd() * 2 * PI, h = .42 + rnd() * .5; SPOTS.push([sin(a) * .9, h, cos(a) * .7 - .1, .035 + rnd() * .075]); }
const headTone = (x, y, z) => [
  min(1, exp(-(pow(abs(x) - .60, 2) / .034 + pow(y + .36, 2) / .022)) * smooth(0, .5, z) * .62 + smooth(.88, 1.10, abs(x)) * smooth(-.06, .05, z) * .95),
  smooth(.0, -.55, y) * smooth(.25, .75, z) * .30];
const headPaint = (x, y, z) => {
  let r = 1, g = 1, b = 1;
  let s = 0; for (const q of SPOTS) { const d = hypot(x - q[0] * 1.02, y - .1 - q[1] * .8, z - q[2]); s = max(s, smooth(q[3] * 1.25, q[3] * .7, d)); }
  const back = smooth(.55, .95, y) * .35; s = max(s, back);
  return [r * mix(1, .50, s), g * mix(1, .60, s), b * mix(1, .80, s)];
};

/* ---------- materials ---------- */
const NOISE = `
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const FINE = { value: 1 };
function skinMat(u) {
  const m = new T.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, userData: { local: true }, roughness: .44, clearcoat: .55, clearcoatRoughness: .30, sheen: .5, sheenRoughness: .5, sheenColor: new T.Color(0xbff5ff), envMapIntensity: .9 });
  m.color = u.skin;
  m.onBeforeCompile = s => {
    s.uniforms.uGlow = { value: u.glow }; s.uniforms.uFine = FINE;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb;varying vec2 vTone;attribute vec2 tone;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOb=position;vTone=tone;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb;varying vec2 vTone;uniform float uFine;uniform vec3 uGlow;' + NOISE + 'float grain(vec3 q){return uFine>.5?vn(q)+.5*vn(q*2.1):vn(q);}')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.80+.42*vn(vOb*4.5)*vn(vOb*12.+4.)+.16*vn(vOb*34.);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.35+vec3(.60,.66,.58),vTone.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.20,.24),vTone.x*(.75+.4*vn(vOb*30.)));')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {float e=.006;vec3 q=vOb*46.;float n0=grain(q);vec3 g=vec3(grain(q+vec3(e*46.,0,0)),grain(q+vec3(0,e*46.,0)),grain(q+vec3(0,0,e*46.)))-n0;
        normal=normalize(normal-normalMatrix_*g*.17);}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {float f=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);totalEmissiveRadiance+=uGlow*(pow(f,2.2)*.55+.05);}`)
      .replace('uniform vec3 uGlow;', 'uniform vec3 uGlow;uniform mat3 uNM;\n#define normalMatrix_ uNM\n');
    s.uniforms.uNM = { value: u.nm };
  };
  return m;
}
/* velvet: dark face-on, bright at grazing angles */
function velvet(color, sheen) {
  return new T.MeshPhysicalMaterial({ color, roughness: .82, sheen: 1, sheenRoughness: .38, sheenColor: new T.Color(sheen), side: T.DoubleSide, envMapIntensity: .5 });
}
const gold = () => new T.MeshPhysicalMaterial({ color: 0xffc24d, metalness: 1, roughness: .25, clearcoat: .4, clearcoatRoughness: .2, envMapIntensity: 1.25 });

/* fur: many thin shells, each keeping only the tips of the hairs */
let furTex;
function fur(geo, len, layers, spots = true, rep = [10, 3]) {
  furTex ||= tex(256, 256, (c, w, h) => {
    seed = 5; const im = c.createImageData(w, h);
    for (let i = 0; i < w * h; i++) im.data[i * 4 + 3] = 255;
    for (let n = 0; n < 5200; n++) {
      const x = rnd() * w | 0, y = rnd() * h | 0, v = 90 + rnd() * 165;
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const o = (((y + a + h) % h) * w + (x + b + w) % w) * 4, q = v * (a || b ? .55 : 1); if (im.data[o] < q) im.data[o] = im.data[o + 1] = im.data[o + 2] = q; }
    } c.putImageData(im, 0, 0);
  }, false);
  furTex.wrapS = furTex.wrapT = T.RepeatWrapping;
  const g = new T.Group(), m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, envMapIntensity: .75, userData: { local: true } });
  m.onBeforeCompile = s => {
    s.uniforms.uF = { value: furTex }; s.uniforms.uL = { value: len }; s.uniforms.uR = { value: new T.Vector2(...rep) }; s.uniforms.uS = { value: spots ? 1 : 0 };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aT;varying vec2 vF;flat varying float uT;uniform float uL;').replace('#include <begin_vertex>', 'vF=uv;uT=aT;vec3 transformed=position+normal*uL*aT+vec3(sin(uv.x*90.)*.15,-.55,cos(uv.x*70.)*.15)*uL*aT*aT;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vF;flat varying float uT;uniform sampler2D uF;uniform float uS;uniform vec2 uR;')
      .replace('#include <color_fragment>', `float fh=texture2D(uF,vF*uR).r;if(uT>.01&&fh<uT*.92+.06)discard;
          vec2 c=vec2(vF.x*uR.x*.9,vF.y*3.);c.x+=.5*mod(floor(c.y),2.);vec2 q=fract(c)-.5;float sp=uS*smoothstep(.17,.10,length(q*vec2(1.1,.62)));
          diffuseColor.rgb=mix(vec3(.97,.93,.88),vec3(.07,.05,.07),sp)*mix(.50,1.05,uT);`);
  };
  // shells in the order they matter: every second one first, so a weak machine can simply draw fewer
  const ord = []; for (let i = 1; i < layers; i += 2) ord.push(i); const odd = ord.length; for (let i = 4; i < layers; i += 4) ord.push(i); const mid = ord.length; for (let i = 2; i < layers; i += 4) ord.push(i);
  const sh = new T.InstancedBufferGeometry(); sh.index = geo.index; for (const k of ['position', 'normal', 'uv']) sh.attributes[k] = geo.attributes[k]; sh.setAttribute('aT', new T.InstancedBufferAttribute(new Float32Array(ord.map(i => i / (layers - 1))), 1)); sh.instanceCount = ord.length;
  geo.setAttribute('aT', new T.BufferAttribute(new Float32Array(geo.attributes.position.count), 1));
  const base = new T.Mesh(geo, m), rest = new T.Mesh(sh, m); base.castShadow = base.receiveShadow = rest.receiveShadow = true; g.add(base, rest); g.shells = q => { sh.instanceCount = q > 1 ? ord.length : q ? mid : odd; };
  return g;
}

const MOODS = { // lid: 0 open … 1 shut, smile, open mouth, brow lift, brow tilt, head tilt/nod, arms
  calm:  { lid: .10, low: 0,   smile: .75, open: 0,   brow: 0,    bt: 0,    tilt: 0,    nod: 0,    L: [.0, 0],     R: [0, 0] },
  happy: { lid: .10, low: .30, smile: 1.2, open: .45, brow: .06,  bt: -.1,  tilt: .06,  nod: -.04, L: [.5, .2],    out: .35, R: [.12, 0] },
  proud: { lid: .46, low: .10, smile: 1.1, open: 0,   brow: .09,  bt: -.15, tilt: -.05, nod: -.16, L: [-.15, .5],  R: [.15, 0] },
  think: { lid: .30, low: .12, smile: .1,  open: 0,   brow: .05,  bt: .28,  tilt: .13,  nod: .04,  L: [.50, .62],  out: .0, R: [0, 0] },
  wow:   { lid: -.08,low: 0,   smile: .2,  open: .85, brow: .15,  bt: -.1,  tilt: 0,    nod: -.06, L: [.9, 0],    out: .9, R: [.25, 0] },
  laugh: { lid: .50, low: .55, smile: 1.4, open: .75, brow: .08,  bt: -.1,  tilt: .05,  nod: -.12, L: [.35, .5],   R: [.1, 0] },
  sad:   { lid: .34, low: 0,   smile: -.8, open: 0,   brow: .03,  bt: -.5,  tilt: .10,  nod: .14,  L: [-.1, 0],    R: [-.08, 0] },
  wave:  { lid: .12, low: .25, smile: 1.2, open: .5,  brow: .08,  bt: -.1,  tilt: .10,  nod: -.03, L: [1.25, 0],   out: 1.35, R: [0, 0] },
  sleep: { lid: 1,   low: 0,   smile: .5,  open: .12, brow: -.02, bt: 0,    tilt: .16,  nod: .18,  L: [-.1, 0],    R: [0, 0] },
  cast:  { lid: -.05,low: .1,  smile: .9,  open: .3,  brow: .12,  bt: .2,   tilt: -.05, nod: -.08, L: [.9, 0],     out: .9, R: [.95, 0] },
  hurt:  { lid: .75, low: .6,  smile: -.9, open: .7,  brow: .02,  bt: -.5,  tilt: .22,  nod: .18,  L: [1.0, 0],    out: .8, R: [.4, 0] },
  yawn:  { lid: .95, low: .3,  smile: -.1, open: 1,   brow: .12,  bt: -.2,  tilt: .10,  nod: -.22, L: [.85, .5],   R: [0, 0] },
  focus: { lid: 1,   low: 0,   smile: .7,  open: 0,   brow: .04,  bt: 0,    tilt: 0,    nod: .02,  L: [.62, .1],   out: .55, R: [.2, 0] },
  dance: { lid: .40, low: .35, smile: 1.4, open: .4,  brow: .08,  bt: -.1,  tilt: 0,    nod: 0,    L: [1.0, 0],    out: 1.0, R: [.5, 0] },
};
const SKINS = { lagoon: [0x1f9f9a, 0x1a6f8a], lilac: [0x8d78d8, 0x5a3fa8], moss: [0x7fa83a, 0x4b6f1c], peach: [0xe58a63, 0xa8452f] };
const ROBES = { burgundy: [0x6d0c2c, 0xff6f94], midnight: [0x16235f, 0x7fa2ff], emerald: [0x07503f, 0x6fe6bf], plum: [0x43134f, 0xe08cff], shadow: [0x0e0c10, 0x4fd8c0], starlit: [0x0b1238, 0x8fa6ff] };
const EYES = { ember: ['#ffdf7a', '#e8912a', '#8a3413'], witch: ['#e2fff2', '#2fe6b8', '#0a5f5a'], blood: ['#ffb39a', '#e0203c', '#5c0418'] };

function mount(canvas, opts = {}) {
  const R = new T.WebGLRenderer({ canvas, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.keep }), manual = !!opts.manual;
  R.toneMapping = T.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true; R.shadowMap.type = T.PCFSoftShadowMap; R.info.autoReset = false; R.debug.checkShaderErrors = manual;
  const S = new T.Scene(), cam = new T.PerspectiveCamera(27, 1, .1, 120);
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* a small photo studio, reflected in eyes, gold and skin */
  const studio = new T.Scene();
  const box = (w, h, x, y, z, c, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); };
  studio.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.MeshBasicMaterial({ color: 0x1a1216, side: T.BackSide })));
  box(4, 5, -6, 4, 6, 0xffc48a, 7); box(2.4, 9, 8, 3, 1, 0x7dffe6, 2.4); box(9, 9, 0, 5, -11, 0x66e8d2, 1.2); box(14, 14, 0, -9, 0, 0x5a1424, .6); box(1.8, 1.8, 3, 5, 8, 0xfff2dc, 8); box(9, 1.2, 0, -2.6, 9, 0xff9a4d, 2.2);
  const reflect = () => { const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(studio, .02).texture; pm.dispose(); }; reflect();

  const key = new T.SpotLight(0xffc592, 150, 34, .5, .75, 2); key.position.set(-4.4, 5.6, 7.4); key.target.position.set(0, 1.5, 0);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0006; key.shadow.normalBias = .03; key.shadow.radius = 6; key.shadow.camera.near = 3; key.shadow.camera.far = 24;
  const rim = new T.SpotLight(0x52f0d6, 150, 34, .8, .8, 2); rim.position.set(3.8, 5.4, -4.6); rim.target.position.set(0, 1.7, 0); const rim2 = rim.clone(); rim2.position.set(-4.4, 4.4, -4.2); rim2.target = rim.target; rim2.intensity = 90; S.add(rim2);
  const fill = new T.HemisphereLight(0x9fd8d8, 0x5c1226, .22); S.fog = new T.FogExp2(0x060c0f, .03); S.background = new T.Color(0x030506);
  S.add(key, key.target, rim, rim.target, fill);

  /* shared helpers */
  const rimW = new T.Color(0x9ffff0), G = gold();
  const lathe = (pts, m, seg = 72) => { if (pts[0][1] > pts[pts.length - 1][1]) pts = pts.slice().reverse(); const q = new T.Mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg), m); q.castShadow = q.receiveShadow = true; return q; };
  const K = { T, taper, sheet, tex, mesher, ell, smin, smax, cap, clamp, mix, smooth, G, lathe, NOISE, velvet, weld, pin, hypot };
  const hall = K.hall = window.Hall(K, S, {});

  /* ---------- Ploob ---------- */
  const U = { skin: new T.Color(SKINS.lagoon[0]), glow: new T.Color(SKINS.lagoon[1]), nm: new T.Matrix3() };
  const skin = skinMat(U), robeM = velvet(ROBES.burgundy[0], ROBES.burgundy[1]), live = new Set(), coats = [], uStar = { value: 0 };
  robeM.userData.local = true; robeM.onBeforeCompile = s => { s.uniforms.uStar = uStar; s.uniforms.uTm = hall.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOb=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb;uniform float uStar,uTm;' + NOISE).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(uStar>.5){vec3 q=vOb*13.;vec3 c=floor(q);float h=h31(c*1.7+3.1);float d=length(fract(q)-.5);totalEmissiveRadiance+=vec3(.75,.9,1.)*step(.80,h)*smoothstep(.20,.02,d)*(1.1+sin(uTm*2.+h*90.))*1.5+vec3(.06,.05,.22)*vn(vOb*3.);}'); };
  const P = new T.Group(); S.add(P);
  const body = new T.Group(); P.add(body);
  const mesh = (g, m, par = body) => { const q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = true; par.add(q); return q; };

  const footG = mesher((x, y, z) => { let d = ell(x, y, z, 0, .10, .05, .22, .12, .30); for (const t of [-.14, 0, .14]) d = smin(d, ell(x, y, z, t, .085, .33, .085, .085, .10), .05); return smax(d, -y + .005, .03); }, [-.3, -.04, -.32], [.3, .3, .52], .03);
  for (const s of [-1, 1]) { const f = mesh(footG, skin); f.position.set(s * .33, 0, .60); f.rotation.y = s * .22; }

  // robe
  const prof = v => v < .5 ? mix(.98, .74, smooth(0, .5, v)) : mix(.74, .40, smooth(.5, 1, v) * .85 + .15 * smooth(.85, 1, v));
  const H0 = .10, H1 = 1.30;
  const robeAt = (a, v, off = 0) => { const am = .075 * pow(1 - v, 1.3), r = prof(v) + am * sin(a * 11 + 1.2 * sin(a * 3)) + am * .4 * sin(a * 23 + 2) + off; return [sin(a) * r, mix(H0, H1, v) , cos(a) * r * .94]; };
  const OP = .30, opn = v => OP * mix(1.15, .62, v);
  mesh(sheet((u, v) => robeAt(mix(opn(v), 2 * PI - opn(v), u), v), 260, 40), robeM);
  const brocade = tex(512, 512, (c, w, h) => {
    c.fillStyle = '#fbeedd'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d9a441'; c.fillStyle = '#d9a441'; c.lineWidth = 3;
    for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { const x = (i + (j % 2) * .5) * 128 + 32, y = j * 64 + 32; c.beginPath(); for (let k = 0; k <= 40; k++) { const a = k / 40 * 2 * PI, r = 14 + 7 * cos(a * 5); c.lineTo(x + cos(a) * r, y + sin(a) * r); } c.stroke(); c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); }
  });
  const vest = new T.MeshPhysicalMaterial({ map: brocade, roughness: .5, sheen: .6, sheenColor: new T.Color(0xffe2b0), side: T.DoubleSide });
  mesh(sheet((u, v) => robeAt(mix(-opn(v) - .12, opn(v) + .12, u), v, -.045), 30, 30), vest);
  for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= 14; i++) { const v = i / 14; pts.push(robeAt(s * opn(v), v, .004)); } mesh(taper(pts, () => .024, 80, 10), G); }
  for (let i = 0; i < 4; i++) { const p = robeAt(0, .30 + i * .165, -.02), b = mesh(new T.SphereGeometry(.042, 16, 10), G); b.position.set(...p); b.scale.z = .6; }

  const hem = new T.TorusGeometry(1, .075, 16, 160); { const p = hem.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, y), rr = hypot(x, y) - 1, q = robeAt(a, 0, .0); const r0 = hypot(q[0], q[2] / .94); p.setXYZ(i, sin(a) * (r0 + rr), H0 + .03 - z, cos(a) * (r0 + rr) * .94); } hem.computeVertexNormals(); }
  { const f = fur(hem, .065, 12, true, [26, 2]); coats.push(f); body.add(f); }

  const collar = new T.TorusGeometry(.50, .155, 22, 96); collar.rotateX(PI / 2); { const p = collar.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * 1.12, y * .95 - .12 * smooth(0, .7, z) + .06 * smooth(0, .6, -z), z * 1.02 + .02); } collar.computeVertexNormals(); }
  const col = fur(collar, .10, 16, true, [13, 3]); coats.push(col); col.position.y = 1.245; body.add(col);

  // chain of office
  const link = new T.TorusGeometry(.042, .013, 7, 16), chain = new T.InstancedMesh(link, G.clone(), 34); chain.castShadow = true; chain.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });      // its own materials: three.js looks the shader up again whenever one material serves both single and instanced meshes
  { const o = new T.Object3D(), N = 34; for (let i = 0; i < N; i++) { const t = i / (N - 1) * 2 - 1, a = t * .92, v = .30 + .60 * pow(abs(t), 1.7), p = robeAt(a, v, .035 + .03 * (1 - abs(t))); o.position.set(...p); const q = robeAt(a + .02 * (t < 0 ? 1 : 1), .30 + .60 * pow(abs(min(1, t + .02)), 1.7), .035); o.lookAt(p[0] * 3, p[1] + .3, p[2] * 3); o.rotateZ(Math.atan2(q[1] - p[1], (q[0] - p[0]) || 1e-3)); o.scale.set(1.15, .8, 1); if (i % 2) o.rotateX(1.1); o.updateMatrix(); chain.setMatrixAt(i, o.matrix); } }
  body.add(chain);
  const medal = new T.Group(); { const p = robeAt(0, .235, .055); medal.position.set(...p); medal.rotation.x = -.1; body.add(medal);
    const star = new T.Shape(); for (let i = 0; i <= 16; i++) { const a = i / 16 * 2 * PI, r = i % 2 ? .105 : .165; star[i ? 'lineTo' : 'moveTo'](sin(a) * r, cos(a) * r); }
    mesh(new T.ExtrudeGeometry(star, { depth: .025, bevelEnabled: true, bevelSize: .012, bevelThickness: .014, bevelSegments: 3 }), (() => { const m = gold(); m.roughness = .38; m.emissive.set(0xb06a10); m.emissiveIntensity = .45; return m; })(), medal);
    const gem = mesh(new T.SphereGeometry(.072, 28, 20), new T.MeshPhysicalMaterial({ color: 0x28c7c1, roughness: .04, metalness: .1, clearcoat: 1, emissive: 0x1fe0c0, emissiveIntensity: 1.1 }), medal); gem.position.z = .04; gem.scale.z = .55; medal.gem = gem; }

  // head
  const neck = new T.Group(); neck.position.set(0, 1.42, .02); body.add(neck);
  const head = new T.Group(); head.position.y = .62; neck.add(head);
  const hg = mesher(headSDF, [-1.45, -.95, -1.02], [1.45, 1.08, 1.05], opts.fine ? .034 : .042, headPaint, headTone);
  const face = mesh(hg, skin, head);

  // eyes
  const irisOf = ([c1, c2, c3], glow) => tex(1024, 512, (c, w, h) => {
    c.fillStyle = glow ? '#000' : '#fbf6f1'; c.fillRect(0, 0, w, h);
    const x = w * .25, y = h * .5, r = h * .255; seed = 3;
    let g = c.createRadialGradient(x, y, r * .9, x, y, r * 2.2); g.addColorStop(0, 'rgba(214,150,150,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); if (!glow) { c.fillStyle = g; c.fillRect(0, 0, w, h); }
    g = c.createRadialGradient(x, y + r * .25, r * .2, x, y, r); g.addColorStop(0, c1); g.addColorStop(.55, c2); g.addColorStop(.88, c3); g.addColorStop(1, glow ? '#000' : '#1c0708');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    for (let i = 0; i < 240; i++) { const a = rnd() * 2 * PI, a2 = a + (rnd() - .5) * .12; c.beginPath(); c.moveTo(x + cos(a) * r * .5, y + sin(a) * r * .5); c.lineTo(x + cos(a2) * r * (.75 + rnd() * .2), y + sin(a2) * r * (.75 + rnd() * .2)); c.strokeStyle = rnd() > .5 ? `rgba(255,246,200,${rnd() * .5})` : `rgba(40,10,8,${rnd() * .45})`; c.lineWidth = .8 + rnd() * 2; c.stroke(); }
    g = c.createRadialGradient(x, y, r * .56, x, y, r * .70); g.addColorStop(0, glow ? '#000' : '#0a0406'); g.addColorStop(.75, glow ? '#000' : '#12060a'); g.addColorStop(1, 'rgba(10,4,6,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * .72, 0, 7); c.fill();
    if (!glow) { c.strokeStyle = 'rgba(30,8,12,.75)'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); }
  });
  const eyeM = new T.MeshPhysicalMaterial({ map: irisOf(EYES.ember), emissiveMap: irisOf(EYES.ember, 1), emissive: 0xffffff, emissiveIntensity: .15, roughness: .22, clearcoat: 1, clearcoatRoughness: .015, envMapIntensity: 1.0 });
  const glint = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .95, toneMapped: false });
  const eyes = [], lids = [], lows = [], brows = [];
  const lidG = new T.SphereGeometry(ER * 1.035, 40, 20, 0, 2 * PI, 0, PI / 2 + .02); lidG.setAttribute('color', new T.BufferAttribute(new Float32Array(lidG.attributes.position.count * 3).fill(.88), 3));
  for (const s of [-1, 1]) {
    const sock = new T.Group(); sock.position.set(s * EYE[0], EYE[1], EYE[2]); head.add(sock);
    const e = new T.Mesh(new T.SphereGeometry(ER, 56, 40), eyeM); e.receiveShadow = true; sock.add(e); eyes.push(e);
    const g1 = new T.Mesh(new T.SphereGeometry(.036, 16, 12), glint); g1.position.set(-.095, .125, .292); g1.scale.set(1.05, 1.2, .25); g1.lookAt(sock.position.clone().add(new T.Vector3(-.4, .5, 3))); sock.add(g1);
    const g2 = new T.Mesh(new T.SphereGeometry(.016, 12, 10), glint); g2.position.set(.085, -.075, .312); g2.scale.z = .3; sock.add(g2);
    const l = mesh(lidG, skin, sock), b = mesh(lidG, skin, sock); b.scale.setScalar(.995); lids.push(l); lows.push(b); l.glints = [g1, g2];
    const bg = taper([[-.17, -.02, 0], [-.06, .03, .03], [.06, .035, .03], [.17, -.01, 0]], t => .034 * pow(sin(PI * clamp(t * .94 + .03)), .55), 26, 12, () => [.45, .5, .72]);
    const br = new T.Group(), bm = mesh(bg, skin, br); bm.rotation.y = s * .42; br.position.set(s * .43, .445, .775); head.add(br); br.s = s; br.y0 = .445; brows.push(br);
  }

  // a moustache, but made of tentacles
  const tash = [];
  for (const s of [-1, 1]) {
    const pts = [[.015, -.285], [.12, -.325], [.26, -.375], [.41, -.385], [.535, -.315], [.575, -.205], [.515, -.135], [.45, -.165], [.465, -.215]].map(([x, y], i) => [x, y, headZ(min(x, .56), y) + (i < 1 ? -.01 : .035 + i * .006)]);
    const piv = new T.Group(); piv.position.set(0, -.285, .86);
    const g = taper(pts.map(p => [p[0] * s, p[1] + .285, p[2] - .86]), t => t < .06 ? mix(.02, .058, t / .06) : mix(.062, .013, pow((t - .06) / .94, .9)) * (t > .985 ? .5 : 1), 70, 16, t => { const k = .5 + .5 * sin(t * 70); return [mix(.62, 1.5, t * .7) + k * .08, mix(.66, .72, t) + k * .05, mix(.85, 1.0, t)]; }, t => [.75 * smooth(.45, 1, t), .12]);
    if (s < 0) { const ix = g.index.array; void ix; }
    mesh(g, skin, piv); head.add(piv); piv.s = s; tash.push(piv);
  }

  // mouth: redrawn every frame from a few numbers
  const MW = 20, MH = 6, mouthG = new T.BufferGeometry(), mp = new Float32Array((MW + 1) * (MH + 1) * 3), mc = new Float32Array(mp.length);
  { const ix = []; for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) { const a = j * (MW + 1) + i, b = a + MW + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } mouthG.setIndex(ix); mouthG.setAttribute('position', new T.BufferAttribute(mp, 3)); mouthG.setAttribute('color', new T.BufferAttribute(mc, 3)); }
  const mouth = new T.Mesh(mouthG, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })); mouth.frustumCulled = false; head.add(mouth);
  const LS = 44, LR = 8, lipG = new T.BufferGeometry(), lp = new Float32Array((LS + 1) * (LR + 1) * 3), ln = new Float32Array(lp.length);
  { const ix = [], c = new Float32Array(lp.length); for (let i = 0; i < LS; i++) for (let j = 0; j < LR; j++) { const a = i * (LR + 1) + j, b = a + LR + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } for (let i = 0; i < c.length; i += 3) { c[i] = .85; c[i + 1] = .55; c[i + 2] = .68; } lipG.setIndex(ix); lipG.setAttribute('position', new T.BufferAttribute(lp, 3)); lipG.setAttribute('normal', new T.BufferAttribute(ln, 3)); lipG.setAttribute('color', new T.BufferAttribute(c, 3)); }
  const lip = new T.Mesh(lipG, skin); lip.frustumCulled = false; head.add(lip);
  const HX = 33, HY = 25, hm = new Float32Array(HX * HY); for (let j = 0; j < HY; j++) for (let i = 0; i < HX; i++) hm[j * HX + i] = headZ((i / (HX - 1) - .5) * .8, -.78 + j / (HY - 1) * .48);
  const zAt = (x, y) => { const u = clamp(x / .8 + .5) * (HX - 1.001), v = clamp((y + .78) / .48) * (HY - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j; return mix(mix(hm[j * HX + i], hm[j * HX + i + 1], a), mix(hm[(j + 1) * HX + i], hm[(j + 1) * HX + i + 1], a), b); };
  let mS = 9, mO = 9, mW = 0; const up = t => -.475 + mS * .062 * (t * t) - .02 * mS + mO * .018 * (1 - t * t), dn = t => up(t) - mO * .20 * pow(max(0, 1 - t * t), .62) - .002, pa = [0, 0, 0], pb = [0, 0, 0], pc = [0, 0, 0];
  const pt = (q, o) => { q = ((q % 1) + 1) % 1; const t = q < .5 ? q * 4 - 1 : 3 - q * 4, y = q < .5 ? up(t) : dn(t); o[0] = t * mW; o[1] = y; o[2] = zAt(t * mW, y) + .004; };
  function drawMouth(sm, op) {
    if (abs(sm - mS) < 4e-4 && abs(op - mO) < 4e-4) return; mS = sm; mO = op; const w = mW = .205 + .035 * clamp(sm) - .05 * op * (1 - clamp(sm));
    let k = 0; for (let j = 0; j <= MH; j++) for (let i = 0; i <= MW; i++) {
      const t = i / MW * 2 - 1, x = t * w, y = mix(up(t), dn(t), j / MH), v = j / MH; mp[k] = x; mp[k + 1] = y; mp[k + 2] = zAt(x, y) + .006;
      const tg = op > .06 ? smooth(.45, .75, v - t * t * .35) : 0, e = mix(.35, 1, v); mc[k] = mix(.09 * e, .80, tg); mc[k + 1] = mix(.012, .16, tg); mc[k + 2] = mix(.025, .20, tg); k += 3;
    }
    k = 0;
    for (let i = 0; i <= LS; i++) {
      const q = i / LS; pt(q, pa); pt(q - .012, pb); pt(q + .012, pc); let tx = pc[0] - pb[0], ty = pc[1] - pb[1]; const l = hypot(tx, ty) || 1; tx /= l; ty /= l;
      for (let j = 0; j <= LR; j++) { const an = j / LR * 2 * PI, ca = cos(an), sa = sin(an), r = .0155 + .004 * op; lp[k] = pa[0] - ty * ca * r; lp[k + 1] = pa[1] + tx * ca * r; lp[k + 2] = pa[2] + sa * r; ln[k] = -ty * ca; ln[k + 1] = tx * ca; ln[k + 2] = sa; k += 3; }
    }
    mouthG.attributes.position.needsUpdate = mouthG.attributes.color.needsUpdate = lipG.attributes.position.needsUpdate = lipG.attributes.normal.needsUpdate = true;
  }

  // antennae
  const ants = [], bulbM = new T.MeshPhysicalMaterial({ color: 0x9ffff0, emissive: 0x2ff0cc, emissiveIntensity: 2, roughness: .15, clearcoat: 1 });
  for (const s of [-1, 1]) {
    const g = new T.Group(); g.position.set(s * .50, .79, .05); head.add(g); g.s = s;
    mesh(taper([[0, -.08, 0], [s * .05, .12, 0], [s * .15, .32, .03], [s * .30, .44, .08]], t => mix(.062, .026, pow(t, .6)), 30, 12, t => [mix(.9, .55, t), mix(.9, .62, t), mix(.95, .85, t)]), skin, g);
    const b = mesh(new T.SphereGeometry(.088, 28, 20), bulbM, g); b.position.set(s * .335, .475, .095); ants.push(g);
  }

  // headwear
  const hats = {}, hat = new T.Group(); hat.position.set(.10, .925, .10); hat.rotation.set(.10, 0, -.17); head.add(hat);
  { const c = hats.crown = new T.Group(), top = a => .17 + .17 * pow(abs(cos(a * 2.5)), 1.8), rr = y => .255 + y * .16;
    const gg = G.clone(); gg.side = T.DoubleSide;
    mesh(sheet((u, v) => { const a = u * 2 * PI, y = v * top(a), r = rr(y); return [sin(a) * r, y, cos(a) * r]; }, 160, 8), gg, c);
    for (const [y, r] of [[.01, .026], [.10, .014]]) { const t = mesh(new T.TorusGeometry(rr(y) + .002, r, 10, 72), G, c); t.rotation.x = PI / 2; t.position.y = y; }
    const cols = [0xd81e4a, 0x18a7b5, 0x4454d8, 0x18a7b5, 0xd81e4a];
    for (let i = 0; i < 5; i++) { const a = i * 2 * PI / 5, y = .35, b = mesh(new T.SphereGeometry(.034, 18, 14), G, c); b.position.set(sin(a) * rr(y), y + .012, cos(a) * rr(y));
      const j = mesh(new T.SphereGeometry(.036, 20, 14), new T.MeshPhysicalMaterial({ color: cols[i], roughness: .05, clearcoat: 1, emissive: cols[i], emissiveIntensity: .25 }), c); j.position.set(sin(a) * rr(.055) * 1.03, .055, cos(a) * rr(.055) * 1.03); j.scale.set(1, .8, .6); j.lookAt(c.localToWorld(new T.Vector3())); }
    const v = mesh(new T.SphereGeometry(.245, 40, 20, 0, 2 * PI, 0, PI / 2), robeM, c); v.scale.y = .95; v.position.y = .02; }
  { const c = hats.tophat = new T.Group(), m = new T.MeshPhysicalMaterial({ color: 0x1b1016, roughness: .45, sheen: 1, sheenColor: new T.Color(0xa58a94), sheenRoughness: .35 });
    c.add(lathe([[0, .52], [.27, .52], [.285, .505], [.265, .3], [.25, .03], [.26, .0], [.40, .0], [.425, .03], [.43, .02], [.40, -.025], [.22, -.02]], m));
    c.add(lathe([[.256, .03], [.262, .03], [.266, .11], [.258, .11]], robeM)); const b = mesh(new T.TorusGeometry(.04, .012, 8, 20), G, c); b.position.set(0, .07, .268); }
  { const c = hats.orbit = new T.Group(); for (let i = 0; i < 2; i++) { const t = mesh(new T.TorusGeometry(.36 + i * .1, .012, 10, 80), G, c); t.rotation.x = PI / 2 + (i ? -.35 : .3); }
    const cols = [0xff6f61, 0x41d0c6, 0xffd66b]; c.pl = []; for (let i = 0; i < 3; i++) { const q = mesh(new T.SphereGeometry([.075, .055, .04][i], 24, 18), new T.MeshPhysicalMaterial({ color: cols[i], roughness: .3, clearcoat: 1 }), c); c.pl.push(q); } c.position.y = .20; }
  { const c = hats.dread = new T.Group(), iron = new T.MeshPhysicalMaterial({ color: 0x3a3138, metalness: 1, roughness: .30, clearcoat: .5, envMapIntensity: 1.6, vertexColors: false });
    const bd = mesh(new T.TorusGeometry(.275, .036, 12, 72), iron, c); bd.rotation.x = PI / 2; bd.position.y = .02; for (const y of [-.018, .058]) { const q = mesh(new T.TorusGeometry(.283, .011, 8, 72), G, c); q.rotation.x = PI / 2; q.position.y = y; }
    const gm = new T.MeshPhysicalMaterial({ color: 0x0c6f66, emissive: 0x27f5cf, emissiveIntensity: 2.2, roughness: .05, clearcoat: 1 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI, f = .5 + .5 * cos(a), h = .24 + .34 * f * f, o = .06 + .05 * (1 - f), s = new T.Group(); s.rotation.y = a; c.add(s);
      mesh(taper([[0, 0, .275], [0, h * .35, .275 + o], [0, h * .72, .275 + o * .9], [0, h, .255]], t => mix(.044, .003, t), 26, 8), iron, s); const j = mesh(new T.OctahedronGeometry(i ? .020 : .050, 1), gm, s); j.position.set(0, .022, i ? .318 : .325); j.scale.set(1, 1.5, .6); } 
    const v = mesh(new T.SphereGeometry(.262, 36, 16, 0, 2 * PI, 0, PI / 2), robeM, c); v.scale.y = .62; v.position.y = .01; c.scale.set(1.22, 1.35, 1.22); c.position.y = -.035; }
  { const c = hats.flame = new T.Group(), fm = hall.flames.make(0xfff0c0, 0xff5a14); fm.uniforms.l = { value: 1 }; fm.uniforms.boost.value = .5; const bd = mesh(new T.TorusGeometry(.27, .034, 12, 72), G, c); bd.rotation.x = PI / 2; bd.position.y = .02;
    const f = new T.InstancedMesh(hall.flames.geo, fm, 9), m4 = new T.Matrix4(); for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI, k = .62 + .25 * cos(a); f.setMatrixAt(i, m4.makeScale(k, k, k).setPosition(sin(a) * .27, .05, cos(a) * .27)); } f.frustumCulled = false; f.renderOrder = 6; c.add(f); }
  const orbs = hats.orbit.pl, putHat = n => { for (const k in hats) { const h = hats[k]; h.visible = k === n; h.visible ? h.parent || hat.add(h) : h.removeFromParent(); } };
  for (const k in hats) { weld(hats[k], orbs); pin(hats[k], new Set(orbs)); } putHat('dread');

  // wings
  const wings = new T.Group(); wings.position.set(0, .98, -.42); wings.visible = false; const wingM = new T.MeshPhysicalMaterial({ color: 0x3d0a1c, roughness: .55, sheen: 1, sheenColor: new T.Color(0xff5a7c), sheenRoughness: .4, side: T.DoubleSide, emissive: 0x3a0512, emissiveIntensity: .5 });
  for (const s of [-1, 1]) { const w = new T.Group(); w.s = s; wings.add(w); const tips = [[.75, 1.28], [1.62, .98], [1.74, .28], [1.30, -.28]], root0 = [.10, 0], wrist = [.62, .92];
    const ring = (u, v) => { const F = [[.08, -.30], tips[3], tips[2], tips[1], tips[0]], n = 4, q = min(n - .0001, u * n), i = q | 0, f = q - i, sc = 1 - .20 * sin(f * PI), bx = mix(F[i][0], F[i + 1][0], f), by = mix(F[i][1], F[i + 1][1], f), ox = mix(root0[0], wrist[0], smooth(0, .75, u)), oy = mix(root0[1], wrist[1], smooth(0, .75, u)); return [s * mix(ox, ox + (bx - ox) * sc, v), mix(oy, oy + (by - oy) * sc, v), -.16 * v * v - .05 * sin(f * PI) * v]; };
    mesh(sheet(ring, 48, 10), wingM, w); const bn = (a, b, r) => mesh(taper([[s * a[0], a[1], .01], [s * (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .05, -.02], [s * b[0], b[1], -.16]], t => mix(r, .008, t), 20, 8), robeM, w); bn(root0, wrist, .05); for (const q of tips) bn(wrist, q, .026); const cl = mesh(new T.ConeGeometry(.03, .16, 10), G, w); cl.position.set(s * wrist[0], wrist[1] + .08, 0); weld(w); }
  pin(wings, new Set(wings.children));

  // monocle
  const mono = new T.Group(); mono.position.set(EYE[0] + .005, EYE[1] - .005, EYE[2] + .315); mono.rotation.y = .16; head.add(mono);
  mesh(new T.TorusGeometry(.262, .020, 14, 80), G, mono);
  const lens = new T.Mesh(new T.CircleGeometry(.255, 48), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .05, roughness: 0, clearcoat: 1, envMapIntensity: .5, depthWrite: false })); mono.add(lens);
  mesh(taper([[.25, -.06, 0], [.40, -.30, -.10], [.42, -.62, -.18], [.30, -.86, -.20]], t => .0085 + .004 * abs(sin(t * 90)), 150, 7), G, mono); weld(mono);

  // arms
  const handSDF = curl => (x, y, z) => {
    let d = ell(x, y, z, 0, -.10, 0, .115, .125, .075);
    for (const [fx, l] of [[-.085, .15], [0, .18], [.085, .15]]) { const a = [fx * .9, -.18, 0], b = [fx * 1.25, -.18 - l * (curl ? .35 : .62), curl ? .085 : .025], e = curl ? [fx * 1.2, -.15, .155] : [fx * 1.45, -.18 - l, .055]; d = smin(d, min(cap(x, y, z, a, b, .050, .047), cap(x, y, z, b, e, .047, .052)), .035); }
    return smin(d, curl ? cap(x, y, z, [-.07, -.07, .02], [.02, -.10, .15], .047, .045) : cap(x, y, z, [.08, -.06, .02], [.19, -.12, .06], .047, .050), .04);
  };
  const handL = mesher(handSDF(false), [-.24, -.46, -.14], [.30, .08, .18], .021), handR = mesher(handSDF(true), [-.24, -.40, -.14], [.26, .08, .25], .021);
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new T.Group(); sh.position.set(s * .50, 1.06, .10); body.add(sh); sh.s = s;
    const up = new T.Group(); sh.add(up);
    mesh(taper([[0, .02, -.02], [s * .13, -.10, .05], [s * .23, -.24, .17], [s * .28, -.34, .33]], t => mix(.165, .185, smooth(.2, 1, t)) * (t < .04 ? .7 : 1), 40, 22), robeM, up);
    const wr = new T.Group(); wr.position.set(s * .285, -.35, .35); wr.rotation.set(-.95, s * .25, 0); up.add(wr);
    const cg = new T.TorusGeometry(.155, .055, 14, 48); cg.rotateX(PI / 2); const cf = fur(cg, .05, 10, true, [7, 2]); coats.push(cf); wr.add(cf);
    const hnd = new T.Group(); hnd.position.y = -.03; wr.add(hnd);
    const m = mesh(s > 0 ? handL : handR, skin, hnd); m.scale.set(s > 0 ? 1.12 : -1.12, 1.12, 1.12); if (s < 0) m.scale.x = 1.12;
    arms.push({ sh, up, wr, hnd, s });
  }
  // sceptre, held by his right hand
  const sc = new T.Group(); arms[0].hnd.add(sc); sc.position.set(0, -.16, .115);
  sc.add(lathe([[0, -.52], [.03, -.51], [.045, -.47], [.02, -.43], [.022, -.3], [.034, -.27], [.022, -.24], [.022, .45], [.05, .48], [.026, .52], [.03, .58], [.085, .66], [.06, .70], [0, .70]], G, 28));
  const planet = mesh(new T.SphereGeometry(.15, 40, 30), new T.MeshPhysicalMaterial({ roughness: .18, clearcoat: 1, clearcoatRoughness: .05, map: tex(256, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h);['#d8fff4', '#4fe0c8', '#bff5e4', '#1fa394', '#8ff0da', '#0f6f72', '#6fe0cc'].forEach((q, i, a) => g.addColorStop(i / (a.length - 1), q)); c.fillStyle = g; c.fillRect(0, 0, w, h); }), emissive: 0x2ff0cc, emissiveIntensity: .5 }), sc); planet.position.y = .84;
  const halo = mesh(new T.TorusGeometry(.245, .020, 8, 64), G, sc); halo.position.y = .84; halo.scale.z = .35; halo.rotation.set(PI / 2 - .38, .25, 0); weld(sc, [planet]);

  weld(body, [neck, medal, wings, chain, ...coats, ...arms.map(a => a.sh)]);
  for (const o of [P, body, head, hat, medal, planet, ...eyes, ...lids, ...lows, ...brows, ...tash, ...ants]) live.add(o); for (const a of arms) live.add(a.up).add(a.wr).add(a.hnd); pin(P, live); for (const o of [S, key, key.target, rim, rim.target, rim2, fill]) pin(o, o === S ? { has: q => q !== S } : new Set());
  const v3 = new T.Vector3(), orbAt = v => planet.getWorldPosition(v);
  const arena = window.Arena(K, S, { skin: () => skinMat({ skin: new T.Color(0x8a1f78), glow: new T.Color(0xa02a9a), nm: U.nm }), orb: orbAt, sfx: n => opts.sfx?.(n), manual });
  const sparkle = (c = [0x2ff0cc, 0xffe08a, 0xffffff]) => { arena.burst(orbAt(v3), c, 70, 2.6, 1.4, .08, 1.3); hall.cast(); };

  /* ---------- acting ---------- */
  const cur = { lid: .2, low: 0, smile: .7, open: 0, brow: 0, bt: 0, tilt: 0, nod: 0, l0: 0, l1: 0, out: 0, r0: 0, lx: 0, ly: 0, talk: 0, hop: 0 };
  const vel = {}; const spring = (k, to, dt, st = 90, da = 14) => { vel[k] = (vel[k] || 0) + ((to - cur[k]) * st - (vel[k] || 0) * da) * dt; cur[k] += vel[k] * dt; };
  let batT = 0, twirl = 9; let eyeNow = 'ember', glow = .3, shake = 0, shakeT = 9, lev = 0, levTo = 0, hatT = 9, fid = 9, rig = 'full', flash = [0, new T.Color(1, 1, 1)], fade = opts.intro ? 0 : 1, introT = opts.intro ? 0 : 99, faint = 0, faintTo = 0;
  let mood = 'calm', until = 0, base = 'calm', t = 0, talking = false, look = [0, 0], calmTo = 0, calmK = 0, ptr = null, lookT = -9, blink = 2, bt = 9, tapT = 9, pokes = 0, hopT = 9, W = 1, Hh = 1, night = false;

  function step(dt) {
    if (ptr) track(); t += dt; if (mood !== base && t > until) mood = base;
    const m = MOODS[mood] || MOODS.calm, dn = mood === 'dance' ? 1 : 0, bp = t * 2 * PI * 2, bar = dn ? (t * .5 | 0) % 4 : -1;             // 120 beats a minute
    if (mood === 'calm' && !talking && rig === 'full') { fid -= dt; if (fid < 0) { fid = (11 + Math.random() * 14) * (1 + calmTo); const q = Math.random(); if (q < .3) { mood = 'yawn'; until = t + 2.4; } else if (q < .6) { batT = calmTo ? 0 : 3.2; } else if (q < .8) { twirl = 0; } else { mood = 'proud'; until = t + 2.5; } } } batT -= dt; twirl += dt;
    const idle = t - lookT > 4; let gx = idle ? .35 * sin(t * .37) * smooth(.2, .8, abs(sin(t * .21))) : look[0], gy = idle ? .12 * sin(t * .29 + 1) : look[1];
    if (batT > 0) { v3.copy(hall.batPos).project(cam); gx = clamp(v3.x * 1.4, -1, 1); gy = .7; } if (mood === 'think') { gx = -.45; gy = .5; } if (mood === 'sleep') { gx = 0; gy = -.3; }
    spring('lx', clamp(gx, -1, 1), dt, 60, 13); spring('ly', clamp(gy, -1, 1), dt, 60, 13);
    blink -= dt; if (blink < 0) { bt = 0; blink = 1.8 + Math.random() * 3.6; if (Math.random() < .18) blink = .22; } bt += dt;
    const bk = bt < .17 ? sin(bt / .17 * PI) : 0;
    spring('lid', m.lid, dt, 120, 18); spring('low', m.low, dt, 120, 18); spring('smile', m.smile, dt); spring('brow', m.brow + (talking ? .02 * sin(t * 5) : 0), dt); spring('bt', m.bt, dt);
    spring('tilt', m.tilt + (talking ? .03 * sin(t * 2.3) : 0) + dn * .16 * sin(bp / 2), dt); spring('nod', m.nod + (talking ? .03 * sin(t * 4.1) : 0), dt);
    const tk = talking ? max(0, .34 + .34 * sin(t * 17) * sin(t * 5.3 + 1) + .16 * sin(t * 29)) : 0; cur.talk += (tk - cur.talk) * min(1, dt * 26);
    spring('open', max(m.open * (talking ? .35 : 1), cur.talk * 1.0), dt, 320, 30);
    const wv = 0;
    spring('l0', m.L[0] + wv + dn * .5 * sin(bp / 2), dt, 70, 12); spring('l1', m.L[1], dt, 70, 12); spring('out', m.out || 0, dt, 70, 12); spring('r0', m.R[0] + dn * .35 * sin(bp / 2 + PI), dt, 70, 12);

    const L = clamp(max(cur.lid - cur.ly * .10, bk), -.15, 1);
    for (let i = 0; i < 2; i++) {
      lids[i].rotation.set(mix(-.82, .78, L), 0, (i ? -1 : 1) * .10); lows[i].rotation.set(PI + mix(.98, .62, clamp(max(cur.low, bk * .9, cur.lid > .9 ? 1 : 0))), 0, 0);
      eyes[i].rotation.set(-cur.ly * .34, cur.lx * .42 + (i ? -.035 : .035), 0);
      lids[i].glints[0].visible = L < .40; lids[i].glints[1].visible = L < .86 && cur.low < .42;
      const b = brows[i]; b.position.y = b.y0 + cur.brow - .05 * clamp(L) ; b.rotation.z = b.s * cur.bt * .9;
    }
    drawMouth(cur.smile, clamp(cur.open));
    const br = sin(t * 1.7);
    head.rotation.set(cur.nod - cur.ly * .10 + .012 * br, cur.lx * .30, cur.tilt + .012 * sin(t * .9));
    head.position.y = .62 + .010 * br;
    for (const g of tash) { g.rotation.z = g.s * ((twirl < 1.6 ? .22 * sin(twirl / 1.6 * PI) * sin(twirl * 22) : 0) + .025 * sin(t * 2.1 + g.s) + .07 * (cur.smile - .8) + .06 * cur.open); g.scale.y = 1 + .03 * sin(t * 1.3); }
    for (const g of ants) { g.rotation.set(-.04 + .05 * sin(t * 1.9 + g.s) - (vel.nod || 0) * .12, 0, -g.s * (.03 * sin(t * 1.5) - cur.brow * .9 + (mood === 'sad' ? .55 : mood === 'sleep' ? .4 : 0)) - (vel.tilt || 0) * .10 - (vel.lx || 0) * .02); }
    bulbM.emissiveIntensity = mood === 'think' ? 2.6 + 1.8 * sin(t * 8) : 1.0 + .25 * sin(t * 2); const gl = mood === 'cast' ? 2.6 : mood === 'think' ? 1.2 : mood === 'dance' ? 1.4 : .16; glow += (gl - glow) * min(1, dt * 5); eyeM.emissiveIntensity = glow + (introT < 3 ? 3.4 * smooth(.5, 1.1, introT) * (1 - smooth(2.0, 3, introT)) : 0); planet.material.emissiveIntensity = mood === 'cast' ? 2 : .22 + .08 * sin(t * 1.6);
    lev += (levTo - lev) * min(1, dt * 1.6); faint += (faintTo - faint) * min(1, dt * 5); hall.spin = 1 + lev * 7 + dn * 10; hall.rave = dn * (.5 + .5 * cos(bp)); if (wings.visible) for (const w of wings.children) w.rotation.set(0, w.s * (-.30 + .16 * sin(t * (lev > .2 ? 3 : 1.4)) + dn * .3 * sin(bp)), 0);
    hatT += dt; const hk = hatT < 1.5 ? sin(clamp(hatT / 1.1) * PI) : 0; hat.position.y = .925 + hk * 1.15 + (faintTo ? 0 : 0); hat.rotation.set(.10 + (hatT < 1.1 ? hatT / 1.1 * 2 * PI : 0), 0, -.17 + hk * .6);
    body.scale.set(1 - .006 * br, 1 + .010 * br, 1 - .006 * br);
    hopT += dt; const hp = hopT < .5 ? sin(hopT / .5 * PI) : 0; P.position.y = .20 * hp + lev * (.42 + .07 * sin(t * 1.4)) + dn * (bar === 2 ? .34 : .08) * abs(sin(bp / 2)); P.rotation.set(-faint * .16, bar === 1 ? smooth(0, 1, (t * .5) % 1) * 4 * PI : dn * (bar === 3 ? .7 : .25) * sin(bp / 4), faint * .22 * sin(faint * 2 + t * 3) + dn * .10 * sin(bp / 2)); P.position.x = dn * (bar === 3 ? .34 : .12) * sin(bp / 4);
    if (hopT < .75) { const q = hopT > .5 ? sin((hopT - .5) / .25 * PI) * .05 : 0; body.scale.y -= q; body.scale.x += q * .6; body.scale.z += q * .6; }
    tapT += dt; const tp = tapT < .55 ? sin(tapT / .55 * PI) : 0;
    const [ar, al] = arms;
    ar.up.rotation.set(-.10 - cur.r0 * .6 - tp * .42, .12, -.02 - cur.r0 * .10 + .02 * br);
    ar.hnd.rotation.set(0, 0, 0); ar.wr.rotation.set(.10 + cur.r0 * .6 + tp * .42, -.1, .06);
    al.up.rotation.set(-cur.l0 * .95 - cur.l1 * .1, -cur.l1 * .75, .05 + cur.l0 * .10 + cur.out * .95 + .02 * br); al.wr.rotation.set(-.95 - max(0, cur.l0) * .95 * clamp(1 - cur.out) - cur.l1 * .9, .25, (mood === 'wave' ? .35 * sin(t * 9 + .6) : 0) - cur.l1 * .3);
    planet.rotation.y = t * .5; medal.rotation.z = .04 * sin(t * 2) + dn * .25 * sin(bp / 2);
    if (hats.orbit.visible) for (let i = 0; i < 3; i++) { const q = orbs[i], a = t * (.9 - i * .22) + i * 2, r = i ? .46 : .36, k = i ? -.35 : .3; q.position.set(cos(a) * r, -sin(a) * r * sin(k), sin(a) * r * cos(k)); }
  }
  /* ---------- picture: glow, film colour, vignette ---------- */
  const RT = (w, h, s = -1) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: max(0, s), depthBuffer: s >= 0 }), rA = RT(8, 8, 4), b1 = RT(4, 4), b2 = RT(4, 4), b3 = RT(2, 2), b4 = RT(2, 2);
  const qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), qm = new T.Mesh(new T.PlaneGeometry(2, 2)); qm.frustumCulled = false; qs.add(qm); const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', SM = (u, f) => new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'varying vec2 v;' + f, depthTest: false, depthWrite: false, toneMapped: false });
  const brM = SM({ a: { value: null }, p: { value: new T.Vector2() } }, 'uniform sampler2D a;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)-.5,float(i/2)-.5)*2.;c+=min(texture2D(a,v+o*p).rgb,vec3(9.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.85,2.2,l),1.);}');
  const blM = SM({ a: { value: null }, p: { value: new T.Vector2() } }, 'uniform sampler2D a;uniform vec2 p;void main(){vec3 c=texture2D(a,v).rgb*.2270;c+=(texture2D(a,v+p*1.3846).rgb+texture2D(a,v-p*1.3846).rgb)*.3162;c+=(texture2D(a,v+p*3.2308).rgb+texture2D(a,v-p*3.2308).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
  const fiM = SM({ a: { value: null }, b: { value: null }, c: { value: null }, fl: { value: new T.Vector4() }, fd: { value: 1 }, t: { value: 0 }, as: { value: 1 }, aa: { value: 0 }, p: { value: new T.Vector2() } }, `uniform sampler2D a,b,c;uniform vec4 fl;uniform float fd,t,as,aa;uniform vec2 p;
vec3 sa(vec2 o){return texture2D(a,v+o*p).rgb;}float lu(vec3 c){return sqrt(dot(c/(1.+c),vec3(.3,.59,.11)));}
vec3 soft(vec3 m){vec3 q=sa(vec2(-1.,1.)),r=sa(vec2(1.,1.)),s=sa(vec2(-1.,-1.)),u=sa(vec2(1.,-1.));float M=lu(m),Q=lu(q),R=lu(r),S=lu(s),U=lu(u),lo=min(M,min(min(Q,R),min(S,U))),hi=max(M,max(max(Q,R),max(S,U)));if(hi-lo<max(.03,hi*.10))return m;vec2 d=vec2(Q+R-S-U,Q+S-R-U);d=clamp(d/(min(abs(d.x),abs(d.y))+max((Q+R+S+U)*.03125,.0078)),-8.,8.);vec3 A=.5*(sa(d*-.1667)+sa(d*.1667)),B=A*.5+.25*(sa(d*-.5)+sa(d*.5));float l=lu(B);return l<lo||l>hi?A:B;}

vec3 fit(vec3 x){vec3 p=x*(x+.0245786)-.000090537;vec3 q=x*(.983729*x+.4329510)+.238081;return p/q;}
void main(){vec2 d=v-.5;vec3 x=texture2D(a,v).rgb;if(aa>.5)x=soft(x);x+=texture2D(b,v).rgb*.22+texture2D(c,v).rgb*.34;x=mix(x,fl.rgb,fl.a);x*=1.55*fd;
x=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*x;x=fit(x);x=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x;x=clamp(x,0.,1.);
x=mix(12.92*x,1.055*pow(max(x,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,x));x*=mix(1.,smoothstep(.95,.30,length(d*vec2(mix(1.,as,.45),1.))),.55);x+=(fract(sin(dot(v*1000.+t,vec2(12.9898,78.233)))*43758.5453)-.5)*.022;gl_FragColor=vec4(x,1.);}`);
  const pass = (m, to) => { qm.material = m; R.setRenderTarget(to); R.render(qs, qc); };
  const bl = (a, b, x, y) => { blM.uniforms.a.value = a.texture; blM.uniforms.p.value.set(x * gk / a.width, y * gk / a.height); pass(blM, b); };
  let gk = 1, shN = 0;
  function frame() {
    if (lost) return; U.nm.getNormalMatrix(cam.matrixWorldInverse); R.info.reset(); if (manual) R.shadowMap.needsUpdate = true; if (R.shadowMap.needsUpdate) shN++; R.setRenderTarget(rA); R.render(S, cam);
    brM.uniforms.a.value = rA.texture; brM.uniforms.p.value.set(1 / rA.width, 1 / rA.height); pass(brM, b1);
    bl(b1, b2, 1, 0); bl(b2, b1, 0, 1); bl(b1, b3, 1, 0); bl(b3, b4, 0, 1); bl(b4, b3, 2, 0); bl(b3, b4, 0, 2); bl(b4, b3, 3, 0); bl(b3, b4, 0, 3);
    const f = fiM.uniforms; f.a.value = rA.texture; f.b.value = b1.texture; f.c.value = b4.texture; f.p.value.set(1 / rA.width, 1 / rA.height); f.fl.value.set(flash[1].r * 2, flash[1].g * 2, flash[1].b * 2, flash[0] * .5); f.fd.value = fade; f.t.value = t % 10; f.as.value = W / Hh; pass(fiM, null);
  }

  /* ---------- how much work to do: four rungs, the same room on each ---------- */
  const LEVEL = {          // samples, pixel ratio (phone, desk), shadow map, ms between shadows (quiet, busy), shells, mist, glow divisor, embers, cheap smoothing, fine skin
    high:   { ms: 4, dpr: [1.75, 1.5], sh: 1024, quiet: 30, busy: 0,  fur: 2, mist: 1, gk: 1, emb: 150, aa: 0, fine: 1 },
    medium: { ms: 2, dpr: [1.5, 1.25], sh: 1024, quiet: 45, busy: 28, fur: 1, mist: 1, gk: 1, emb: 150, aa: 0, fine: 1 },
    low:    { ms: 0, dpr: [1.15, 1],   sh: 512,  quiet: 90, busy: 45, fur: 0, mist: 0, gk: 2, emb: 80,  aa: 1, fine: 0 } };
  const RUNG = [['high', 1], ['medium', 1], ['low', 1], ['low', .8], ['low', .62]]; let rung = 0, auto = false, q = 1, lv = LEVEL.high, must = true, lost = false, sizedAt = -1e9, sized = '';
  function apply(n) {
    rung = n; const [name, k] = RUNG[n], was = lv; lv = LEVEL[name]; q = k; gk = 1 / lv.gk; FINE.value = lv.fine; for (const c of coats) c.shells(lv.fur); hall.level(lv);
    if (rA.samples !== lv.ms) { rA.samples = lv.ms; rA.dispose(); } if (key.shadow.mapSize.x !== lv.sh) { key.shadow.mapSize.set(lv.sh, lv.sh); key.shadow.map?.dispose(); key.shadow.map = null; } fiM.uniforms.aa.value = lv.aa; R.shadowMap.needsUpdate = true; must = true; if (was !== lv || sized) fit();
  }
  function guess() {                                       // a first bet from what the browser will say about the machine
    if (opts.low === true) return 2; if (manual) return 0; let g = ''; try { const gl = R.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); g = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''); } catch { }
    const mem = navigator.deviceMemory || 8, cpu = navigator.hardwareConcurrency || 4, phone = matchMedia('(pointer:coarse)').matches && min(screen.width, screen.height) < 820, pr = min(devicePixelRatio || 1, opts.dpr || 1.5), big = innerWidth * innerHeight * pr * pr > 4.2e6; let n;
    if (/swiftshader|llvmpipe|softpipe|basic render/i.test(g)) return 2;
    if (phone) n = mem <= 3 || cpu <= 4 || /Mali-[T4]|Mali-G[35]|Adreno[^\d]*[345]\d\d|PowerVR/i.test(g) ? 2 : 1;
    else if (/nvidia|geforce|rtx|gtx|quadro|radeon (rx|pro)|\barc\b|apple m\d/i.test(g)) n = 0;
    else if (/intel|iris|uhd|hd graphics|radeon|vega|adreno|mali/i.test(g)) n = big || mem <= 4 ? 2 : 1;
    else n = mem <= 4 || cpu <= 4 ? 1 : big ? 1 : 0;
    return n;
  }
  function fit(hard) {                                     // match the drawing to the canvas; does nothing when nothing changed
    const r = canvas.getBoundingClientRect(); W = max(1, r.width); Hh = max(1, r.height); boxN = 0;
    const cap = lv.dpr[W < 620 ? 0 : 1], pr = min(devicePixelRatio || 1, opts.dpr ? (rung ? min(opts.dpr, cap) : opts.dpr) : cap) * q, k = [W, Hh, pr, lv.gk].join(); if (k !== sized || hard) {
      sized = k; R.setPixelRatio(pr); R.setSize(W, Hh, false); const w = max(2, W * pr | 0), h = max(2, Hh * pr | 0), g = lv.gk; rA.setSize(w, h); for (const b of [b1, b2]) b.setSize(max(1, w / 4 / g | 0), max(1, h / 4 / g | 0)); for (const b of [b3, b4]) b.setSize(max(1, w / 8 / g | 0), max(1, h / 8 / g | 0)); must = true; }
    sizedAt = performance.now();
  }
  const size = () => { fit(); fr = null; aim(1); };
  let fr = null, px0 = 0, py0 = 0, par = [0, 0];
  const RIG = { full: [-.30, 3.72, 3.2], close: [1.20, 3.75, 2.7], duel: [-.42, 3.85, 4.7], runes: [-.25, 4.0, 5.3], focus: [.0, 4.1, 4.9], wisps: [-.2, 3.8, 3.2] };
  let room = null, boxN = 0; const hole = () => { if (manual || !room || --boxN < 0) { room = opts.frame?.(W, Hh) || { x: 0, y: 0, w: W, h: Hh }; boxN = 6; } return room; }, want = [0, 0, 0, 0];      // reading the page layout is slow: once every few frames
  function aim(k) {                                   // ease the camera so he fills the free part of the screen
    const f = hole(); let g = RIG[rig] || RIG.full; if (rig === 'full' && f.h < 330) g = RIG.close;
    const ww = max((g[1] - g[0]) * Hh / max(60, f.h), g[2] * Hh / max(60, f.w)), d = ww / 2 / Math.tan(cam.fov * PI / 360), still2 = 1 - calmK; want[0] = d; want[1] = (g[0] + g[1]) / 2; want[2] = W / 2 - (f.x + f.w / 2); want[3] = Hh / 2 - (f.y + f.h / 2); fr ||= want.slice(); for (let i = 0; i < 4; i++) fr[i] += (want[i] - fr[i]) * k;
    par[0] += (px0 - par[0]) * min(1, k * .7); par[1] += (py0 - par[1]) * min(1, k * .7); const yaw = still ? 0 : (par[0] * .10 + .02 * sin(t * .23)) * still2, D = fr[0], sh = still ? 0 : shake * Math.exp(-shakeT * 5) * still2;
    cam.aspect = W / Hh; cam.position.set(sin(yaw) * D + sh * sin(t * 71) * .12, fr[1] + D * .085 + par[1] * .22 * still2 + sh * sin(t * 93) * .12, cos(yaw) * D); cam.lookAt(0, fr[1], 0); cam.setViewOffset(W, Hh, fr[2], fr[3], W, Hh); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); S.fog.density = .30 / D; px = Hh / (2 * Math.tan(cam.fov * PI / 360)) * R.getPixelRatio();
  } let px = 800;
  const toScr = p => { const q = p.clone().project(cam); return { x: (q.x + 1) / 2 * W, y: (1 - q.y) / 2 * Hh }; }, toWorld = (x, y, z) => { const a = new T.Vector3(x / W * 2 - 1, 1 - y / Hh * 2, .5).unproject(cam).sub(cam.position); return cam.position.clone().addScaledVector(a, (z - cam.position.z) / a.z); };
  const track = () => { const r = canvas.getBoundingClientRect(), h = toScr(head.getWorldPosition(v3)); look[0] = (ptr[0] - r.left - h.x) / max(260, W * .30); look[1] = -(ptr[1] - r.top - h.y) / max(260, Hh * .36); lookT = t; ptr = null; };
  function world(dt) { shakeT += dt; calmK += (calmTo - calmK) * min(1, dt * 1.8); if (abs(calmTo - calmK) < .001) calmK = calmTo; hall.ease = calmK; flash[0] *= Math.exp(-dt * 6); if (introT < 99) { introT += dt * introV; fade = smooth(.1, 1.0, introT); hall.lit.value = smooth(1.2, 3.4, introT); const l = .04 + .96 * smooth(1.6, 3.6, introT); key.intensity = 150 * l; fill.intensity = .22 * l; rim.intensity = 150 * (.25 + .75 * l); if (introT > 5) introT = 99; } rim.color.copy(hall.tint.value).lerp(rimW, .35); rim2.color.copy(rim.color); hall.update(t, dt, px); arena.update(t, dt, px); }
  /* ---------- the loop: about 60 a second at most, 30 when he is only breathing, and watching how long frames really take ---------- */
  let raf = 0, last = 0, lastRaf = 0, on = !document.hidden, vis = true, ready = manual, introV = 1, stir = 0, shAt = -1e9, born = performance.now();
  let P0 = 1000 / 60;                                      // how often this browser calls us when nothing is in the way
  const raws = new Float64Array(32), rs = new Float64Array(32), fs = new Float64Array(90), sorted = new Float64Array(90); let rawN = 0, fN = 0, fSum = 0, hold = 0, stalls = 0, probe = 0, probed = -1e9, good = 0, risen = -1e9, wait = 20000, probeBuf = [];
  const forget = (ms = 700) => { fN = 0; fSum = 0; stalls = 0; hold = max(hold, performance.now() + ms); };
  const moving = () => mood === 'dance' || mood === 'cast' || hopT < .9 || tapT < .7 || hatT < 1.6 || shakeT < 1 || introT < 99 || abs(levTo - lev) > .02 || faint > .02 || arena.fast();
  const awake = () => moving() || arena.busy() || talking || mood !== base || batT > 0 || twirl < 1.7 || flash[0] > .02 || abs(calmTo - calmK) > .02;
  let best = 0; const fails = [0, 0, 0, 0, 0];             // a rung that has failed twice after being climbed to is left alone for the rest of the visit
  const lower = (now, n) => { if (rung >= RUNG.length - 1) return; if (now - risen < 15000) { wait = min(wait * 3, 9e5); if (++fails[rung] > 1) best = rung + 1; risen = -1e9; } good = 0; apply(n ?? rung + 1); forget(1200); };
  function note(now, ms, due) {                            // a rolling average of real frame times decides; one-off stalls and the first two seconds do not count
    if (!auto || now < hold) return; if (ms > 250) { if (++stalls < 4) { fN = 0; fSum = 0; return; } } else stalls = 0;
    fs[fN++] = ms / due; fSum += ms; if (fN < 90 && (fSum < 1500 || fN < 8)) return;
    const n = fN; for (let i = 0; i < n; i++) sorted[i] = fs[i]; const s = sorted.subarray(0, n).sort(), keep = max(4, n - Math.ceil(n * .1)); let a = 0; for (let i = 0; i < keep; i++) a += s[i]; a /= keep; const even = s[n * .9 | 0] - s[n * .1 | 0] < .35, gone = fSum; fN = 0; fSum = 0;
    if (a > 1.32) {
      if (even && a * due > 27 && a * due < 41 && P0 < 25 && now - probed > 12000) { probe = 6; probeBuf.length = 0; probed = now; return; }            // steady 30: a slow machine, or a browser held at 30? stop drawing for a blink and see
      lower(now, a > 2.6 && rung < 2 ? 2 : undefined);
    } else if (a < 1.08) { if (due > 25 && P0 < 25) return; good += gone; if (good > wait && rung > best && now - born > 12000 && !arena.busy()) { good = 0; risen = now; apply(rung - 1); forget(1200); } } else good = 0;
  }
  function beat(now) {                                     // learn the browser's own rhythm from the gaps between calls
    const d = now - lastRaf; lastRaf = now; if (d < 2 || d > 120) return; if (probe) { probeBuf.push(d); if (--probe) return; const s = probeBuf.slice(2).sort((a, b) => a - b), m = s[s.length >> 1]; if (m > 27 && m < 41) P0 = m; else lower(now); forget(); return; }
    raws[rawN++ % 32] = d; if (rawN % 32) return; for (let i = 0; i < 32; i++) rs[i] = raws[i]; rs.sort(); const m = rs[8]; if (m < P0 * .85) { P0 = max(4, m); forget(300); } else if (!ready && rs[4] > 30 && rs[28] < 37) P0 = m; else if (m < P0 * 1.12) P0 += (m - P0) * .5;
  }
  function loop(now) {
    raf = 0; if (!on || !vis || manual || lost) return; beat(now);
    if (!ready || probe && !must) { raf = requestAnimationFrame(loop); return; }
    if (awake()) stir = now; const n = max(1, Math.ceil((now - stir < 4000 ? 1000 / 60 : 1000 / 30) / P0 - .42)), due = n * P0, gap = now - last; if (gap < due - P0 * .5 && !must) { raf = requestAnimationFrame(loop); return; }
    if (wide && now - sizedAt > 140) { wide = false; fit(); } last = now; note(now, gap, due); let dt = min(.1, gap / 1000 || .016); const parts = Math.ceil(dt / .036); must = false;
    for (let i = 0; i < parts; i++) step(dt / parts); world(dt); aim(min(1, dt * 4.5)); if (now - shAt >= (moving() ? lv.busy : lv.quiet) - 4) { R.shadowMap.needsUpdate = true; shAt = now; } frame(); raf = requestAnimationFrame(loop);
  }
  const kick = () => { stir = performance.now(); if (!raf && !manual && !lost) { last = lastRaf = stir; forget(400); raf = requestAnimationFrame(loop); } };
  let wide = false; const ro = new ResizeObserver(() => { if (manual) { size(); frame(); return; } wide = true; stir = performance.now(); }); ro.observe(canvas.parentElement || canvas);
  const io = new IntersectionObserver(e => { vis = e[e.length - 1].isIntersecting; if (vis) kick(); }); io.observe(canvas);
  document.addEventListener('visibilitychange', () => { on = !document.hidden; if (on) kick(); else forget(); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; cancelAnimationFrame(raf); raf = 0; });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; reflect(); if (auto && rung < 2 && ready) rung++; apply(rung); R.shadowMap.needsUpdate = true; if (manual) frame(); else { ready = true; hold = performance.now() + 2000; kick(); } });
  addEventListener('pointermove', e => { px0 = e.clientX / innerWidth * 2 - 1; py0 = 1 - e.clientY / innerHeight * 2; ptr = [e.clientX, e.clientY]; stir = performance.now(); if (manual) track(); }, { passive: true });
  /* shaders: ask for them all at once and let the browser build them off the main thread before the first picture; what is hidden now follows later, so a game starts without a hitch */
  const shaders = list => { R.setRenderTarget(rA); const p = R.compileAsync({ traverse: f => list.forEach(f), traverseVisible() { } }, cam, S); R.setRenderTarget(null); return p; };
  const seen = root => { const a = []; root.traverseVisible(o => { if (o.material) a.push(o); }); return a; }, later = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 4000 }) : f => setTimeout(f, 200);
  function warm() {
    const t0 = performance.now(), go = () => { if (ready) return; ready = true; const now = performance.now(); if (introT < 99) introV = clamp(5 / max(2.5, 5 - (now - t0) / 1000), 1, 2); hold = now + 2000; last = now; must = true; R.shadowMap.needsUpdate = true; setTimeout(() => later(rest), introT < 99 ? 5500 : 2500); };
    Promise.race([shaders(seen(S)), new Promise(f => setTimeout(f, 6000))]).then(go, go);
  }
  function rest() {
    if (lost) return; const jobs = [...arena.prepare(), () => { const a = [], had = new Set(seen(S).map(o => o.material)); for (const g of [S, wings, ...Object.values(hats)]) g.traverse(o => { if (o.material && !had.has(o.material)) a.push(o); }); const gl = R.getContext(), par = gl.getExtension('KHR_parallel_shader_compile'); if (par) return shaders(a); for (const o of a) jobs.push(() => shaders([o])); }, () => arena.textures().forEach(x => R.initTexture(x))];
    const next = () => { if (lost || !jobs.length) return; if (arena.busy()) return setTimeout(next, 3000); hold = max(hold, performance.now() + 900); try { jobs.shift()(); } catch { } later(next); }; next();
  }
  const ray = new T.Raycaster();
  const aimRay = e => { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); return ray; };
  const hit = e => { const a = aimRay(e).intersectObjects([P], true)[0]; return a ? (() => { let o = a.object; while (o) { if (o === hat) return 'hat'; if (o === mono) return 'monocle'; if (o === sc) return 'sceptre'; if (tash.includes(o)) return 'tash'; if (o === head) return 'head'; o = o.parent; } return 'body'; })() : null; };

  const api = {
    mood(m, secs = 3) { if (!MOODS[m]) m = 'happy'; mood = m; until = t + secs; }, base(m) { base = m; if (mood !== 'think' || m !== 'think') mood = m; until = 0; },
    talk(v) { talking = v; }, tap(c) { tapT = 0; setTimeout(() => sparkle(c), 260); }, hop() { hopT = 0; }, hit,
    wear(o) {
      if (o.robe && ROBES[o.robe]) { robeM.color.set(ROBES[o.robe][0]); robeM.sheenColor.set(ROBES[o.robe][1]); }
      if (o.skin && SKINS[o.skin]) { U.skin.set(SKINS[o.skin][0]); U.glow.set(SKINS[o.skin][1]); }
      if (o.hat) putHat(o.hat); if (o.wings != null) { wings.visible = o.wings === 'bat'; wings.visible ? wings.parent || body.add(wings) : wings.removeFromParent(); } if (o.eyes && EYES[o.eyes] && o.eyes !== eyeNow) { eyeNow = o.eyes; eyeM.map.dispose(); eyeM.emissiveMap.dispose(); eyeM.map = irisOf(EYES[eyeNow]); eyeM.emissiveMap = irisOf(EYES[eyeNow], 1); } if (o.robe) uStar.value = o.robe === 'starlit' ? 1 : 0; if (o.monocle != null) mono.visible = !!o.monocle; kick();
    },
    arena, hall, rig(n) { rig = n; boxN = 0; stir = performance.now(); }, levitate(v) { levTo = v ? 1 : 0; }, faint(v) { faintTo = v ? 1 : 0; }, popHat() { hatT = 0; }, shake(v = 1) { shake = v; shakeT = 0; }, flash(c, a = .6) { if (still) return; flash[0] = a; flash[1].set(c); }, sparkle, orb: () => toScr(orbAt(v3)), toScr, pickRune: e => arena.runes.pick(aimRay(e)), follow(p) { look = [clamp((p.x - toScr(head.getWorldPosition(v3)).x) / 260, -1, 1), clamp(-(p.y - toScr(head.getWorldPosition(v3)).y) / 260, -1, 1)]; lookT = t; },
    bounds() { const f = hole(), a = toWorld(f.x, f.y + f.h, 1.9), b = toWorld(f.x + f.w, f.y, 1.9); return { x0: a.x, x1: b.x, y0: a.y, y1: b.y }; }, hitWisp(e) { const r = canvas.getBoundingClientRect(); return arena.wisps.hit(e.clientX - r.left, e.clientY - r.top, toScr, e.pointerType === 'mouse' ? 46 : 60); }, skipIntro() { if (introT < 4) introT = 4; },
    look(x, y) { look = [x, y]; lookT = t; }, resize() { size(); kick(); },
    /* 'auto' | 'high' | 'medium' | 'low': how hard to work the graphics */
    quality(n = 'auto') { if (auto ? !LEVEL[n] : n === RUNG[rung][0] && q === 1) return RUNG[rung][0]; auto = !LEVEL[n]; wait = 20000; good = best = 0; fails.fill(0); hold = 0; forget(1500); apply(auto ? guess() : n === 'high' ? 0 : n === 'medium' ? 1 : 2); if (!manual && ready && (!on || !vis)) frame(); else kick(); return RUNG[rung][0]; },
    qualityNow: () => RUNG[rung][0], get qualityAuto() { return auto; },
    /* less going on behind him, for reading */
    calm(v = true) { calmTo = v ? 1 : 0; stir = performance.now(); },
    get ready() { return ready; },
    /* for debugging: the cost of the last picture drawn */
    stats: () => ({ calls: R.info.render.calls, triangles: R.info.render.triangles, points: R.info.render.points, textures: R.info.memory.textures, geometries: R.info.memory.geometries, programs: R.info.programs.length, shadows: shN, quality: RUNG[rung].join(' x'), auto, browserMs: +P0.toFixed(1), pixels: rA.width + 'x' + rA.height, samples: rA.samples }),
    step(d) { step(d); world(d); aim(min(1, d * 4.5)); }, frame, size, get time() { return t; },
    SKINS, ROBES, still,
  };
  if (opts.manual) window.__p = api;
  { const n = { high: 0, medium: 1, low: 2 }[opts.quality]; auto = n == null && !(opts.low === true && !opts.quality); apply(n ?? guess()); }
  size(); if (!opts.intro) for (let i = 0; i < 30; i++) { step(.033); world(.033); } aim(1); if (manual) frame(); else { kick(); warm(); }
  return api;
}
window.Ploob = { mount, SKINS, ROBES };
})();
