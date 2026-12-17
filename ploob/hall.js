/* The moonlit hall: window, pillars, candles, mist, embers, bats, ledger, hourglass. window.Hall(K, S, opts) */
window.Hall = (K, S, o) => {
const { T, taper, sheet, tex, mesher, ell, smin, smax, cap, clamp, mix, smooth, G } = K, { sin, cos, PI, abs, min, max, random } = Math;
const time = { value: 0 }, tint = { value: new T.Color(0x3fe0c2) }, lit = { value: 1 }, FY = -.62;
const want = new T.Color(0x3fe0c2), H = new T.Group(); S.add(H);
let sd = 9; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const add = (g, m, par = H, sh = true) => { const q = new T.Mesh(g, m); q.castShadow = false; q.receiveShadow = sh; par.add(q); return q; };
const NOISE = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;

/* ---------- stone ---------- */
const brick = (bw, bh, base, w = 1024, h = 1024) => tex(w, h, c => {
  c.fillStyle = '#0a0809'; c.fillRect(0, 0, w, h);
  for (let y = 0, r = 0; y < h; y += bh, r++) for (let x = -bw * (r % 2 ? .5 : 0); x < w; x += bw) {
    const k = .62 + rnd() * .5, [R, g, b] = base; c.fillStyle = `rgb(${R * k | 0},${g * k | 0},${b * k | 0})`; c.beginPath(); c.roundRect(x + 4, y + 4, bw - 8, bh - 8, 9); c.fill();
    c.strokeStyle = 'rgba(255,240,225,.10)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 12, y + 6); c.lineTo(x + bw - 12, y + 6); c.stroke();
  }
  for (let i = 0; i < 9000; i++) { c.fillStyle = rnd() > .5 ? 'rgba(255,240,220,.05)' : 'rgba(0,0,0,.13)'; const s = 1 + rnd() * 5; c.fillRect(rnd() * w, rnd() * h, s, s); }
});
const wallT = brick(256, 128, [92, 78, 88]); wallT.wrapS = wallT.wrapT = T.RepeatWrapping; wallT.repeat.set(7, 10);
const floorT = brick(256, 256, [70, 60, 66]); floorT.wrapS = floorT.wrapT = T.RepeatWrapping; floorT.repeat.set(12, 12);
const stone = new T.MeshStandardMaterial({ color: 0x8d7f88, roughness: .82, envMapIntensity: .35 });
const wallG = (() => {                                      // nothing is drawn behind the window's solid glass
  const q = new T.Shape([[-22, -17], [22, -17], [22, 17], [-22, 17]].map(p => new T.Vector2(...p))), h = new T.Path(), w = 3.3 - .45, y0 = .87 - 17 + .45, at = v => .87 - 17 + v; h.moveTo(-w, y0); h.lineTo(-w, at(5.7)); h.lineTo(-1.75, at(7.9)); h.lineTo(0, at(8.95)); h.lineTo(1.75, at(7.9)); h.lineTo(w, at(5.7)); h.lineTo(w, y0); h.closePath(); q.holes.push(h);
  const g = new T.ShapeGeometry(q), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + 22) / 44, (p.getY(i) + 17) / 34); return g;
})();
const wall = add(wallG, new T.MeshStandardMaterial({ map: wallT, roughness: .95, envMapIntensity: .2 })); wall.position.set(0, 17 + FY, -7.4);
// a wet floor: slightly see-through, with upside-down copies of the lights beneath it
const floor = add(new T.PlaneGeometry(50, 40), new T.MeshPhysicalMaterial({ map: floorT, color: 0x9a8f96, roughness: .62, clearcoat: .12, clearcoatRoughness: .5, transparent: true, opacity: .80, envMapIntensity: .30 })); floor.rotation.x = -PI / 2; floor.position.set(0, FY, 8); floor.renderOrder = 1;

/* ---------- the great window: a moon, and his eleven others ---------- */
const WW = 6.6, WH = 9.9, WY = .25;
const arch = (c, w, h, p) => { const m = h * .40; c.beginPath(); c.moveTo(p, h - p); c.lineTo(p, m); c.quadraticCurveTo(p, h * .13, w / 2, p); c.quadraticCurveTo(w - p, h * .13, w - p, m); c.lineTo(w - p, h - p); c.closePath(); };
const winT = tex(1024, 1536, (c, w, h) => {
  c.clearRect(0, 0, w, h); arch(c, w, h, 8); c.save(); c.clip();
  let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0d2340'); g.addColorStop(.45, '#17606c'); g.addColorStop(.75, '#1d8a84'); g.addColorStop(1, '#0c2f38'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const mx = w / 2, my = h * .70, mr = w * .285;
  for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI; c.beginPath(); c.moveTo(mx, my); c.arc(mx, my, h, a, a + PI / 13 * .98); c.closePath(); c.fillStyle = i % 2 ? 'rgba(120,255,226,.10)' : 'rgba(4,16,36,.22)'; c.fill(); }
  for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(220,255,246,${.25 + rnd() * .6})`; c.beginPath(); c.arc(rnd() * w, rnd() * h * .55, 1 + rnd() * 3, 0, 7); c.fill(); }
  g = c.createRadialGradient(mx, my, mr * .8, mx, my, mr * 1.75); g.addColorStop(0, 'rgba(190,255,236,.75)'); g.addColorStop(1, 'rgba(120,255,230,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  g = c.createRadialGradient(mx - mr * .3, my - mr * .35, mr * .1, mx, my, mr); g.addColorStop(0, '#fffdf0'); g.addColorStop(.6, '#e2f7e4'); g.addColorStop(1, '#8fdccb'); c.fillStyle = g; c.beginPath(); c.arc(mx, my, mr, 0, 7); c.fill();
  c.save(); c.beginPath(); c.arc(mx, my, mr, 0, 7); c.clip(); for (let i = 0; i < 34; i++) { const a = rnd() * 7, q = Math.sqrt(rnd()) * mr, r = 8 + rnd() * 50; c.fillStyle = `rgba(60,140,130,${.06 + rnd() * .16})`; c.beginPath(); c.ellipse(mx + cos(a) * q, my + sin(a) * q, r, r * .8, a, 0, 7); c.fill(); } c.restore();
  for (let i = 0; i < 11; i++) { const a = PI + (i + .5) / 11 * PI, R = mr * 1.28, x = mx + cos(a) * R * 1.02, y = my + sin(a) * R * 1.22, r = 22 + 12 * sin(i * 2.3) ** 2, ph = i / 10 * 2 - 1; c.fillStyle = '#0a2c3a'; c.beginPath(); c.arc(x, y, r + 5, 0, 7); c.fill(); c.fillStyle = ['#ffd98a', '#ff9d7a', '#f5f6dc'][i % 3]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.fillStyle = 'rgba(8,30,44,.82)'; c.beginPath(); c.arc(x + ph * r * 1.7, y, r * 1.05, 0, 7); c.fill(); c.restore(); }
  c.fillStyle = '#061217'; c.beginPath(); c.moveTo(0, h); const sk = [[0, .86], [.05, .86], [.07, .79], [.09, .86], [.16, .87], [.17, .82], [.20, .75], [.23, .82], [.24, .88], [.36, .91], [.5, .93], [.66, .91], [.72, .87], [.73, .80], [.755, .73], [.78, .80], [.79, .87], [.86, .86], [.875, .80], [.90, .77], [.925, .80], [.93, .86], [1, .87]]; sk.forEach(p => c.lineTo(p[0] * w, p[1] * h)); c.lineTo(w, h); c.fill();
  c.fillStyle = '#ffc46b'; for (const [x, y] of [[.2, .83], [.2, .87], [.755, .81], [.752, .85], [.90, .84], [.07, .85]]) c.fillRect(x * w - 3, y * h, 6, 13);
  c.strokeStyle = '#0a0f12'; c.lineWidth = 7; for (let i = 0; i < 13; i++) { const a = i / 13 * 2 * PI + .12; c.beginPath(); c.moveTo(mx + cos(a) * mr, my + sin(a) * mr); c.lineTo(mx + cos(a) * h, my + sin(a) * h); c.stroke(); } c.lineWidth = 11; c.beginPath(); c.arc(mx, my, mr + 3, 0, 7); c.stroke(); c.lineWidth = 8; c.beginPath(); c.ellipse(mx, my, mr * 1.55, mr * 1.82, 0, 0, 7); c.stroke();
  c.restore(); arch(c, w, h, 12); c.lineWidth = 20; c.strokeStyle = '#090b0d'; c.stroke();
});
const winM = new T.MeshBasicMaterial({ map: winT, transparent: true, alphaTest: .4, toneMapped: false, fog: false });
const win = add(new T.PlaneGeometry(WW, WH), winM, H, false); win.position.set(0, WY + WH / 2, -7.2); win.renderOrder = -1;
const win2 = win.clone(); win2.scale.y = -1; win2.position.y = 2 * FY - win.position.y; H.add(win2);
for (const [p, r, z] of [[.12, .20, .1], [.48, .15, .28], [.80, .24, .10]]) {           // carved stone frame
  const w = WW / 2 + p, pts = [[-w, FY, z], [-w, 3.5, z], [-w, WY + WH * .62, z], [-w * .78, WY + WH * .80 + p * .5, z], [-w * .42, WY + WH * .935 + p, z], [0, WY + WH + p * 1.6, z], [w * .42, WY + WH * .935 + p, z], [w * .78, WY + WH * .80 + p * .5, z], [w, WY + WH * .62, z], [w, 3.5, z], [w, FY, z]];
  const m = add(taper(pts.map(q => [q[0], q[1], q[2] - 7.2]), () => r, 120, 10), stone); m.geometry.deleteAttribute('color');
}
const rayM = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { t: time, c: tint, l: lit }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;uniform float t,l;uniform vec3 c;${NOISE}void main(){float e=smoothstep(0.,.35,v.x)*smoothstep(1.,.65,v.x);float s=.45+.55*n2(vec2(v.x*9.+t*.12,t*.07));float a=e*s*pow(max(0.,v.y),1.2)*smoothstep(0.,.1,1.-v.y)*.075*l;gl_FragColor=vec4(mix(c,vec3(.8,1.,.92),.4)*a,1.);}` });
for (const [x, r, w] of [[-1.7, .30, 2.0], [.3, -.02, 2.4], [2.0, -.34, 1.9]]) { const m = add(new T.PlaneGeometry(w, 11), rayM, H, false); m.position.set(x * 1.5, 4.2, -3.9); m.rotation.set(-.62, 0, r); m.renderOrder = 4; }

/* ---------- pillars and banners ---------- */
const pr = (a, y) => { const base = .52 + .10 * abs(cos(a * 4)) ** .6, cp = smooth(8.6, 10.5, y) * .7, ft = smooth(.9, .0, y - FY) * .28; return base + cp + ft; };
const pilG = sheet((u, v) => { const a = -u * 2 * PI, y = FY + v * 13, r = pr(a, y); return [sin(a) * r, y, cos(a) * r]; }, 64, 26); const pil = new T.InstancedMesh(pilG, stone.clone(), 8);
{ const m = new T.Matrix4(); [[-4.6, -5.6], [4.6, -5.6], [-5.9, -2.4], [5.9, -2.4], [-7.4, 1.2], [7.4, 1.2], [-9.4, -5], [9.4, -5]].forEach(([x, z], i) => pil.setMatrixAt(i, m.makeTranslation(x, 0, z))); } pil.receiveShadow = true; pil.frustumCulled = false; H.add(pil);
const banT = tex(512, 1024, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#4a0618'); g.addColorStop(.5, '#8d1030'); g.addColorStop(1, '#4a0618'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.strokeStyle = c.fillStyle = '#d9a64e'; c.lineWidth = 9; c.strokeRect(26, -20, w - 52, h - 20); c.lineWidth = 3; c.strokeRect(44, -20, w - 88, h - 44);
  c.save(); c.translate(w / 2, h * .42); c.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI, r = i % 2 ? 150 : 182; c.lineTo(sin(a) * r, cos(a) * r); } c.closePath(); c.lineWidth = 6; c.stroke();
  c.beginPath(); c.moveTo(-74, -30); c.lineTo(-88, -104); c.lineTo(-44, -66); c.lineTo(0, -126); c.lineTo(44, -66); c.lineTo(88, -104); c.lineTo(74, -30); c.closePath(); c.fill(); c.fillRect(-74, -22, 148, 13);
  c.beginPath(); c.arc(-36, 26, 25, 0, 7); c.arc(36, 26, 25, 0, 7); c.fill(); c.fillStyle = '#4a0618'; c.beginPath(); c.arc(-36, 26, 11, 0, 7); c.arc(36, 26, 11, 0, 7); c.fill();
  c.lineWidth = 15; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, 68); c.bezierCurveTo(s * 34, 104, s * 92, 110, s * 98, 68); c.bezierCurveTo(s * 100, 46, s * 70, 46, s * 72, 66); c.stroke(); } c.restore();
});
const sway = m => { m.onBeforeCompile = s => { s.uniforms.uTm = time; s.vertexShader = 'uniform float uTm;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position;float dk=(1.-uv.y);transformed.z+=dk*(.16*sin(uTm*1.1+position.y*1.4+position.x)+.05*sin(uTm*2.3+position.x*5.));'); }; return m; };
const banM = sway(new T.MeshStandardMaterial({ map: banT, roughness: .85, side: T.DoubleSide, envMapIntensity: .5, userData: { local: true } }));
for (const s of [-1, 1]) { const b = add(sheet((u, v) => { const x = (u - .5) * 1.7, tip = (1 - v) < .0001 ? 0 : 0; return [x, v * 4.4 - (v < .12 ? (1 - abs(u - .5) * 2) * .5 * (1 - v / .12) : 0) + tip, .10 * sin(u * 9)]; }, 24, 34), banM); b.position.set(s * 4.75, 2.1, -4.75); b.rotation.y = -s * .22; }

/* ---------- dais with a turning circle of runes ---------- */
const obs = new T.MeshPhysicalMaterial({ color: 0x2c2329, roughness: .30, clearcoat: .7, clearcoatRoughness: .16, envMapIntensity: .75 });
K.lathe && [[1.56, 0, .2], [2.08, -.2, .2], [2.66, -.4, .22]].forEach(([r, y, h]) => { H.add(K.lathe([[0, y], [r - .03, y], [r, y - .03], [r, y - h * .72], [r + .03, y - h]], obs)); const t = add(new T.TorusGeometry(r + .004, .014, 6, 120), G); t.rotation.x = PI / 2; t.position.y = y - .075; });
const GL = [[0,0,0,8],[4,0,4,8],[0,4,4,0],[0,4,4,8],[0,0,4,4],[0,8,4,4],[2,0,2,8],[0,2,4,2],[0,6,4,6],[0,0,4,0],[0,8,4,8]];
const glyph = (c, k) => { let n = (k * 2654435761) >>> 0; c.beginPath(); for (let i = 0; i < 4; i++) { const q = GL[n % GL.length]; n = n / 7 | 0; c.moveTo(q[0] - 2, q[1] - 4); c.lineTo(q[2] - 2, q[3] - 4); } c.stroke(); if (k % 3 === 0) { c.beginPath(); c.arc(0, 0, 1.5, 0, 7); c.stroke(); } };
const ringT = tex(1024, 1024, (c, w) => { c.clearRect(0, 0, w, w); c.translate(w / 2, w / 2); c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 7; for (const r of [500, 392]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); } c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 372, 0, 7); c.stroke(); for (let i = 0; i < 30; i++) { c.save(); c.rotate(i / 30 * 2 * PI); c.translate(0, -446); c.scale(7.5, 7.5); c.lineWidth = .95; c.lineCap = 'round'; glyph(c, i + 3); c.restore(); } for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI, b = (i + 3) / 7 * 2 * PI; c.beginPath(); c.moveTo(sin(a) * 372, cos(a) * 372); c.lineTo(sin(b) * 372, cos(b) * 372); c.stroke(); } }, false);
const ringM = new T.MeshBasicMaterial({ map: ringT, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, color: 0x3fe0c2 });
const ring = add(new T.PlaneGeometry(3.08, 3.08), ringM, H, false); ring.rotation.x = -PI / 2; ring.position.y = .012; ring.renderOrder = 3;
const ring2 = add(new T.PlaneGeometry(8.2, 8.2), ringM, H, false); ring2.rotation.x = -PI / 2; ring2.position.y = FY + .012; ring2.renderOrder = 3;

/* ---------- flames ---------- */
const flameM = (a, b) => new T.ShaderMaterial({ userData: { local: true }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: time, l: lit, a: { value: new T.Color(a) }, b: { value: new T.Color(b) }, boost: { value: 1 } },
  vertexShader: `varying vec2 v;varying float h,k;uniform float t,l;void main(){v=uv;
#ifdef USE_INSTANCING
mat4 m=modelMatrix*instanceMatrix;
#else
mat4 m=modelMatrix;
#endif
vec4 c=m*vec4(0.,0.,0.,1.);h=fract(sin(dot(c.xz,vec2(12.9,78.2)))*437.5);float s=length(m[0].xyz);k=smoothstep(h*.8,h*.8+.2,l);vec4 q=viewMatrix*c;q.xy+=vec2(position.x,(position.y+.42)*(1.+.10*sin(t*11.+h*40.)))*s*(.2+.8*k);gl_Position=projectionMatrix*q;}`,
  fragmentShader: `varying vec2 v;varying float h,k;uniform float t,boost;uniform vec3 a,b;${NOISE}void main(){vec2 p=vec2((v.x-.5)*2.,v.y);float w=(n2(vec2(p.y*2.6-t*2.6,h*50.))-.5)*p.y;p.x+=w*.95;float r=.40*pow(max(0.,1.-p.y*1.12),.75)*smoothstep(-.02,.20,p.y);float d=abs(p.x)/max(r,.001);float body=smoothstep(1.,.15,d)*step(.0,r-.004);float core=smoothstep(.75,.0,d)*smoothstep(.75,.12,p.y);float halo=exp(-dot(vec2(p.x*1.5,(p.y-.32)*1.9),vec2(p.x*1.5,(p.y-.32)*1.9))*4.2)*.20;vec3 c=mix(b,a,core)*(body*.75+core*1.25)+b*halo*.55;gl_FragColor=vec4(c*k*boost,1.);}` });
const warm = flameM(0xffe7b0, 0xff6a1c), cold = flameM(0xd8fff2, 0x18d6b0), fG = new T.PlaneGeometry(1, 1);
const wax = new T.MeshPhysicalMaterial({ color: 0xb79f7d, roughness: .5, emissive: 0x5c2207, emissiveIntensity: .18, envMapIntensity: .4 });
const waxG = K.lathe([[0, 0], [1.1, 0], [1, .04], [.96, .5], [1.03, .86], [1.0, .97], [.86, 1], [.5, .955], [0, .95]], wax, 14).geometry;
const spots = []; { const N = 54; for (let i = 0; i < N; i++) { const side = i % 2 ? 1 : -1, tier = rnd(); let r, y; if (tier < .38) { r = 1.74 + rnd() * .22; y = -.2; } else if (tier < .72) { r = 2.24 + rnd() * .28; y = -.4; } else { r = 2.95 + rnd() * 1.5; y = FY; } const a = side * (.62 + rnd() * 1.9); spots.push([sin(a) * r, y, cos(a) * r * .95, .045 + rnd() * .045, .12 + rnd() * (tier > .72 ? .75 : .42)]); } }
const waxI = new T.InstancedMesh(waxG, wax, spots.length), flI = new T.InstancedMesh(fG, warm, spots.length * 2), M = new T.Matrix4();
spots.forEach(([x, y, z, r, h], i) => { waxI.setMatrixAt(i, M.makeScale(r, h, r).setPosition(x, y, z)); const s = .30 + r * 2.4; flI.setMatrixAt(i, M.makeScale(s, s, s).setPosition(x, y + h - .02, z)); const s2 = s * .9; flI.setMatrixAt(spots.length + i, M.makeScale(y === FY ? s2 : .0001, y === FY ? s2 : .0001, s2).setPosition(x, 2 * FY - y - h - .25, z)); });
waxI.receiveShadow = true; waxI.frustumCulled = flI.frustumCulled = false; flI.renderOrder = 5; H.add(waxI, flI);
const FN = 16, air = Array.from({ length: FN }, (_, i) => { const s = i % 2 ? 1 : -1; return [s * (2.1 + rnd() * 2.6), 2.6 + rnd() * 3.6, -3.6 + rnd() * 4.2, rnd() * 7]; });
const waxA = new T.InstancedMesh(waxG, wax, FN), flA = new T.InstancedMesh(fG, cold, FN); waxA.frustumCulled = flA.frustumCulled = false; flA.renderOrder = 5; H.add(waxA, flA);
const L1 = new T.PointLight(0xff8a3c, 16, 9, 2), L2 = L1.clone(); L1.position.set(-2.5, .75, 1.2); L2.position.set(2.5, .75, .9); H.add(L1, L2);

/* ---------- mist and embers ---------- */
const mistM = new T.ShaderMaterial({ userData: { local: true }, transparent: true, depthWrite: false, uniforms: { t: time, c: tint, thin: { value: 0 } }, vertexShader: 'attribute vec2 lay;varying vec2 v;varying float o,k;uniform float thin;void main(){v=uv;o=lay.x;k=mix(1.+.45*thin,1.-thin,lay.y);gl_Position=k<.01?vec4(2.,2.,2.,1.):projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;varying float o,k;uniform float t;uniform vec3 c;${NOISE}void main(){vec2 p=vec2(v.x*7.+t*.10+o*3.,v.y*2.2-t*.04);float n=n2(p)*.6+n2(p*2.3+t*.07)*.4;float a=smoothstep(.28,.85,n)*pow(max(0.,1.-v.y),1.6)*smoothstep(0.,.12,v.y+.06)*smoothstep(0.,.12,v.x)*smoothstep(1.,.88,v.x);gl_FragColor=vec4(mix(vec3(.035,.045,.055),c*.10,.5),a*.6*k);}` });
for (const zs of [[-6, -4, -2], [1.9, 3.4]]) {               // two draws, back to front; two of the five layers can fade away on weak machines
  const g = new T.BufferGeometry(), p = [], uv = [], o = [], ix = []; zs.forEach((z, i) => { const h = z > 1 ? 1.15 : 2.6, y = FY + (z > 1 ? .5 : 1.2); for (const [a, b] of [[0, 1], [1, 1], [0, 0], [1, 0]]) { p.push(20 * (a - .5), y + h * (b - .5), z - zs[1]); uv.push(a, b); o.push(z, z === -4 || z === 3.4 ? 1 : 0); } ix.push(...[0, 2, 1, 2, 3, 1].map(q => q + i * 4)); });
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('lay', new T.Float32BufferAttribute(o, 2)); g.setIndex(ix); const m = add(g, mistM, H, false); m.position.z = zs[1]; m.renderOrder = 6; }
const EN = 150, eG = new T.BufferGeometry(), eA = new Float32Array(EN * 3), eB = new Float32Array(EN); for (let i = 0; i < EN; i++) { eA[i * 3] = (random() - .5) * 13; eA[i * 3 + 1] = random() * 8; eA[i * 3 + 2] = -5 + random() * 8; eB[i] = random(); } eG.setAttribute('position', new T.BufferAttribute(eA, 3)); eG.setAttribute('k', new T.BufferAttribute(eB, 1));
const embM = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, c: tint, px: { value: 800 }, l: lit }, vertexShader: 'attribute float k;varying float q;varying float b;uniform float t,px;void main(){q=k;vec3 p=position;p.y=mod(p.y+t*(.10+k*.28),8.)-.6;p.x+=sin(t*.5+k*40.)*.35;p.z+=cos(t*.4+k*30.)*.3;b=(.35+.65*sin(t*(1.+k*3.)+k*50.))*smoothstep(-.6,.3,p.y)*smoothstep(7.4,5.,p.y);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=px*(.016+.03*k*k)/-m.z*2.;}', fragmentShader: 'varying float q;varying float b;uniform float l;uniform vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.2)*max(0.,b)*l;gl_FragColor=vec4(mix(vec3(1.,.48,.14),c,step(.45,q))*a*1.3,1.);}' });
const emb = new T.Points(eG, embM); emb.frustumCulled = false; emb.renderOrder = 7; H.add(emb);

/* ---------- bats ---------- */
const BN = 9, wingS = new T.Shape(); wingS.moveTo(0, .05); wingS.quadraticCurveTo(.18, .16, .42, .12); wingS.quadraticCurveTo(.36, .02, .37, -.07); wingS.quadraticCurveTo(.28, -.01, .22, -.10); wingS.quadraticCurveTo(.14, -.02, .0, -.07);
const batM = new T.MeshBasicMaterial({ color: 0x07090c, side: T.DoubleSide, fog: false }), wG = new T.ShapeGeometry(wingS, 5), bats = [0, 1].map(() => { const b = new T.InstancedMesh(wG, batM, BN); b.frustumCulled = false; H.add(b); return b; }), batB = new T.InstancedMesh(new T.SphereGeometry(.055, 8, 6).scale(.8, 1.2, 1), batM, BN); batB.frustumCulled = false; H.add(batB);
const bq = Array.from({ length: BN }, (_, i) => [rnd() * 7, .5 + rnd() * .5, 2.2 + rnd() * 2.4, rnd() * 7, 1 + rnd() * .7]), E1 = new T.Matrix4(), E2 = new T.Matrix4(), Eu = new T.Euler(), batPos = new T.Vector3();

/* ---------- skulls, the ledger, the hourglass ---------- */
const skG = mesher((x, y, z) => { const ax = abs(x); let d = ell(x, y, z, 0, .08, 0, .20, .19, .22); d = smin(d, ell(x, y, z, 0, -.10, .09, .115, .10, .11), .08); d = smin(d, ell(ax, y, z, .11, -.02, .13, .07, .05, .07), .05); d = smax(d, -ell(ax, y, z, .082, .035, .215, .062, .066, .09), .02); d = smax(d, -ell(x, y, z, 0, -.045, .225, .022, .034, .05), .015); for (const t of [-.05, 0, .05]) d = smax(d, -cap(x, y, z, [t, -.13, .21], [t, -.20, .18], .007, .007), .012); return d; }, [-.26, -.25, -.28], [.26, .32, .28], .019);
const boneM = new T.MeshPhysicalMaterial({ color: 0xcbb898, roughness: .55, clearcoat: .2, envMapIntensity: .5 });
for (const [x, y, z, r, s] of [[-1.86, -.02, .72, .22, 1.0], [2.30, -.18, .72, -.3, 1.1], [-2.42, -.2, -.1, .35, .85]]) { const k = add(skG, boneM); k.position.set(x, y, z); k.rotation.y = r; k.scale.setScalar(s); k.castShadow = true; for (const q of [-1, 1]) { const e = add(new T.SphereGeometry(.022, 8, 6), ringM, k, false); e.position.set(q * .082, .035, .155); } }
const pageT = tex(512, 640, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#a98a5e'); g.addColorStop(.16, '#ead7ae'); g.addColorStop(1, '#d9c08d'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = '#4e2a18'; c.lineCap = 'round'; for (let y = 0; y < 13; y++) { let x = 64; while (x < w - 60) { c.save(); c.translate(x, 74 + y * 42); c.scale(2.6, 2.6); c.lineWidth = .9; glyph(c, (y * 31 + x) | 0); c.restore(); x += 19; } } });
const book = new T.Group(); book.position.set(-1.92, 1.95, .35); book.rotation.set(.62, .42, .05); H.add(book); const pageM = new T.MeshStandardMaterial({ map: pageT, roughness: .8, side: T.DoubleSide, emissive: 0xffffff, emissiveMap: pageT, emissiveIntensity: .16 }), hideM = new T.MeshPhysicalMaterial({ color: 0x4b0d1e, roughness: .5, clearcoat: .3 });
const blkM = new T.MeshStandardMaterial({ color: 0xd2b988, roughness: .9 }), pg = (s, lift) => sheet((u, v) => { const x = u * .46; return [s * x, (v - .5) * .60, .05 + lift * sin(min(1, u * 1.7) * PI) * .07 - u * .02]; }, 14, 2);
for (const s of [-1, 1]) { const cv = add(new T.BoxGeometry(.50, .66, .02), hideM, book); cv.position.set(s * .25, 0, -.008); add(pg(s, 1), pageM, book); const blk = add(new T.BoxGeometry(.45, .59, .04), blkM, book); blk.position.set(s * .23, 0, .018); for (const q of [-1, 1]) { const g = add(new T.BoxGeometry(.07, .07, .028), G, book); g.position.set(s * .475, q * .305, -.006); } }
const flip = new T.Group(); flip.position.z = .05; book.add(flip); add(pg(1, .6), pageM, flip); let flipT = 9;

const hg = new T.Group(); hg.position.set(1.95, 1.55, .5); hg.visible = false; H.add(hg); const hr = y => .07 + .36 * Math.pow(abs(sin(clamp(abs(y) / .78) * PI * .62)), .8);
{ const pts = []; for (let i = 0; i <= 40; i++) { const y = -.80 + i * .04; pts.push([hr(y) + .02, y]); } const gl = K.lathe(pts, new T.MeshPhysicalMaterial({ color: 0xd8fff6, transparent: true, opacity: .16, roughness: .02, clearcoat: 1, envMapIntensity: 2, side: T.BackSide, depthWrite: false }), 48); gl.castShadow = false; gl.renderOrder = 5; hg.add(gl); { const f = gl.clone(); f.material = gl.material.clone(); f.material.side = T.FrontSide; f.renderOrder = 5; hg.add(f); } for (const s of [-1, 1]) { hg.add(K.lathe([[0, s * .80 - .05], [.50, s * .80 - .05], [.54, s * .80], [.50, s * .80 + .05], [0, s * .80 + .05]], G, 48)); } for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, p = K.lathe([[.0, -.80], [.028, -.8], [.02, -.4], [.04, 0], [.02, .4], [.028, .8], [0, .8]], G, 12); p.position.set(sin(a) * .47, 0, cos(a) * .47); hg.add(p); } }
const sandM = new T.MeshStandardMaterial({ color: 0xffc46b, emissive: 0xff9a2e, emissiveIntensity: .75, roughness: .9 }), sandTop = add(new T.BufferGeometry(), sandM, hg), sandBot = add(new T.BufferGeometry(), sandM, hg), stream = add(new T.CylinderGeometry(.012, .016, .8, 8), sandM, hg); stream.position.y = -.38; let sandP = -1;
function sand(p) { if (abs(p - sandP) < .002) return; sandP = p; const mk = (a, b, cone) => { const q = []; q.push(new T.Vector2(0, a)); const n = 14; for (let i = 0; i <= n; i++) { const y = mix(a, b, i / n); q.push(new T.Vector2(hr(y) * .95, y)); } q.push(new T.Vector2(0, b + cone)); return new T.LatheGeometry(q, 36); }; sandTop.geometry.dispose(); sandBot.geometry.dispose(); const u = Math.cbrt(1 - p), d = 1 - Math.cbrt(1 - p); sandTop.geometry = mk(.03, .03 + .62 * u, -.10 * u); sandTop.visible = p < .995; sandBot.geometry = mk(-.745, -.745 + .60 * d + .004, .10 * smooth(0, .1, p)); sandBot.visible = p > .004; }

/* join what stands still, and draw the far walls last so that nothing hidden behind him is ever lit */
K.weld(book, [flip]); K.weld(hg, [sandTop, sandBot, stream]); K.weld(H, [floor, ring, ring2, book, hg]);
H.traverse(q => { if (q.material && !q.material.transparent) q.renderOrder = q === wall ? 2 : 1; }); K.pin(H, new Set([ring, ring2, book, flip, hg])); flip.matrixWorldAutoUpdate = hg.matrixWorldAutoUpdate = false;
const dimmed = [wall.material, stone, pil.material, banM].map(m => [m, m.color.clone()]); let dimAt = 0, tb = 0, te = 0, thinTo = 0;
const sv = new T.Vector3(.055, .34, .055), bv = new T.Vector3(), wc = new T.Color(), white = new T.Color(1, 1, 1);
const api = {
  time, tint, lit, flames: { warm, cold, geo: fG, make: flameM }, glyph, ring, ringM, book, hg, batPos, rave: 0, spin: 1, ease: 0, sand, winM, cast() { flipT = 0; },
  color(c) { want.set(c); },
  hourglass(on) { hg.visible = hg.matrixWorldAutoUpdate = on; },
  level(q) { thinTo = q.mist ? 0 : 1; eG.setDrawRange(0, q.emb); },
  update(t, dt, px) {
    const ez = api.ease; tb += dt * ez * .6; te += dt * ez * .7; if (ez !== dimAt) { dimAt = ez; for (const [m, c] of dimmed) m.color.copy(c).multiplyScalar(1 - .26 * ez); }
    const th = mistM.uniforms.thin; if (th.value !== thinTo) { th.value += (thinTo - th.value) * min(1, dt * 2); if (abs(th.value - thinTo) < .01) th.value = thinTo; }
    embM.uniforms.t.value = t - te; time.value = t; tint.value.lerp(want, min(1, dt * 2.4)); embM.uniforms.px.value = px; const l = lit.value, rv = api.rave;
    ringM.color.copy(tint.value).multiplyScalar((.42 + .14 * sin(t * 1.7) + rv * .7) * l * (1 - .3 * ez)); ring.rotation.z += dt * .12 * api.spin; ring2.rotation.z -= dt * .05 * api.spin;
    const wb = (.03 + .40 * smooth(.35, 1, l)) * (1 - .28 * ez); winM.color.setRGB(wb, wb, wb).multiply(wc.copy(tint.value).multiplyScalar(1.5 + rv).lerp(white, .42)); const fk = sin(t * 13) * .05 + sin(t * 7.3) * .07 + sin(t * 23) * .04;
    L1.intensity = 11 * l * (1 + fk); L2.intensity = 10 * l * (1 - fk * .8); cold.uniforms.boost.value = 1 + rv * 1.2;
    for (let i = 0; i < FN; i++) { const c = air[i], x = c[0], y = c[1], z = c[2], p = c[3], yy = y + .14 * sin(t * .7 + p) + rv * .25 * abs(sin(t * 2 * PI + p)); M.makeRotationZ(.05 * sin(t * .5 + p)).scale(sv).setPosition(x, yy, z); waxA.setMatrixAt(i, M); flA.setMatrixAt(i, M.makeScale(.42, .42, .42).setPosition(x, yy + .33, z)); } waxA.instanceMatrix.needsUpdate = flA.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < BN; i++) { const c = bq[i], p = c[0], sp = c[1], r = c[2], q = c[3], sc = c[4], bt = t - tb, a = bt * sp * .55 * (1 + rv) + p, x = sin(a) * r * 1.7, y = 3.9 + sin(a * 1.7 + q) * 1.3, z = -4.6 + cos(a) * 1.5, f = sin(bt * (11 + sp * 5) + p) * .9; Eu.set(-.15, Math.atan2(cos(a) * 1.7, -sin(a)) * .35, sin(a * 1.7) * .25); E1.makeRotationFromEuler(Eu).scale(bv.set(sc, sc, sc)).setPosition(x, y + f * -.05, z); if (!i) batPos.set(x, y, z); batB.setMatrixAt(i, E1); bats[0].setMatrixAt(i, E2.makeRotationY(-f).premultiply(E1)); bats[1].setMatrixAt(i, E2.makeRotationY(f).scale(bv.set(-1, 1, 1)).premultiply(E1)); } bats[0].instanceMatrix.needsUpdate = bats[1].instanceMatrix.needsUpdate = batB.instanceMatrix.needsUpdate = true;
    book.position.y = 1.95 + .07 * sin(t * 1.1); book.rotation.z = .05 + .03 * sin(t * .8); flipT += dt; const f = flipT < 1.6 ? (flipT * 2.4) % 1 : 1; flip.visible = flip.matrixWorldAutoUpdate = flipT < 1.6; flip.rotation.y = -PI * smooth(0, 1, f); pageM.emissiveIntensity = .05 + (flipT < 1.8 ? .55 : 0) * smooth(1.8, 1, flipT);
    if (hg.visible) { hg.position.y = 1.55 + .06 * sin(t * 1.3); hg.rotation.y = t * .25; }
  },
};
sand(0); return api;
};
