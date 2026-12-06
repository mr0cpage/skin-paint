import { S } from './session.js';
import { api } from './api.js';
import { CHARACTERS } from './characters.js';
import { current as lang } from './i18n.js';

const HERE = new URL('./skin-paint/', import.meta.url).href, SIDE = 512, AREA = SIDE * SIDE, root = document.documentElement;
const MN = () => window.__menu, GM = () => window.__game, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }, esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
const LOOKS = { chunky: { cell: 8, name: 'Chunky' } };
const START = ['nova', 'dash', 'pulse', 'ace', 'scout', 'finn', 'grim'];
const PALETTE = ['#ffffff', '#c9d1dc', '#7d8797', '#2b303b', '#111318', '#e5383b', '#ff7a1a', '#ffc93c', '#f6ee5a', '#7ed957', '#1fa85a', '#19c3c9', '#3d8bff', '#2447c8', '#7c4dff', '#ff5fd0', '#8b5a2b', '#f2b48c'];
const BLANK = '#e3e8ef', MAX_FILE = 4 * 1024 * 1024, MAX_SIDE = 4096, SLOTS = 3, UNDO = 60, RECENT = 6;
const PART = ['', 'Head', 'Body', 'Left arm', 'Right arm', 'Left hand', 'Right hand', 'Left leg', 'Right leg', 'Left shoe', 'Right shoe'], PART_MIRROR = [0, 1, 2, 4, 3, 6, 5, 8, 7, 10, 9];
const NAMES = [['HEAD', 161, 26], ['FACE', 161, 68, 0, 1], ['BODY BACK â†’', 55, 286], ['RIGHT ARM', 60, 324], ['LEFT ARM', 262, 324], ['BODY FRONT â†’', 52, 452],
  ['LEFT SOLE', 364, 19], ['RIGHT SOLE', 450, 19], ['SHOES', 366, 71], ['HANDS', 451, 71], ['L', 500, 120], ['R', 500, 208],
  ['PALMS', 430, 271], ['R', 402, 286], ['L', 460, 286], ['LEGS FRONT', 364, 385], ['LEGS BACK', 459, 385]];
const LOCAL_FR = { HEAD: 'TĂTE', FACE: 'VISAGE', 'BODY BACK â†’': 'DOS â†’', 'RIGHT ARM': 'BRAS DROIT', 'LEFT ARM': 'BRAS GAUCHE', 'BODY FRONT â†’': 'TORSE â†’', 'LEFT SOLE': 'SEMELLE G',
  'RIGHT SOLE': 'SEMELLE D', SHOES: 'PIEDS', HANDS: 'MAINS', L: 'G', R: 'D', PALMS: 'PAUMES', 'LEGS FRONT': 'JAMBES AV.', 'LEGS BACK': 'JAMBES ARR.',
  'RUNNER SKIN': 'SKIN DU COUREUR', 'Paint inside the': 'Peins dans les', 'outlines. The face': 'contours. Le visage', 'is in the middle of': 'est au milieu de', 'the head. L and R:': 'la tĂªte. G et D :',
  'the runner\'s own': 'la gauche et la', 'left and right.': 'droite du coureur.', Colour: 'Couleur',
  Runner: 'Coureur', Sheet: 'Planche', Paint: 'Peindre', Turn: 'Tourner', Move: 'DĂ©placer', Pencil: 'Crayon', Eraser: 'Gomme', Fill: 'Remplir', Pick: 'Pipette', Mirror: 'Miroir', Undo: 'Annuler', Redo: 'RĂ©tablir',
  'Start from': 'Partir de', Upload: 'Importer', Download: 'TĂ©lĂ©charger', Blank: 'Vierge', Closer: 'Plus prĂ¨s', Further: 'Plus loin', OK: 'OK', Template: 'ModĂ¨le', 'Your skin': 'Ton skin',
  Hidden: 'MasquĂ©', Kept: 'ConservĂ©', Waiting: 'En attente', All: 'Tous', Approve: 'Valider', Refuse: 'Refuser', Remove: 'Retirer', waiting: 'en attente', approved: 'validĂ©', refused: 'refusĂ©',
  removed: 'retirĂ©', replaced: 'remplacĂ©', reports: 'signalements' };
const nm = (text) => lang() === 'fr' ? LOCAL_FR[text] || text : text;
const lbl = (en) => Object.hasOwn(LOCAL_FR, en) ? `<span translate="no" data-no-i18n>${esc(nm(en))}</span>` : esc(en);
const NAME_A = ['Turbo', 'Neon', 'Cosmic', 'Lucky', 'Shadow', 'Frosty', 'Solar', 'Mango', 'Pixel', 'Thunder', 'Velvet', 'Rapid', 'Golden', 'Minty', 'Rocket', 'Stormy'];
const NAME_B = ['Fox', 'Comet', 'Tiger', 'Wave', 'Falcon', 'Panda', 'Blaze', 'Otter', 'Ninja', 'Rider', 'Sprinter', 'Dragon', 'Koala', 'Surfer', 'Bolt', 'Mango'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pickOf = (a) => a[Math.floor(Math.random() * a.length)];
const rgb32 = (r, g, b) => (255 << 24 | b << 16 | g << 8 | r) >>> 0, hex32 = (h) => { const n = parseInt(String(h).slice(1), 16); return rgb32(n >> 16 & 255, n >> 8 & 255, n & 255); };
const hexOf = (v) => '#' + [v & 255, v >> 8 & 255, v >> 16 & 255].map((q) => q.toString(16).padStart(2, '0')).join('');
const canvasOf = (w = SIDE, h = SIDE) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const loadImg = (src) => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('picture')); i.src = src; });

let MESH = null, ready = null; const M = {};
function assets() { return ready ||= (async () => { MESH = await fetch(HERE + 'mesh.json').then((r) => r.json()); prepare(); })(); }
function prepare() {
  const P = MESH.pos, I = MESH.idx, U = MESH.uv, R = MESH.reg, REG = MESH.regions, nT = I.length / 3, nV = P.length / 3;
  const acc = new Map(), key = (i) => P[i * 3] + ',' + P[i * 3 + 1] + ',' + P[i * 3 + 2], tn = new Float32Array(nT * 3), tc = new Float32Array(nT * 3);
  for (let t = 0; t < nT; t++) { const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, e1 = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], e2 = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; tn.set(n, t * 3);
    for (let k = 0; k < 3; k++) tc[t * 3 + k] = (P[a + k] + P[b + k] + P[c + k]) / 3;
    for (const v of [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]]) { const q = key(v), s = acc.get(q) || [0, 0, 0]; s[0] += n[0]; s[1] += n[1]; s[2] += n[2]; acc.set(q, s); } }
  let out = 0; for (let v = 0; v < nV; v++) { const n = acc.get(key(v)); out += n[0] * P[v * 3] + n[2] * P[v * 3 + 2]; } const sg = out < 0 ? -1 : 1;
  MESH.nrm = new Float32Array(P.length); for (let v = 0; v < nV; v++) { const n = acc.get(key(v)), l = Math.hypot(n[0], n[1], n[2]) || 1; MESH.nrm[v * 3] = sg * n[0] / l; MESH.nrm[v * 3 + 1] = sg * n[1] / l; MESH.nrm[v * 3 + 2] = sg * n[2] / l; }
  for (let t = 0; t < nT; t++) { const l = sg / (Math.hypot(tn[t * 3], tn[t * 3 + 1], tn[t * 3 + 2]) || 1); tn[t * 3] *= l; tn[t * 3 + 1] *= l; tn[t * 3 + 2] *= l; }
  const par = new Int32Array(nV).map((_, i) => i), find = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
  for (let t = 0; t < nT; t++) { const a = find(I[t * 3]); par[find(I[t * 3 + 1])] = a; par[find(I[t * 3 + 2])] = a; }
  const idOf = new Map(), isl = [null], triIsl = new Uint8Array(nT), X = (i) => U[i * 2] * SIDE, Y = (i) => U[i * 2 + 1] * SIDE;
  for (let t = 0; t < nT; t++) { const k = find(I[t * 3]); let id = idOf.get(k); if (!id) { id = isl.length; idOf.set(k, id); isl.push({ area: new Float64Array(8), sx: 0, n: 0 }); } triIsl[t] = id;
    const a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2], o = isl[id]; o.area[R[t]] += Math.abs((X(b) - X(a)) * (Y(c) - Y(a)) - (X(c) - X(a)) * (Y(b) - Y(a))) / 2; o.sx += tc[t * 3]; o.n++; }
  const triPart = new Uint8Array(nT), partIsl = new Uint16Array(PART.length);
  for (let t = 0; t < nT; t++) { const o = isl[triIsl[t]], major = REG[o.area.indexOf(Math.max(...o.area))], left = o.sx / o.n > 0, tl = tc[t * 3] > 0;
    const p = major === 'head' ? 1 : major === 'torso' ? (REG[R[t]] === 'arm' ? (tl ? 3 : 4) : 2) : major === 'leg' ? (tl ? 7 : 8) : major === 'hand' ? (left ? 5 : 6) : major === 'foot' ? (left ? 9 : 10) : 2;
    triPart[t] = p; partIsl[p] |= 1 << triIsl[t]; }
  const TRI = new Int16Array(AREA).fill(-1);
  for (let t = 0; t < nT; t++) { const a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2], x0 = X(a), y0 = Y(a), x1 = X(b), y1 = Y(b), x2 = X(c), y2 = Y(c), ar = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (Math.abs(ar) < 1e-9) continue;
    const ax = Math.max(0, Math.floor(Math.min(x0, x1, x2))), bx = Math.min(SIDE - 1, Math.ceil(Math.max(x0, x1, x2))), ay = Math.max(0, Math.floor(Math.min(y0, y1, y2))), by = Math.min(SIDE - 1, Math.ceil(Math.max(y0, y1, y2)));
    for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) { const px = x + .5, py = y + .5, w0 = ((x1 - px) * (y2 - py) - (x2 - px) * (y1 - py)) / ar, w1 = ((x2 - px) * (y0 - py) - (x0 - px) * (y2 - py)) / ar; if (w0 >= -1e-4 && w1 >= -1e-4 && w0 + w1 <= 1.0001) TRI[y * SIDE + x] = t; } }
  const TERR = new Uint8Array(AREA), PTERR = new Uint8Array(AREA), far = new Uint8Array(AREA), q = new Int32Array(AREA); let qh = 0, qt = 0;
  for (let i = 0; i < AREA; i++) if (TRI[i] >= 0) { TERR[i] = triIsl[TRI[i]]; PTERR[i] = triPart[TRI[i]]; q[qt++] = i; }
  while (qh < qt) { const i = q[qh++], d = far[i]; if (d >= 12) continue; const x = i % SIDE, y = (i - x) / SIDE;
    for (const j of [x > 0 ? i - 1 : -1, x < SIDE - 1 ? i + 1 : -1, y > 0 ? i - SIDE : -1, y < SIDE - 1 ? i + SIDE : -1]) if (j >= 0 && !TERR[j]) { TERR[j] = TERR[i]; PTERR[j] = PTERR[i]; far[j] = d + 1; q[qt++] = j; } }
  const edges = new Map(); for (let t = 0; t < nT; t++) for (let k = 0; k < 3; k++) { const a = I[t * 3 + k], b = I[t * 3 + (k + 1) % 3], e = Math.min(a, b) * 65536 + Math.max(a, b), o = edges.get(e); if (o) o[1] = t; else edges.set(e, [t, -1]); }
  const outline = new Path2D(), inner = new Path2D(), solid = new Path2D();
  for (const [e, [t1, t2]] of edges) { const a = Math.floor(e / 65536), b = e % 65536, p = t2 < 0 ? outline : triPart[t1] !== triPart[t2] ? inner : null; if (p) { p.moveTo(X(a), Y(a)); p.lineTo(X(b), Y(b)); } }
  for (let t = 0; t < nT; t++) { const a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2]; solid.moveTo(X(a), Y(a)); solid.lineTo(X(b), Y(b)); solid.lineTo(X(c), Y(c)); solid.closePath(); }
  const veil = canvasOf(), vx = veil.getContext('2d'), vd = vx.createImageData(SIDE, SIDE), v32 = new Uint32Array(vd.data.buffer), vc = (196 << 24 | 255 << 16 | 246 << 8 | 238) >>> 0; for (let i = 0; i < AREA; i++) if (TRI[i] < 0) v32[i] = vc; vx.putImageData(vd, 0, 0);
  Object.assign(M, { tn, tc, triIsl, triPart, partIsl, TRI, TERR, PTERR, outline, inner, solid, veil, islands: isl.length - 1 });
}
const GRIDS = new Map();
function gridOf(cell) {
  let G = GRIDS.get(cell); if (G) return G; const N = SIDE / cell, part = new Uint8Array(N * N), cnt = new Uint16Array(PART.length), order = [];
  for (let cy = 0; cy < N; cy++) for (let cx = 0; cx < N; cx++) { cnt.fill(0); for (let dy = 0; dy < cell; dy++) for (let dx = 0; dx < cell; dx++) cnt[M.PTERR[(cy * cell + dy) * SIDE + cx * cell + dx]]++; let best = 0; for (let p = 1; p < cnt.length; p++) if (cnt[p] > (best ? cnt[best] : 0)) best = p; part[cy * N + cx] = best; }
  for (let dy = 0; dy < cell; dy++) for (let dx = 0; dx < cell; dx++) order.push([dx, dy, Math.hypot(dx + .5 - cell / 2, dy + .5 - cell / 2)]); order.sort((a, b) => a[2] - b[2]);
  G = { cell, N, part, order, mir: new Map() }; GRIDS.set(cell, G); return G;
}
function onMesh(p, n) {
  const P = MESH.pos, I = MESH.idx, tn = M.tn, H = .05, ox = p[0] + n[0] * H, oy = p[1] + n[1] * H, oz = p[2] + n[2] * H, dx = -n[0], dy = -n[1], dz = -n[2]; let best = null, bd = H;
  for (let t = 0, T = 0; t < I.length; t += 3, T++) { if (tn[T * 3] * n[0] + tn[T * 3 + 1] * n[1] + tn[T * 3 + 2] * n[2] < .25) continue; const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    const e1x = P[b] - P[a], e1y = P[b + 1] - P[a + 1], e1z = P[b + 2] - P[a + 2], e2x = P[c] - P[a], e2y = P[c + 1] - P[a + 1], e2z = P[c + 2] - P[a + 2];
    const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) continue;
    const inv = 1 / det, tx = ox - P[a], ty = oy - P[a + 1], tz = oz - P[a + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < -1e-4 || u > 1.0001) continue;
    const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < -1e-4 || u + v > 1.0001) continue;
    const d = Math.abs((e2x * qx + e2y * qy + e2z * qz) * inv - H); if (d < bd) { bd = d; best = { T, u, v }; } }
  return best;
}
function mirrorOf(G, ci, isl) {
  const k = ci * 16 + isl; let m = G.mir.get(k); if (m !== undefined) return m; m = null;
  if (isl) { const c = G.cell, x0 = (ci % G.N) * c, y0 = Math.floor(ci / G.N) * c, U = MESH.uv, I = MESH.idx, P = MESH.pos;
    for (const [dx, dy] of G.order) { const T = M.TRI[(y0 + dy) * SIDE + x0 + dx]; if (T < 0 || M.triIsl[T] !== isl) continue;
      const a = I[T * 3], b = I[T * 3 + 1], cc = I[T * 3 + 2], ax = U[a * 2] * SIDE, ay = U[a * 2 + 1] * SIDE, bx = U[b * 2] * SIDE, by = U[b * 2 + 1] * SIDE, cx = U[cc * 2] * SIDE, cy = U[cc * 2 + 1] * SIDE, ar = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      const px = x0 + dx + .5, py = y0 + dy + .5, w0 = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / ar, w1 = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / ar, w2 = 1 - w0 - w1;
      const p = [0, 1, 2].map((j) => P[a * 3 + j] * w0 + P[b * 3 + j] * w1 + P[cc * 3 + j] * w2), h = onMesh([-p[0], p[1], p[2]], [-M.tn[T * 3], M.tn[T * 3 + 1], M.tn[T * 3 + 2]]);
      if (h) { const a2 = I[h.T * 3], b2 = I[h.T * 3 + 1], c2 = I[h.T * 3 + 2], w = 1 - h.u - h.v, sx = (U[a2 * 2] * w + U[b2 * 2] * h.u + U[c2 * 2] * h.v) * SIDE, sy = (U[a2 * 2 + 1] * w + U[b2 * 2 + 1] * h.u + U[c2 * 2 + 1] * h.v) * SIDE;
        m = { ci: clamp(Math.floor(sy / c), 0, G.N - 1) * G.N + clamp(Math.floor(sx / c), 0, G.N - 1), isl: M.triIsl[h.T] }; }
      break; } }
  G.mir.set(k, m); return m;
}

const VS = 'attribute vec3 p;attribute vec3 n;attribute vec2 t;uniform mat4 m;uniform mat3 r;varying vec2 vt;varying vec3 vn;void main(){vt=t;vn=r*n;gl_Position=m*vec4(p,1.);}';
const LIGHT = 'vec3 n=normalize(vn);float d=max(dot(n,normalize(vec3(.38,.55,.74))),0.);vec3 c=texture2D(x,vt).rgb*(.62+.46*d)+pow(1.-max(n.z,0.),3.)*.07;';
const FS = 'precision mediump float;uniform sampler2D x;uniform float g;varying vec2 vt;varying vec3 vn;void main(){' + LIGHT + 'gl_FragColor=vec4(c,1.);}';
const FS_GRID = '#extension GL_OES_standard_derivatives : enable\nprecision highp float;uniform sampler2D x;uniform float g;uniform float k;varying vec2 vt;varying vec3 vn;void main(){' + LIGHT +
  'if(g>0.){vec2 q=vt*g;vec2 w=max(fwidth(q),vec2(1e-6));vec2 f=abs(fract(q-.5)-.5)/w;float show=clamp((1./max(w.x,w.y)-7.*k)/(4.*k),0.,1.);float line=(1.-smoothstep(.45*k,1.1*k,min(f.x,f.y)))*show*.26;c=mix(c,dot(c,vec3(.3,.59,.11))>.55?vec3(0.):vec3(1.),line);}gl_FragColor=vec4(c,1.);}';
const FOV = 30 * Math.PI / 180, TAN = Math.tan(FOV / 2), NEAR_DIST = .36;
function makeViewer(canvas) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; };
  const link = (fs) => { const v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, fs); if (!v || !f) return null; const p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p); return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null; };
  const hi = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision > 0, pr = (hi && gl.getExtension('OES_standard_derivatives') && link(FS_GRID)) || link(FS); if (!pr) return null; gl.useProgram(pr);
  const buf = (data, name, n) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); const l = gl.getAttribLocation(pr, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0); };
  buf(new Float32Array(MESH.pos), 'p', 3); buf(MESH.nrm, 'n', 3); buf(new Float32Array(MESH.uv), 't', 2);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(MESH.idx), gl.STATIC_DRAW);
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
  const um = gl.getUniformLocation(pr, 'm'), ur = gl.getUniformLocation(pr, 'r'), ug = gl.getUniformLocation(pr, 'g'), uk = gl.getUniformLocation(pr, 'k');
  const V = { yaw: -.35, cx: 0, cy: .5, dist: 2.5, aspect: 1, dirty: true, grid: 0, gl, canvas, w: 0, h: 0 };
  V.setTexture = (src) => { gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); V.dirty = true; };
  V.resize = () => { const r = canvas.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); if (canvas.dataset.fixed !== '1') { if (!r.width || !r.height) return false; const w = Math.max(2, Math.round(r.width * d)), h = Math.max(2, Math.round(r.height * d));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; V.dirty = true; } V.w = r.width; V.h = r.height; }
    gl.viewport(0, 0, canvas.width, canvas.height); V.aspect = canvas.width / canvas.height; return true; };
  V.far = () => Math.max(2.5, 1.3 / V.aspect);
  V.limit = () => { const far = V.far(); V.dist = clamp(V.dist, NEAR_DIST, far); const k = clamp((far - V.dist) / (far - NEAR_DIST), 0, 1); V.cx = clamp(V.cx, -.32 * k, .32 * k); V.cy = clamp(V.cy, .5 - .52 * k, .5 + .52 * k); V.dirty = true; };
  V.whole = () => { V.dist = V.far(); V.cx = 0; V.cy = .5; V.dirty = true; };
  V.render = () => { if (!V.resize()) return; const f = 1 / TAN, a = V.aspect, n = .1, fa = 10, A = (fa + n) / (n - fa), Bq = 2 * fa * n / (n - fa), c = Math.cos(V.yaw), s = Math.sin(V.yaw);
    gl.uniformMatrix4fv(um, false, new Float32Array([f / a * c, 0, -A * s, s, 0, f, 0, 0, f / a * s, 0, A * c, -c, -f / a * V.cx, -f * V.cy, -A * V.dist + Bq, V.dist]));
    gl.uniformMatrix3fv(ur, false, new Float32Array([c, 0, -s, 0, 1, 0, s, 0, c])); gl.uniform1f(ug, V.grid); if (uk) gl.uniform1f(uk, V.w ? canvas.width / V.w : 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, MESH.idx.length, gl.UNSIGNED_SHORT, 0); V.dirty = false; };
  V.pick = (x, y) => { const r = canvas.getBoundingClientRect(), c = Math.cos(V.yaw), s = Math.sin(V.yaw), inv = (p) => [c * p[0] - s * p[2], p[1], s * p[0] + c * p[2]];
    return raycast(inv([V.cx, V.cy, V.dist]), inv([(((x - r.left) / r.width) * 2 - 1) * TAN * V.aspect, (1 - ((y - r.top) / r.height) * 2) * TAN, -1])); };
  V.project = (p) => { const r = canvas.getBoundingClientRect(), c = Math.cos(V.yaw), s = Math.sin(V.yaw), xr = c * p[0] + s * p[2], zr = -s * p[0] + c * p[2], w = V.dist - zr;
    return [r.left + ((xr - V.cx) / (TAN * V.aspect * w) + 1) / 2 * r.width, r.top + (1 - (p[1] - V.cy) / (TAN * w)) / 2 * r.height, w]; };
  V.zoomAt = (x, y, nd) => { const r = canvas.getBoundingClientRect(), nx = ((x - r.left) / r.width) * 2 - 1, ny = 1 - ((y - r.top) / r.height) * 2; nd = clamp(nd, NEAR_DIST, V.far());
    const wx = V.cx + nx * TAN * V.aspect * V.dist, wy = V.cy + ny * TAN * V.dist; V.dist = nd; V.cx = wx - nx * TAN * V.aspect * nd; V.cy = wy - ny * TAN * nd; V.limit(); };
  V.resize(); V.whole();
  return V;
}
function raycast(o, d) {
  const P = MESH.pos, I = MESH.idx, U = MESH.uv; let best = -1, bt = Infinity, bu = 0, bv = 0;
  for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    const e1x = P[b] - P[a], e1y = P[b + 1] - P[a + 1], e1z = P[b + 2] - P[a + 2], e2x = P[c] - P[a], e2y = P[c + 1] - P[a + 1], e2z = P[c + 2] - P[a + 2];
    const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-9) continue;
    const inv = 1 / det, tx = o[0] - P[a], ty = o[1] - P[a + 1], tz = o[2] - P[a + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue;
    const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (d[0] * qx + d[1] * qy + d[2] * qz) * inv; if (v < 0 || u + v > 1) continue;
    const dist = (e2x * qx + e2y * qy + e2z * qz) * inv; if (dist > 1e-4 && dist < bt) { bt = dist; best = t; bu = u; bv = v; } }
  if (best < 0) return null; const a = I[best] * 2, b = I[best + 1] * 2, c = I[best + 2] * 2, w = 1 - bu - bv;
  return { T: best / 3, x: (U[a] * w + U[b] * bu + U[c] * bv) * SIDE, y: (U[a + 1] * w + U[b + 1] * bu + U[c + 1] * bv) * SIDE };
}
function pointOf(sx, sy) { const T = M.TRI[clamp(Math.floor(sy), 0, SIDE - 1) * SIDE + clamp(Math.floor(sx), 0, SIDE - 1)]; if (T < 0) return null; const U = MESH.uv, I = MESH.idx, P = MESH.pos, a = I[T * 3], b = I[T * 3 + 1], c = I[T * 3 + 2];
  const ax = U[a * 2] * SIDE, ay = U[a * 2 + 1] * SIDE, bx = U[b * 2] * SIDE, by = U[b * 2 + 1] * SIDE, cx = U[c * 2] * SIDE, cy = U[c * 2 + 1] * SIDE, ar = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay), w0 = ((bx - sx) * (cy - sy) - (cx - sx) * (by - sy)) / ar, w1 = ((cx - sx) * (ay - sy) - (ax - sx) * (cy - sy)) / ar, w2 = 1 - w0 - w1;
  return { T, p: [0, 1, 2].map((j) => P[a * 3 + j] * w0 + P[b * 3 + j] * w1 + P[c * 3 + j] * w2), n: [M.tn[T * 3], M.tn[T * 3 + 1], M.tn[T * 3 + 2]] }; }

function makeSheet(canvas) {
  const x = canvas.getContext('2d'), SV = { z: 1, x: 0, y: 0, w: 0, h: 0, d: 1, dirty: true, canvas, inset: 48 };
  SV.resize = () => { const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return false; const d = Math.min(2.5, window.devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d), first = !SV.w || Math.abs(SV.w - r.width) > 1 || Math.abs(SV.h - r.height) > 1;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; SV.dirty = true; } SV.w = r.width; SV.h = r.height; SV.d = d; if (first) SV.whole(); return true; };
  SV.fitZ = () => Math.min(SV.w - SV.inset, SV.h) / SIDE * .97;
  SV.whole = () => { SV.z = SV.fitZ(); SV.x = -((SV.w - SV.inset) / SV.z - SIDE) / 2; SV.y = -(SV.h / SV.z - SIDE) / 2; SV.dirty = true; };
  SV.limit = () => { if (SV.z <= SV.fitZ() * 1.001) return SV.whole(); const vw = SV.w / SV.z, vh = SV.h / SV.z; SV.x = clamp(SV.x, -vw / 2, SIDE - vw / 2); SV.y = clamp(SV.y, -vh / 2, SIDE - vh / 2); SV.dirty = true; };
  SV.toSheet = (cx, cy) => { const r = canvas.getBoundingClientRect(); return [SV.x + (cx - r.left) / SV.z, SV.y + (cy - r.top) / SV.z]; };
  SV.toScreen = (sx, sy) => { const r = canvas.getBoundingClientRect(); return [r.left + (sx - SV.x) * SV.z, r.top + (sy - SV.y) * SV.z]; };
  SV.zoomAt = (cx, cy, nz) => { const [sx, sy] = SV.toSheet(cx, cy), r = canvas.getBoundingClientRect(); SV.z = clamp(nz, SV.fitZ(), 48); SV.x = sx - (cx - r.left) / SV.z; SV.y = sy - (cy - r.top) / SV.z; SV.limit(); };
  SV.render = () => { if (!SV.resize()) return; const d = SV.d, z = SV.z, k = z * d; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, canvas.width, canvas.height);
    x.setTransform(k, 0, 0, k, -SV.x * k, -SV.y * k); x.imageSmoothingEnabled = false; x.drawImage(doc, 0, 0); x.drawImage(M.veil, 0, 0);
    if (E.grid) { const c = grid().cell, s = c * z; if (s >= 4.5) { const a0 = Math.max(0, Math.floor(SV.x / c) * c), a1 = Math.min(SIDE, SV.x + SV.w / z), b0 = Math.max(0, Math.floor(SV.y / c) * c), b1 = Math.min(SIDE, SV.y + SV.h / z); x.beginPath();
        for (let g = a0; g <= a1; g += c) { x.moveTo(g, Math.max(0, SV.y)); x.lineTo(g, b1); } for (let g = b0; g <= b1; g += c) { x.moveTo(Math.max(0, SV.x), g); x.lineTo(a1, g); }
        x.lineWidth = 1 / k; x.strokeStyle = 'rgba(12,35,66,' + Math.min(.3, (s - 3.5) / 14).toFixed(3) + ')'; x.stroke(); } }
    x.lineJoin = x.lineCap = 'round'; x.lineWidth = 3 / z; x.strokeStyle = 'rgba(255,255,255,.75)'; x.stroke(M.outline); x.lineWidth = 1.3 / z; x.strokeStyle = 'rgba(12,35,66,.9)'; x.stroke(M.outline);
    x.setLineDash([4 / z, 3 / z]); x.lineWidth = 1 / z; x.strokeStyle = 'rgba(12,35,66,.6)'; x.stroke(M.inner); x.setLineDash([]);
    x.lineWidth = 1 / z; x.strokeStyle = 'rgba(12,35,66,.35)'; x.strokeRect(0, 0, SIDE, SIDE);
    if (E.names) { x.setTransform(d, 0, 0, d, 0, 0); drawNames(x, (sx, sy) => [(sx - SV.x) * z, (sy - SV.y) * z], clamp(11.5 * z, 8, 15), true); }
    SV.dirty = false; };
  return SV;
}
function drawNames(x, at, size, halo, soft = 'rgba(12,35,66,.5)') {
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  for (const [en, sx, sy, turned, isSoft] of NAMES) { if (isSoft && !soft) continue; const text = nm(en), [px, py] = at(sx, sy); x.save(); x.translate(px, py); if (turned) x.rotate(Math.PI / 2); x.font = (isSoft ? '600 ' : '700 ') + (isSoft ? size * .9 : size).toFixed(1) + 'px system-ui, "Segoe UI", Roboto, sans-serif';
    if (halo) { x.lineWidth = Math.max(2.2, size * .28); x.strokeStyle = 'rgba(255,255,255,.85)'; x.strokeText(text, 0, 0); } x.fillStyle = isSoft ? soft : '#0c2342'; x.fillText(text, 0, 0); x.restore(); }
}
function templateCanvas() {
  const c = canvasOf(), x = c.getContext('2d'); x.fillStyle = '#eef2f7'; x.fillRect(0, 0, SIDE, SIDE);
  x.lineJoin = x.lineCap = 'round'; x.lineWidth = 5; x.strokeStyle = '#33415c'; x.stroke(M.outline); x.lineWidth = 2; x.strokeStyle = '#ffffff'; x.fillStyle = '#ffffff'; x.stroke(M.solid); x.fill(M.solid);
  drawNames(x, (sx, sy) => [sx, sy], 11, false, '');
  x.font = '600 9px system-ui, "Segoe UI", Roboto, sans-serif'; x.fillStyle = '#5b6b86'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  ['RUNNER SKIN', '512 x 512', 'Paint inside the', 'outlines. The face', 'is in the middle of', 'the head. L and R:', 'the runner\'s own', 'left and right.'].forEach((t, i) => x.fillText(nm(t), 226, 420 + i * 11.5));
  return c;
}

const E = { look: 'chunky', view: 'runner', mode: 'paint', tool: 'pencil', size: 1, color: '#e5383b', c32: hex32('#e5383b'), mirror: true, grid: true, names: true, recent: [], baseId: 'nova', raw: false, name: '', slot: 0,
  note: null, over: '', busy: false, mine: null, mineAt: 0, image: '', imageId: '', handed: null, localApplied: false, perf: { strokes: [], frames: [] } };
window.__skinPaint = E;
const doc = canvasOf(), docX = doc.getContext('2d', { willReadFrequently: true });
let DI = docX.createImageData(SIDE, SIDE), D32 = new Uint32Array(DI.data.buffer), B32 = new Uint32Array(AREA);
let V = null, SV = null, rootEl = null, thumbV = null, texDirty = true, dx0 = SIDE, dy0 = SIDE, dx1 = -1, dy1 = -1, W = null;
const H = { steps: [], i: 0 };
const grid = () => gridOf(LOOKS[E.look].cell);
const touchAll = () => { dx0 = dy0 = 0; dx1 = dy1 = SIDE - 1; };
function flush() { if (dx1 < dx0) return false; docX.putImageData(DI, 0, 0, dx0, dy0, dx1 - dx0 + 1, dy1 - dy0 + 1); dx0 = dy0 = SIDE; dx1 = dy1 = -1; texDirty = true; if (SV) SV.dirty = true; return true; }
function pixelate(src, cell) {
  const out = new Uint32Array(AREA), TERR = M.TERR, TRI = M.TRI, seen = new Uint8Array(16), n = cell * cell, keys = new Int32Array(n), vals = new Uint32Array(n);
  for (let y0 = 0; y0 < SIDE; y0 += cell) for (let x0 = 0; x0 < SIDE; x0 += cell) {
    seen.fill(0); for (let k = 0; k < n; k++) seen[TERR[(y0 + (k / cell | 0)) * SIDE + x0 + k % cell]] = 1;
    for (let g = 0; g < 16; g++) { if (!seen[g]) continue;
      let on = 0, m = 0; for (let k = 0; k < n; k++) { const i = (y0 + (k / cell | 0)) * SIDE + x0 + k % cell; if (TERR[i] === g && TRI[i] >= 0) on++; }
      for (let k = 0; k < n; k++) { const i = (y0 + (k / cell | 0)) * SIDE + x0 + k % cell; if (TERR[i] !== g || (on && TRI[i] < 0)) continue; vals[m] = src[i]; keys[m++] = src[i] & 0xF0F0F0; }
      let bestK = -1, bestN = 0; for (let a = 0; a < m; a++) { const ka = keys[a]; if (ka === bestK) continue; let c = 0; for (let b = 0; b < m; b++) if (keys[b] === ka) c++; if (c > bestN) { bestN = c; bestK = ka; if (c * 4 > m * 3) break; } }
      if (cell >= 8 && bestN * 4 <= m * 3) { const lum = (v) => (v & 255) * .3 + (v >> 8 & 255) * .59 + (v >> 16 & 255) * .11, lb = lum(bestK); let dk = -1, dn = 0;
        for (let a = 0; a < m; a++) { const ka = keys[a]; if (ka === bestK || ka === dk || lum(ka) > lb * .5 - 8) continue; let c = 0; for (let b = 0; b < m; b++) if (keys[b] === ka) c++; if (c > dn) { dn = c; dk = ka; } }
        if (dn * 5 >= m) { bestK = dk; bestN = dn; } }
      let r = 0, gr = 0, b = 0; for (let a = 0; a < m; a++) if (keys[a] === bestK) { r += vals[a] & 255; gr += vals[a] >> 8 & 255; b += vals[a] >> 16 & 255; }
      const col = rgb32(Math.round(r / bestN), Math.round(gr / bestN), Math.round(b / bestN));
      for (let k = 0; k < n; k++) { const i = (y0 + (k / cell | 0)) * SIDE + x0 + k % cell; if (TERR[i] === g) out[i] = col; } } }
  return out;
}
const SRC = new Map();
async function srcOf(id) { if (id === 'blank' || !START.includes(id)) return new Uint32Array(AREA).fill(hex32(BLANK)); if (SRC.has(id)) return SRC.get(id);
  const img = await loadImg(HERE + 'start/' + id + '.png'), c = canvasOf(), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, SIDE, SIDE); const d = new Uint32Array(x.getImageData(0, 0, SIDE, SIDE).data.buffer); for (let i = 0; i < AREA; i++) d[i] |= 0xFF000000; SRC.set(id, d); return d; }
const isBase = (id) => id === 'blank' || START.includes(id);

const snap = () => ({ doc: D32.slice(), base: B32.slice(), baseId: E.baseId, raw: E.raw, look: E.look });
function putSnap(s) { D32.set(s.doc); B32.set(s.base); E.baseId = s.baseId; E.raw = s.raw; E.look = s.look; touchAll(); }
function push(step) { H.steps.length = H.i; H.steps.push(step); if (H.steps.length > UNDO) H.steps.shift(); H.i = H.steps.length; E.dirtySlot = true; drawTools(); }
function blockOf(x0, y0, c) { const b = new Uint32Array(c * c); for (let dy = 0; dy < c; dy++) b.set(D32.subarray((y0 + dy) * SIDE + x0, (y0 + dy) * SIDE + x0 + c), dy * c); return b; }
function putBlock(b, x0, y0, c) { for (let dy = 0; dy < c; dy++) D32.set(b.subarray(dy * c, dy * c + c), (y0 + dy) * SIDE + x0); if (x0 < dx0) dx0 = x0; if (y0 < dy0) dy0 = y0; if (x0 + c - 1 > dx1) dx1 = x0 + c - 1; if (y0 + c - 1 > dy1) dy1 = y0 + c - 1; }
function beginWrite() { const G = grid(); W = { G, cell: G.cell, before: new Map(), done: new Set() }; }
function endWrite() { if (!W) return 0; const { G, cell, before } = W, c2 = cell * cell, idx = [], olds = [], news = []; W = null;
  for (const [ci, old] of before) { const now = blockOf((ci % G.N) * cell, Math.floor(ci / G.N) * cell, cell); let same = true; for (let k = 0; k < c2; k++) if (now[k] !== old[k]) { same = false; break; } if (!same) { idx.push(ci); olds.push(old); news.push(now); } }
  if (!idx.length) return 0; const b = new Uint32Array(idx.length * c2), a = new Uint32Array(idx.length * c2); idx.forEach((_, k) => { b.set(olds[k], k * c2); a.set(news[k], k * c2); });
  push({ k: 'cells', cell, idx: Uint32Array.from(idx), before: b, after: a }); return idx.length; }
function cancelWrite() { if (!W) return; const { G, cell, before } = W; W = null; for (const [ci, old] of before) putBlock(old, (ci % G.N) * cell, Math.floor(ci / G.N) * cell, cell); }
function replay(st, back) { if (st.k === 'cells') { const c = st.cell, N = SIDE / c, c2 = c * c, src = back ? st.before : st.after; for (let k = 0; k < st.idx.length; k++) putBlock(src.subarray(k * c2, k * c2 + c2), (st.idx[k] % N) * c, Math.floor(st.idx[k] / N) * c, c); }
  else putSnap(back ? st.before : st.after); drawSegs(); drawTools(); if (V) V.grid = E.grid ? grid().N : 0; }
const undo = () => { if (W || H.i <= 0) return; replay(H.steps[--H.i], true); E.dirtySlot = true; drawTools(); }, redo = () => { if (W || H.i >= H.steps.length) return; replay(H.steps[H.i++], false); E.dirtySlot = true; drawTools(); };

function cellOn(ci, isl) {
  const k = ci * 16 + isl; if (W.done.has(k)) return; W.done.add(k); const G = W.G, c = G.cell, x0 = (ci % G.N) * c, y0 = Math.floor(ci / G.N) * c, T = M.TERR, erase = E.tool === 'eraser', col = E.c32;
  if (!W.before.has(ci)) W.before.set(ci, blockOf(x0, y0, c));
  for (let dy = 0; dy < c; dy++) for (let dx = 0, i = (y0 + dy) * SIDE + x0; dx < c; dx++, i++) if (T[i] === isl) D32[i] = erase ? B32[i] : col;
  if (x0 < dx0) dx0 = x0; if (y0 < dy0) dy0 = y0; if (x0 + c - 1 > dx1) dx1 = x0 + c - 1; if (y0 + c - 1 > dy1) dy1 = y0 + c - 1;
}
function stamp(sx, sy, isl) {
  const G = W.G, c = G.cell, s = E.size, ax = s === 2 ? Math.round(sx / c) - 1 : Math.floor(sx / c) - (s === 3 ? 1 : 0), ay = s === 2 ? Math.round(sy / c) - 1 : Math.floor(sy / c) - (s === 3 ? 1 : 0);
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const cx = ax + i, cy = ay + j; if (cx < 0 || cy < 0 || cx >= G.N || cy >= G.N) continue; const ci = cy * G.N + cx; cellOn(ci, isl);
    if (E.mirror) { const m = mirrorOf(G, ci, isl); if (m) cellOn(m.ci, m.isl); } }
}
function fillPart(p) {
  if (!p) return 0; beginWrite(); const G = W.G, c = G.cell, T = M.TERR, col = E.c32, parts = E.mirror && PART_MIRROR[p] !== p ? [p, PART_MIRROR[p]] : [p];
  for (const q of parts) { const mask = M.partIsl[q]; for (let ci = 0; ci < G.part.length; ci++) { if (G.part[ci] !== q) continue; const x0 = (ci % G.N) * c, y0 = Math.floor(ci / G.N) * c; if (!W.before.has(ci)) W.before.set(ci, blockOf(x0, y0, c));
      for (let dy = 0; dy < c; dy++) for (let dx = 0, i = (y0 + dy) * SIDE + x0; dx < c; dx++, i++) if (mask >> T[i] & 1) D32[i] = col; } }
  touchAll(); const n = endWrite(); if (n) useColor(); return n;
}
const colorAt = (sx, sy) => hexOf(D32[clamp(Math.floor(sy), 0, SIDE - 1) * SIDE + clamp(Math.floor(sx), 0, SIDE - 1)]);
function setColor(c, keepTool) { E.color = c; E.c32 = hex32(c); if (!keepTool && (E.tool === 'eraser' || E.tool === 'picker')) E.tool = 'pencil'; drawTools(); drawPal(); }
function useColor() { const c = E.color; E.recent = [c, ...E.recent.filter((q) => q !== c)].slice(0, RECENT); drawPal(); }

async function startFrom(id, quiet) { await assets(); const before = quiet ? null : snap(), src = await srcOf(id), px = pixelate(src, LOOKS[E.look].cell); D32.set(px); B32.set(px); E.baseId = id; E.raw = false; touchAll(); if (before) push({ k: 'full', before, after: snap() }); drawTools(); }
async function usePicture(file) {
  const no = (title, text) => say({ title, text, acts: [['OK', 'close']] }); if (!file) return;
  if (file.size > MAX_FILE) return no('That file is too big', 'A skin picture can be 4 MB at most.');
  if (file.type && !/^image\/(png|jpeg|webp)$/.test(file.type)) return no('That is not a picture this editor reads', 'Pick a PNG, JPG or WebP picture.');
  const url = URL.createObjectURL(file), bad = 'Pick a PNG, JPG or WebP picture.'; let img = null; try { img = await loadImg(url); } catch (e) { img = null; }
  if (!img || !(img.naturalWidth > 0)) { URL.revokeObjectURL(url); return no('That picture could not be read', bad); }
  const w = img.naturalWidth, h = img.naturalHeight; if (w < 8 || h < 8) { URL.revokeObjectURL(url); return no('That picture is too small', 'It needs at least 8 x 8 pixels. The skin sheet is 512 x 512.'); }
  if (w > MAX_SIDE || h > MAX_SIDE) { URL.revokeObjectURL(url); img.src = ''; return no('That picture is too large', 'Make it ' + MAX_SIDE + ' pixels a side or less. The skin sheet is 512 x 512.'); }
  try { if (img.decode) await img.decode(); } catch (e) { URL.revokeObjectURL(url); return no('That picture could not be read', bad); }
  await assets(); const c = canvasOf(), x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = BLANK; x.fillRect(0, 0, SIDE, SIDE);
  if (w === SIDE && h === SIDE) x.drawImage(img, 0, 0); else { x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, SIDE, SIDE); } URL.revokeObjectURL(url); img.src = '';
  const d = new Uint32Array(x.getImageData(0, 0, SIDE, SIDE).data.buffer); for (let i = 0; i < AREA; i++) d[i] |= 0xFF000000;
  const px = pixelate(d, LOOKS.chunky.cell);
  const before = snap(); D32.set(px); B32.set(px); E.baseId = 'upload'; E.raw = false; touchAll(); push({ k: 'full', before, after: snap() }); E.uploads = (E.uploads || 0) + 1;
  say({ title: 'Your picture is on the runner', text: (w === SIDE && h === SIDE ? '' : 'It was fitted to the sheet (512 x 512). ') + 'It is made of the same big pixels as your painting. ' + (V ? 'Turn the runner to check it, then paint on it.' : 'Check it on the sheet, then paint on it.'), good: true, acts: [['OK', 'close']] });
}
const blobOf = (c) => new Promise((ok) => c.toBlob(ok, 'image/png'));
const CRC32 = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const Z_LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], Z_LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const Z_DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], Z_DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
function zlibOf(d) {
  const n = d.length, out = new Uint8Array(Math.ceil(n * 9 / 8) + 64), head = new Int32Array(32768).fill(-1); let o = 2, acc = 0, nb = 0; out[0] = 0x78; out[1] = 0x01;
  const put = (v, len) => { acc |= v << nb; nb += len; while (nb >= 8) { out[o++] = acc & 255; acc >>>= 8; nb -= 8; } };
  const code = (c, len) => { let r = 0; for (let k = 0; k < len; k++) { r = r << 1 | c & 1; c >>= 1; } put(r, len); };
  const lit = (b) => b < 144 ? code(0x30 + b, 8) : code(0x190 + b - 144, 9), sym = (s) => s < 280 ? code(s - 256, 7) : code(0xC0 + s - 280, 8);
  const hash = (i) => (d[i] << 10 ^ d[i + 1] << 5 ^ d[i + 2]) & 32767;
  put(1, 1); put(1, 2);
  for (let i = 0; i < n;) { let len = 0, dist = 0;
    if (i + 2 < n) { const h = hash(i), j = head[h]; head[h] = i; if (j >= 0 && i - j <= 32768) { const max = Math.min(258, n - i); while (len < max && d[j + len] === d[i + len]) len++; if (len < 3) len = 0; else dist = i - j; } }
    if (!len) { lit(d[i++]); continue; }
    let a = 28; while (Z_LB[a] > len) a--; sym(257 + a); if (Z_LE[a]) put(len - Z_LB[a], Z_LE[a]);
    let b = 29; while (Z_DB[b] > dist) b--; code(b, 5); if (Z_DE[b]) put(dist - Z_DB[b], Z_DE[b]);
    for (let k = 1; k < len && i + k + 2 < n; k++) head[hash(i + k)] = i + k; i += len; }
  sym(256); if (nb) out[o++] = acc & 255;
  let s1 = 1, s2 = 0; for (let i = 0; i < n; i++) { s1 = (s1 + d[i]) % 65521; s2 = (s2 + s1) % 65521; }
  out[o++] = s2 >>> 8; out[o++] = s2 & 255; out[o++] = s1 >>> 8; out[o++] = s1 & 255; return out.subarray(0, o); }
function pngOf(px) {
  const row = SIDE * 3, raw = new Uint8Array((row + 1) * SIDE), line = new Uint8Array(row), up = new Uint8Array(row);
  for (let y = 0; y < SIDE; y++) { for (let x = 0; x < SIDE; x++) { const v = px[y * SIDE + x]; line[x * 3] = v & 255; line[x * 3 + 1] = v >> 8 & 255; line[x * 3 + 2] = v >> 16 & 255; }
    const o = y * (row + 1); let same = y > 0; for (let k = 0; same && k < row; k++) same = line[k] === up[k];
    raw[o] = same ? 2 : 1; if (!same) for (let k = 0; k < row; k++) raw[o + 1 + k] = line[k] - (k >= 3 ? line[k - 3] : 0); up.set(line); }
  const z = zlibOf(raw), out = new Uint8Array(57 + z.length), dv = new DataView(out.buffer); out.set([137, 80, 78, 71, 13, 10, 26, 10]);
  const part = (at, type, len) => { dv.setUint32(at, len); for (let k = 0; k < 4; k++) out[at + 4 + k] = type.charCodeAt(k); let c = 0xFFFFFFFF; for (let k = at + 4; k < at + 8 + len; k++) c = CRC32[(c ^ out[k]) & 255] ^ (c >>> 8); dv.setUint32(at + 8 + len, (c ^ 0xFFFFFFFF) >>> 0); return at + 12 + len; };
  dv.setUint32(16, SIDE); dv.setUint32(20, SIDE); out[24] = 8; out[25] = 2;
  let at = part(8, 'IHDR', 13); out.set(z, at + 8); at = part(at, 'IDAT', z.length); part(at, 'IEND', 0); return out; }
const pngBlob = (px) => new Blob([pngOf(px)], { type: 'image/png' });
function pngUrl(px) { const b = pngOf(px); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return 'data:image/png;base64,' + btoa(s); }
async function pixelsOfPng(url) {
  try { if (typeof DecompressionStream !== 'function' || typeof url !== 'string' || !url.startsWith('data:image/png;base64,')) return null;
    const b = Uint8Array.from(atob(url.slice(22)), (c) => c.charCodeAt(0)), dv = new DataView(b.buffer), z = []; let at = 8, ch = 0;
    if ([137, 80, 78, 71, 13, 10, 26, 10].some((v, k) => b[k] !== v)) return null;
    while (at + 12 <= b.length) { const len = dv.getUint32(at), type = String.fromCharCode(b[at + 4], b[at + 5], b[at + 6], b[at + 7]); if (at + 12 + len > b.length) return null;
      if (type === 'IHDR') { if (dv.getUint32(at + 8) !== SIDE || dv.getUint32(at + 12) !== SIDE || b[at + 16] !== 8 || b[at + 20] || (b[at + 17] !== 2 && b[at + 17] !== 6)) return null; ch = b[at + 17] === 6 ? 4 : 3; }
      else if (type === 'IDAT') z.push(b.subarray(at + 8, at + 8 + len)); else if (type === 'IEND') break; at += 12 + len; }
    if (!ch || !z.length) return null;
    const raw = new Uint8Array(await new Response(new Blob(z).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), row = SIDE * ch;
    if (raw.length !== (row + 1) * SIDE) return null;
    const px = new Uint8Array(row * SIDE), out = new Uint32Array(AREA);
    for (let y = 0; y < SIDE; y++) { const f = raw[y * (row + 1)], s = y * (row + 1) + 1, o = y * row; if (f > 4) return null;
      for (let x = 0; x < row; x++) { const l = x >= ch ? px[o + x - ch] : 0, u = y ? px[o - row + x] : 0, c = x >= ch && y ? px[o - row + x - ch] : 0; let v = raw[s + x];
        if (f === 1) v += l; else if (f === 2) v += u; else if (f === 3) v += (l + u) >> 1; else if (f === 4) { const p = l + u - c, pa = Math.abs(p - l), pb = Math.abs(p - u), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? l : pb <= pc ? u : c; }
        px[o + x] = v; } }
    for (let i = 0; i < AREA; i++) out[i] = rgb32(px[i * ch], px[i * ch + 1], px[i * ch + 2]);
    return out;
  } catch (e) { return null; } }
async function download(kind) { await assets(); flush(); const blob = kind === 'template' ? await blobOf(templateCanvas()) : pngBlob(D32) , a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = kind === 'template' ? 'runner-skin-template.png' : 'my-runner-skin.png';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); E.downloads = (E.downloads || 0) + 1; }

const slotKey = () => 'rs-skin-paint-v0:' + (MN()?.ME?.id || 'guest');
const slots = () => { try { const a = JSON.parse(localStorage.getItem(slotKey()) || '[]'); return Array.from({ length: SLOTS }, (_, i) => a[i] || null); } catch (e) { return Array(SLOTS).fill(null); } };
const putSlots = (a) => { try { localStorage.setItem(slotKey(), JSON.stringify(a)); return true; } catch (e) { console.warn('skin slot', e); return false; } };
let thumbNoGl = false;
function thumb(src = doc) { try { if (thumbNoGl || (rootEl && !V)) return flatThumb(src); if (!thumbV) { const c = canvasOf(150, 200); c.dataset.fixed = '1'; thumbV = makeViewer(c); if (!thumbV) { thumbNoGl = true; return flatThumb(src); } } thumbV.yaw = -.5; thumbV.cx = 0; thumbV.cy = .5; thumbV.dist = 2.25; thumbV.grid = 0; thumbV.setTexture(src); thumbV.render(); return thumbV.canvas.toDataURL('image/png'); } catch (e) { return flatThumb(src); } }
function flatThumb(src = doc) { try { const c = canvasOf(150, 200), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(src, 0, 25, 150, 150); return c.toDataURL('image/png'); } catch (e) { return ''; } }
async function wornThumb() { const id = E.imageId; if (!id || !E.image) { E.wornThumb = ''; return; } if (E.wornThumbId === id) return; try { await assets(); const img = await loadImg(E.image), c = canvasOf(); c.getContext('2d').drawImage(img, 0, 0, SIDE, SIDE); if (E.imageId !== id) return; E.wornThumb = thumb(c); E.wornThumbId = id; redrawLocker(); } catch (e) { } }
function keepSlot(extra = {}) { flush(); const a = slots(), old = a[E.slot] || {}; a[E.slot] = { ...old, name: E.name, look: E.look, baseId: E.baseId, raw: E.raw, png: pngUrl(D32) , thumb: thumb(), at: Date.now(), ...extra }; E.dirtySlot = false; return putSlots(a); }
const isPng = (v) => typeof v === 'string' && v.length < 1500000 && /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(v), isId = (v) => typeof v === 'string' && /^[a-f0-9]{32}$/.test(v);
let asking = null;
function refresh() {
  if (!S.signedIn) { E.mine = null; setImage('', ''); return Promise.resolve(); }
  return asking ||= (async () => {
    let m; try { m = await api.skinMine(); } catch (e) { m = e && e.status === 404 ? { enabled: false } : E.mine; }
    E.mine = m; E.mineAt = Date.now();
    { const k = m && m.skin && m.skin.othersSee && isId(m.skin.id) ? m.skin.id : ''; if (k !== shownTold) { shownTold = k; try { window.__hub?.ownSkinChanged?.(); } catch (e) { } } }
    const s = m && m.enabled && m.pass && !m.banned ? m.skin : null, show = s && (s.status === 'pending' || s.status === 'approved') && isId(s.id) ? s.id : '';
    if (!show) setImage('', ''); else if (show !== E.imageId) { try { const r = await api.skin(show); setImage(show, isPng(r?.image) ? r.image : ''); } catch (e) { setImage('', ''); } }
    redrawLocker();
  })().finally(() => { asking = null; });
}
let handTimer = null;
function hand() { if (E.localApplied) return true; const g = GM(); if (!g || !g.ready || !g.instance) return false; const want = E.image && E.imageId ? E.imageId : '';
  if (E.handed !== want) { try { if (want) g.instance.SendMessage('Storm edition', 'TextureSet', JSON.stringify({ slot: 'runner', image: E.image })); else if (E.handed) g.instance.SendMessage('Storm edition', 'TextureClear', 'runner'); } catch (e) { console.warn(e); return false; } E.handed = want; }
  if (g.loadout) { if (want) g.loadout.own = want; else delete g.loadout.own; }
  return true; }

let localToastTimer = 0;
function localToast(message) {
  let el = document.getElementById('sp-local-toast');
  if (!el) { el = document.createElement('div'); el.id = 'sp-local-toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = message; el.classList.remove('out', 'show'); void el.offsetWidth; el.classList.add('show');
  clearTimeout(localToastTimer); localToastTimer = setTimeout(() => { el.classList.remove('show'); el.classList.add('out'); }, 2000);
}
function toggleLocalSkin(force) {
  const g = GM();
  if (!g || !g.ready || !g.instance) { localToast('Vui lòng vào trận trước khi áp dụng skin'); return false; }
  const on = typeof force === 'boolean' ? force : !E.localApplied;
  try {
    if (on) {
      flush();
      const image = pngUrl(D32);
      g.instance.SendMessage('Storm edition', 'TextureSet', JSON.stringify({ slot: 'runner', image }));
      E.localApplied = true;
      localToast('Your skin is apply');
    } else {
      g.instance.SendMessage('Storm edition', 'TextureClear', 'runner');
      E.localApplied = false;
      E.handed = null;
      hand();
      localToast('Your skin is disapply');
    }
    const b = document.getElementById('sp-local-toggle');
    if (b) { b.classList.toggle('on', E.localApplied); b.setAttribute('aria-pressed', String(E.localApplied)); b.title = E.localApplied ? 'Tắt skin cá nhân (O)' : 'Áp dụng skin cá nhân (O)'; }
    return true;
  } catch (err) { console.warn('[skin-paint] local skin toggle failed', err); localToast('Không thể áp dụng skin lúc này'); return false; }
}
function installFloatingControls() {
  if (!document.getElementById('sp-local-toggle')) {
    const b = document.createElement('button'); b.id = 'sp-local-toggle'; b.type = 'button'; b.textContent = 'O'; b.title = 'Áp dụng skin cá nhân (O)'; b.setAttribute('aria-label', 'Bật hoặc tắt skin cá nhân'); b.setAttribute('aria-pressed', 'false'); document.body.appendChild(b);
    b.addEventListener('click', () => toggleLocalSkin());
    let drag = null;
    b.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, left: b.offsetLeft, top: b.offsetTop, moved: false }; b.setPointerCapture(e.pointerId); });
    b.addEventListener('pointermove', (e) => { if (!drag) return; const dx=e.clientX-drag.x, dy=e.clientY-drag.y; if (Math.abs(dx)+Math.abs(dy)>7) drag.moved=true; if (drag.moved) { b.style.left=Math.max(4,Math.min(innerWidth-b.offsetWidth-4,drag.left+dx))+'px'; b.style.top=Math.max(4,Math.min(innerHeight-b.offsetHeight-4,drag.top+dy))+'px'; b.style.right='auto'; b.style.bottom='auto'; } });
    b.addEventListener('pointerup', () => { if (drag?.moved) { b.dataset.dragged='1'; setTimeout(()=>delete b.dataset.dragged,0); } drag=null; });
    b.addEventListener('click', (e) => { if (b.dataset.dragged === '1') { e.preventDefault(); e.stopImmediatePropagation(); } });
  }
  if (!document.getElementById('sp-menu-toggle')) {
    const b = document.createElement('button'); b.id = 'sp-menu-toggle'; b.type = 'button'; b.textContent = '✎'; b.title = 'Ẩn / hiện trình tạo skin'; b.setAttribute('aria-label', 'Ẩn hoặc hiện trình tạo skin'); document.body.appendChild(b);
    b.addEventListener('click', (e) => { if (b.dataset.dragged === '1') { e.preventDefault(); e.stopImmediatePropagation(); return; } if (shown()) MN()?.closePanel?.(); else open(); });
    let drag = null;
    b.addEventListener('pointerdown', (e) => { drag={x:e.clientX,y:e.clientY,left:b.offsetLeft,top:b.offsetTop,moved:false}; b.setPointerCapture(e.pointerId); });
    b.addEventListener('pointermove', (e) => { if(!drag)return; const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>7)drag.moved=true;if(drag.moved){b.style.left=Math.max(4,Math.min(innerWidth-b.offsetWidth-4,drag.left+dx))+'px';b.style.top=Math.max(4,Math.min(innerHeight-b.offsetHeight-4,drag.top+dy))+'px';b.style.right='auto';b.style.bottom='auto';} });
    b.addEventListener('pointerup',()=>{drag=null;});
  }
}
installFloatingControls();
document.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() !== 'o' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') || e.target?.isContentEditable) return;
  e.preventDefault(); toggleLocalSkin();
});

const others = new Map();
const ofPlayer = async (playerId) => { try { const look = await api.playerLook(playerId), id = look && isId(look.ownSkin) ? look.ownSkin : ''; if (!id) return null;
  if (!others.has(id)) { const r = await api.skin(id); if (!isPng(r?.image)) return null; if (others.size >= 16) others.delete(others.keys().next().value); others.set(id, r.image); } return { id, image: others.get(id) }; } catch (e) { return null; } };
const PEER_SIDE = 256, SK = { want: new Map(), held: new Map(), pics: new Map(), timer: 0, game: null };
const dataUrlOf = (blob) => new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(String(r.result || '')); r.onerror = bad; r.readAsDataURL(blob); });
async function sized(url) { if (PEER_SIDE >= SIDE) return url; const img = await loadImg(url); if (!(img.naturalWidth > PEER_SIDE)) return url; const c = canvasOf(PEER_SIDE, PEER_SIDE), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(img, 0, 0, PEER_SIDE, PEER_SIDE); return c.toDataURL('image/png'); }
async function pictureOf(id) {
  if (SK.pics.has(id)) return SK.pics.get(id);
  let url = '';
  try { const r = await fetch('/api/skins/' + id + '.png', { credentials: 'omit' });
    if (r.ok && /^image\/png/.test(r.headers.get('content-type') || '')) url = await dataUrlOf(await r.blob());
    if (url) url = await sized(url); } catch (e) { url = ''; }
  if (url) { if (SK.pics.size >= 16) SK.pics.delete(SK.pics.keys().next().value); SK.pics.set(id, url); }
  return url;
}
function skinsSync() {
  clearTimeout(SK.timer); SK.timer = 0; const g = GM();
  if (!g || !g.ready || !g.instance) { SK.timer = setTimeout(skinsSync, 1000); return; }
  if (SK.game !== g.instance) { SK.game = g.instance; SK.held.clear(); }
  const all = new Set(); for (const s of SK.want.values()) for (const id of s) if (all.size < 24) all.add(id);
  for (const [id, st] of [...SK.held]) if (!all.has(id)) { SK.held.delete(id); if (st === 'held') { try { g.instance.SendMessage('Storm edition', 'TextureClear', 'skin:' + id); } catch (e) { } } }
  for (const id of all) if (!SK.held.has(id)) { SK.held.set(id, 'asking');
    pictureOf(id).then((url) => { if (SK.held.get(id) !== 'asking') return; const h = GM(); if (!url || !h?.instance || h.instance !== SK.game) { SK.held.set(id, 'none'); return; }
      try { h.instance.SendMessage('Storm edition', 'TextureSet', JSON.stringify({ slot: 'skin:' + id, image: url })); SK.held.set(id, 'held'); } catch (e) { SK.held.delete(id); } }); }
}
function wantSkins(who, ids) { const next = new Set((ids || []).filter(isId)), prev = SK.want.get(who) || new Set(); if (next.size === prev.size && [...next].every((x) => prev.has(x))) return; SK.want.set(who, next); skinsSync(); }
function mateSkin(playerId, id) { if (!isId(id)) { wantSkins('mate', []); return; } api.playerLook(playerId).then((l) => wantSkins('mate', l && l.ownSkin === id ? [id] : []), () => wantSkins('mate', [])); }
let shownTold = '';
window.__ownSkin = { of: ofPlayer, refresh: () => refresh(), get mine() { return E.mine; }, get worn() { return E.image && E.imageId ? { id: E.imageId, image: E.image } : null; }, want: wantSkins, mate: mateSkin, get held() { return Object.fromEntries(SK.held); }, side: PEER_SIDE };
function setImage(id, image) { E.imageId = image ? id : ''; E.image = image || ''; wornThumb(); if (hand() || handTimer) return; let n = 0; handTimer = setInterval(() => { if (hand() || ++n > 600) { clearInterval(handTimer); handTimer = null; } }, 500); }
async function exportPng() { flush(); const max = Number(E.mine?.maxBytes) || 614400; let png = pngOf(D32);
  if (png.length > max) { const q = new Uint32Array(AREA); for (let i = 0; i < AREA; i++) q[i] = (D32[i] & 0xFFE0E0E0 | 0x101010) >>> 0; png = pngOf(q); }
  return new Blob([png], { type: 'image/png' }); }
async function save() {
  if (E.busy) return; const m = E.mine;
  if (!S.signedIn) return say({ title: 'Sign in to keep your skin', text: 'Your skin stays on this device until then.', acts: [['Keep painting', 'close']] });
  keepSlot();
  if (!m || !m.enabled) return say({ title: 'Kept on this device', text: 'Own skins are not switched on here yet.', acts: [['OK', 'close']] });
  if (m.banned) return say({ title: 'Skin making is switched off for this account', why: m.banned.reason || '', acts: [['OK', 'close']] });
  if (!m.pass) return say({ title: 'Your skin is ready', text: 'Wearing your own skin comes with the RS Pass. It is kept here until then.', lock: true, acts: [['See the RS Pass', 'pass', 'gold'], ['Keep painting', 'close']] });
  if (!(m.left > 0)) return say({ title: 'No saves left today', text: 'You can keep painting. Saving opens again tomorrow.', acts: [['OK', 'close']] });
  E.busy = true; drawBar();
  try { const blob = await exportPng(), mineC = MN()?.myCharacter?.(), made = isBase(E.baseId) && E.baseId !== 'blank' ? E.baseId : CHARACTERS.some(([c]) => c === mineC) ? mineC : 'nova'; E.mine = await api.skinUpload(blob, made); E.imageId = '';
    putSlots(slots().map((s, i) => s ? { ...s, worn: i === E.slot, skinId: i === E.slot ? E.mine?.skin?.id : s.skinId } : s));
    await refresh(); say({ title: 'Saved. You are wearing it.', text: E.mine?.review === 'before' ? 'Waiting for review. Only you see it for now.' : 'Other players see it in replays.', count: ['Saves left today', Number(E.mine?.left) || 0], good: true, acts: [['See it in the lobby', 'lobby', 'gold'], ['Keep painting', 'close']] });
  } catch (e) { say({ title: 'Not saved', text: e.message, acts: [['OK', 'close']] }); }
  E.busy = false; drawBar();
}
function say(n) { E.note = n; drawNote(); }

function gestures(el, A) {
  const pts = new Map(); let mode = '', last = null, g = null;
  el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return; try { el.setPointerCapture(e.pointerId); } catch (x) { } pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); e.preventDefault();
    if (pts.size === 2) { if (mode === 'paint') A.paintCancel(); const [p, q] = [...pts.values()]; g = { d: Math.hypot(p.x - q.x, p.y - q.y) || 1, x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; A.pinchStart(g.x, g.y); mode = 'pinch'; return; }
    if (pts.size > 2) return; last = { x: e.clientX, y: e.clientY };
    if (E.mode === 'paint' && e.button !== 2 && !e.shiftKey && A.paintStart(e.clientX, e.clientY)) mode = 'paint'; else { mode = 'drag'; A.dragStart(e.clientX, e.clientY); } });
  el.addEventListener('pointermove', (e) => { const p = pts.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY;
    if (mode === 'pinch') { if (pts.size < 2) return; const [a, b] = [...pts.values()]; A.pinch(g.d / (Math.hypot(a.x - b.x, a.y - b.y) || 1), g.x, g.y, (a.x + b.x) / 2 - g.x, (a.y + b.y) / 2 - g.y); return; }
    if (mode === 'paint') { const list = e.getCoalescedEvents?.() || []; for (const q of list.length ? list : [e]) A.paintMove(q.clientX, q.clientY); }
    else if (mode === 'drag') A.drag(e.clientX - last.x, e.clientY - last.y, e.clientX, e.clientY); last = { x: e.clientX, y: e.clientY }; });
  const up = (cancel) => (e) => { if (!pts.delete(e.pointerId)) return; if (mode === 'paint') { if (cancel) A.paintCancel(); else A.paintEnd(e.clientX, e.clientY); } if (!pts.size) mode = ''; else if (mode === 'pinch') mode = 'rest'; };
  el.addEventListener('pointerup', up(false)); el.addEventListener('pointercancel', up(true));
  el.addEventListener('wheel', (e) => { e.preventDefault(); A.wheel(e.deltaY, e.clientX, e.clientY); }, { passive: false }); el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('click', () => { }); el.addEventListener('mousedown', () => { });
  for (const t of ['touchstart', 'touchend']) el.addEventListener(t, (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
}
const syncTurn = () => { const t = rootEl && $('.sp-turn', rootEl); if (t && V) t.value = String(Math.round(((V.yaw * 180 / Math.PI + 180) % 360 + 360) % 360 - 180)); };
function runnerHands(cv) {
  let at = null, pend = null, cam = null, t0 = 0, work = 0, picks = 0;
  const hit = (x, y) => { const a = performance.now(), h = V.pick(x, y); if (h) stamp(h.x, h.y, M.triIsl[h.T]); work += performance.now() - a; picks++; return h; };
  gestures(cv, {
    paintStart(x, y) { if (E.tool === 'fill' || E.tool === 'picker') { pend = V.pick(x, y); if (pend && E.tool === 'picker') setColor(colorAt(pend.x, pend.y), true); return true; }
      beginWrite(); t0 = performance.now(); work = 0; picks = 0; hit(x, y); at = { x, y }; return true; },
    paintMove(x, y) { if (E.tool === 'picker') { const h = V.pick(x, y); if (h) { pend = h; setColor(colorAt(h.x, h.y), true); } return; } if (!W || !at) return;
      const n = Math.min(160, Math.max(1, Math.ceil(Math.hypot(x - at.x, y - at.y) / 1.5))); for (let i = 1; i <= n; i++) hit(at.x + (x - at.x) * i / n, at.y + (y - at.y) * i / n); at = { x, y }; },
    paintEnd() { if (E.tool === 'fill') { if (pend) fillPart(M.triPart[pend.T]); } else if (E.tool === 'picker') { if (pend) { setColor(colorAt(pend.x, pend.y)); useColor(); } }
      else if (W) { const cells = endWrite(); if (cells) { if (E.tool === 'pencil') useColor(); E.perf.strokes.push({ view: 'runner', cells, picks, workMs: +work.toFixed(2), msPerPick: +(work / (picks || 1)).toFixed(4), lastedMs: Math.round(performance.now() - t0) }); if (E.perf.strokes.length > 200) E.perf.strokes.shift(); } } pend = at = null; },
    paintCancel() { cancelWrite(); pend = at = null; },
    dragStart() { }, drag(dx, dy) { V.yaw += dx * .012; V.cy += dy * 2 * TAN * V.dist / (V.h || 300); V.limit(); syncTurn(); },
    pinchStart() { cam = { yaw: V.yaw, cx: V.cx, cy: V.cy, dist: V.dist }; },
    pinch(k, x, y, mx, my) { V.cx = cam.cx; V.cy = cam.cy; V.dist = cam.dist; V.zoomAt(x, y, cam.dist * k); V.yaw = cam.yaw + mx * .012; V.cy += my * 2 * TAN * V.dist / (V.h || 300); V.limit(); syncTurn(); },
    wheel(d, x, y) { V.zoomAt(x, y, V.dist * Math.exp(d * .0015)); },
  });
}
function sheetHands(cv) {
  let at = null, pend = null, cam = null, t0 = 0, work = 0, picks = 0;
  const inside = (p) => p[0] >= 0 && p[1] >= 0 && p[0] < SIDE && p[1] < SIDE, islAt = (p) => M.TERR[Math.floor(p[1]) * SIDE + Math.floor(p[0])];
  const put = (p) => { if (!inside(p)) return; const a = performance.now(); stamp(p[0], p[1], islAt(p)); work += performance.now() - a; picks++; };
  gestures(cv, {
    paintStart(x, y) { const p = SV.toSheet(x, y); if (E.tool === 'fill' || E.tool === 'picker') { pend = inside(p) ? p : null; if (pend && E.tool === 'picker') setColor(colorAt(p[0], p[1]), true); return true; }
      beginWrite(); t0 = performance.now(); work = 0; picks = 0; put(p); at = p; return true; },
    paintMove(x, y) { const p = SV.toSheet(x, y); if (E.tool === 'picker') { if (inside(p)) { pend = p; setColor(colorAt(p[0], p[1]), true); } return; } if (!W || !at) return;
      const step = W.cell / 2, n = Math.min(400, Math.max(1, Math.ceil(Math.hypot(p[0] - at[0], p[1] - at[1]) / step))); for (let i = 1; i <= n; i++) put([at[0] + (p[0] - at[0]) * i / n, at[1] + (p[1] - at[1]) * i / n]); at = p; },
    paintEnd() { if (E.tool === 'fill') { if (pend) fillPart(M.PTERR[Math.floor(pend[1]) * SIDE + Math.floor(pend[0])]); } else if (E.tool === 'picker') { if (pend) { setColor(colorAt(pend[0], pend[1])); useColor(); } }
      else if (W) { const cells = endWrite(); if (cells) { if (E.tool === 'pencil') useColor(); E.perf.strokes.push({ view: 'sheet', cells, picks, workMs: +work.toFixed(2), msPerPick: +(work / (picks || 1)).toFixed(4), lastedMs: Math.round(performance.now() - t0) }); } } pend = at = null; },
    paintCancel() { cancelWrite(); pend = at = null; },
    dragStart() { }, drag(dx, dy) { SV.x -= dx / SV.z; SV.y -= dy / SV.z; SV.limit(); },
    pinchStart() { cam = { z: SV.z, x: SV.x, y: SV.y }; },
    pinch(k, x, y, mx, my) { SV.z = cam.z; SV.x = cam.x; SV.y = cam.y; SV.zoomAt(x, y, cam.z / k); SV.x -= mx / SV.z; SV.y -= my / SV.z; SV.limit(); },
    wheel(d, x, y) { SV.zoomAt(x, y, SV.z * Math.exp(-d * .0015)); },
  });
}

const ICON = { undo: '<path d="M9 7L4 12l5 5M4 12h10a6 6 0 010 12h-2"/>', redo: '<path d="M15 7l5 5-5 5M20 12H10a6 6 0 000 12h2"/>', back: '<path d="M14 6l-6 6 6 6"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  pencil: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>', eraser: '<path d="M4 16l9-9 7 7-6 6H8z"/><path d="M9 20h11"/>', fill: '<path d="M5 13l7-7 7 7-6 6a2 2 0 01-3 0z"/><path d="M20 17c1 1.5 1 3 0 3s-1-1.5 0-3z"/>', picker: '<path d="M13 7l4 4M11 9l4 4-7 7H4v-4zM15 5l2-2 4 4-2 2z"/>',
  mirror: '<path d="M12 3v18M8 8l-4 4 4 4M16 8l4 4-4 4"/>', plus: '<path d="M12 5v14M5 12h14"/>', zin: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.6-4.6M11 8.5v5M8.5 11h5"/>', zout: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.6-4.6M8.5 11h5"/>',
  whole: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', grid: '<path d="M4 4h16v16H4zM4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16"/>', names: '<path d="M4 7h9l7 5-7 5H4z"/><circle cx="8" cy="12" r="1.1"/>',
  up: '<path d="M12 16V5M8 9l4-4 4 4M5 19h14"/>', down: '<path d="M12 5v11M8 12l4 4 4-4M5 19h14"/>', start: '<circle cx="12" cy="7" r="3"/><path d="M6 20v-3a6 6 0 0112 0v3"/>' };
const ic = (n) => `<svg class="sp-ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const XBTN = '<button class="x" data-close aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
const side = (box) => `<div class="sp-side">${[['zin', 'Closer'], ['zout', 'Further'], ['whole', 'Show all of it'], ['grid', 'Pixel grid']].concat(box === 'sheet' ? [['names', 'Names of the parts']] : []).map(([k, l]) => `<button type="button" class="sp-sb" data-sp-box="${box}" data-sp="${k}" aria-label="${nm(l)}" title="${nm(l)}"${Object.hasOwn(LOCAL_FR, l) ? ' data-no-i18n' : ''}>${ic(k)}</button>`).join('')}</div>`;
function shell() {
  return `<div class="sp-top"><button type="button" class="sp-ib" data-sp="back" aria-label="Back to the Locker">${ic('back')}</button><h2>Make your skin</h2>${XBTN}</div>
  <div class="sp-main"><div class="sp-segs"></div>
    <div class="sp-boxes"><div class="sp-box" data-box="runner"><canvas class="sp-gl" aria-label="Your runner: paint on it"></canvas><div class="sp-floor"></div>${side('runner')}<input class="sp-turn" type="range" min="-180" max="180" step="1" value="-20" aria-label="Turn your runner"></div>
      <div class="sp-box" data-box="sheet"><canvas class="sp-2d" aria-label="The flat skin sheet: paint on it"></canvas>${side('sheet')}</div></div>
    <div class="sp-tools"></div><div class="sp-now"></div><div class="sp-sws"></div><div class="sp-files"></div><div class="sp-bar"></div></div>
  <div class="sp-over" hidden></div><div class="sp-note" hidden></div>`;
}
const seg = (cls, label, attr, list, cur) => `<div class="sp-seg ${cls}" role="group" aria-label="${label}">${list.map(([v, l]) => `<button type="button" ${attr}="${v}" class="${cur === v ? 'on' : ''}" aria-pressed="${cur === v}">${l}</button>`).join('')}</div>`;
function drawSegs() { if (!rootEl) return; rootEl.dataset.view = E.view; rootEl.dataset.mode = E.mode; const el = $('.sp-segs', rootEl);
  el.innerHTML = (V ? seg('sp-views', 'View', 'data-sp-view', [['runner', lbl('Runner')], ['sheet', lbl('Sheet')]], E.view) : '') + seg('sp-modes', 'One finger', 'data-sp-mode', [['paint', lbl('Paint')], ['turn', V ? '<span class="sp-t1">' + lbl('Turn') + '</span><span class="sp-t2">' + lbl('Move') + '</span>' : lbl('Move')]], E.mode)
    + (V ? '' : '<p class="sp-nogl" role="status">The 3D runner cannot be shown on this device. Paint on the flat sheet.</p>');
  $$('.sp-sb[data-sp="grid"]', rootEl).forEach((b) => b.classList.toggle('on', E.grid)); $$('.sp-sb[data-sp="names"]', rootEl).forEach((b) => b.classList.toggle('on', E.names)); }
function drawTools() { if (!rootEl) return; const el = $('.sp-tools', rootEl), can = H.i > 0, re = H.i < H.steps.length;
  el.innerHTML = [['pencil', 'Pencil'], ['eraser', 'Eraser'], ['fill', 'Fill'], ['picker', 'Pick']].map(([t, l]) => `<button type="button" class="sp-tool${E.tool === t ? ' on' : ''}" data-sp-tool="${t}" aria-pressed="${E.tool === t}">${ic(t)}<span>${lbl(l)}</span></button>`).join('')
    + `<button type="button" class="sp-tool sp-mir${E.mirror ? ' on' : ''}" data-sp="mirror" aria-pressed="${E.mirror}">${ic('mirror')}<span>${lbl('Mirror')}</span></button>`
    + `<button type="button" class="sp-tool sp-un" data-sp="undo"${can ? '' : ' disabled'}>${ic('undo')}<span>${lbl('Undo')}</span></button><button type="button" class="sp-tool sp-un" data-sp="redo"${re ? '' : ' disabled'}>${ic('redo')}<span>${lbl('Redo')}</span></button>`; }
function drawPal() { if (!rootEl) return; const sw = (c, extra = '') => `<button type="button" class="sp-sw${E.color === c ? ' on' : ''}${extra}" data-sp-color="${c}" style="--c:${c}" aria-label="${nm('Colour')} ${c}" data-no-i18n></button>`;
  $('.sp-now', rootEl).innerHTML = `<div class="sp-sizes" role="group" aria-label="Brush size">${[1, 2, 3].map((s) => `<button type="button" class="sp-size${E.size === s ? ' on' : ''}" data-sp-size="${s}" aria-label="Brush ${s}" aria-pressed="${E.size === s}"><i style="width:${4 + s * 5}px;height:${4 + s * 5}px"></i></button>`).join('')}</div>
      <span class="sp-cur" style="--c:${E.color}" aria-label="Your colour"></span><div class="sp-rec" aria-label="Colours you used">${E.recent.map((c) => sw(c, ' sm')).join('') || '<small>Colours you use show up here</small>'}</div>`;
  $('.sp-sws', rootEl).innerHTML = `${PALETTE.map((c) => sw(c)).join('')}<label class="sp-sw any" aria-label="Any colour"><input type="color" data-sp-any value="${E.color}"></label>`; }
function drawFiles() { if (!rootEl) return; $('.sp-files', rootEl).innerHTML = `<button type="button" class="btn sm sp-fb" data-sp="start">${ic('start')}<span>Chọn mẫu</span></button><label class="btn sm sp-fb sp-file">${ic('up')}<span>Tải ảnh lên</span><input type="file" accept="image/png,image/jpeg,image/webp" data-sp-file></label><button type="button" class="btn sm sp-fb" data-sp="downloads">${ic('down')}<span>Tải xuống</span></button><a class="btn sm sp-fb sp-website" href="https://mr0c-hook-rsvip.vercel.app" target="_blank" rel="noopener noreferrer">MY WEBSITE MAKE SKIN</a>`; }
function drawBar() { if (!rootEl) return; const m = E.mine, pass = !!m?.pass;
  $('.sp-bar', rootEl).innerHTML = `<button type="button" class="btn gold sp-save" data-sp="save"${E.busy ? ' disabled' : ''}>${pass || !S.signedIn ? '' : ic('lock')}<span>${E.busy ? 'Savingâ€¦' : pass ? 'Save and wear' : 'Wear it'}</span>${!pass && S.signedIn ? '<em>RS Pass</em>' : ''}</button>`; }
function drawNote() { if (!rootEl) return; const el = $('.sp-note', rootEl), n = E.note; el.hidden = !n; if (!n) return;
  el.innerHTML = `<div class="card sp-sheet${n.good ? ' good' : ''}">${n.lock ? `<span class="sp-lock">${ic('lock')}</span>` : ''}<div><b>${lbl(n.title)}</b>${n.text ? `<p>${esc(n.text)}</p>` : ''}${n.why ? `<p translate="no" data-no-i18n>${esc(n.why)}</p>` : ''}${n.count ? `<p class="sp-count"><span>${esc(n.count[0])}</span> <b>${Number(n.count[1]) || 0}</b></p>` : ''}</div><div class="sp-acts">${n.acts.map(([l, a, k]) => `<button type="button" class="btn sm${k ? ' ' + k : ''}" data-sp-note="${a}">${lbl(l)}</button>`).join('')}</div></div>`; }
function drawOver() { if (!rootEl) return; const el = $('.sp-over', rootEl); el.hidden = !E.over; if (!E.over) return;
  el.innerHTML = `<div class="sp-ohead"><b>${lbl('Start from')}</b><small>Your painting is replaced. Undo brings it back.</small><button type="button" class="sp-ib" data-sp="over-close" aria-label="Close">${ic('plus')}</button></div>
    <div class="sp-bases"><button type="button" class="sp-base${E.baseId === 'blank' && !E.raw ? ' on' : ''}" data-sp-base="blank"><span class="sp-blank"></span><span>${lbl('Blank')}</span></button>${CHARACTERS.filter(([id]) => START.includes(id)).map(([id, name]) => `<button type="button" class="sp-base${E.baseId === id && !E.raw ? ' on' : ''}" data-sp-base="${id}"><img src="art/characters/${id}.png" alt="" loading="lazy"><span translate="no" data-no-i18n>${name}</span></button>`).join('')}</div>`; }
const drawAll = () => { drawSegs(); drawTools(); drawPal(); drawFiles(); drawBar(); drawNote(); drawOver(); };

const shown = () => root.classList.contains('panel-open') && $('#panel')?.dataset.id === 'skinpaint';
function frame() { if (!rootEl) return; requestAnimationFrame(frame); if (!shown()) return; const a = performance.now(), did = flush();
  if (V) { if (texDirty && V.resize()) { V.setTexture(doc); texDirty = false; } if (V.dirty) V.render(); } if (SV && SV.dirty) SV.render();
  if (did) { E.perf.frames.push(+(performance.now() - a).toFixed(2)); if (E.perf.frames.length > 600) E.perf.frames.shift(); } }
const rollName = () => pickOf(NAME_A) + ' ' + pickOf(NAME_B);
async function open(slotIndex) {
  await assets(); const all = slots(); let i = Number.isInteger(slotIndex) ? slotIndex : all.findIndex((s) => s && s.worn); if (i < 0) i = Math.max(0, all.findIndex((s) => !s)); E.slot = i; const sl = all[i], mine = MN()?.myCharacter?.() || 'nova';
  E.name = sl?.name || rollName(); E.note = null; E.over = ''; H.steps = []; H.i = 0; W = null;
  if (sl?.png) { try { const d = await pixelsOfPng(sl.png) || await (async () => { const img = await loadImg(sl.png), c = canvasOf(), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, SIDE, SIDE); const q = new Uint32Array(x.getImageData(0, 0, SIDE, SIDE).data.buffer); for (let k = 0; k < AREA; k++) q[k] |= 0xFF000000; return q; })();
      E.look = 'chunky'; E.baseId = sl.baseId || 'blank'; E.raw = false; const px = pixelate(d, LOOKS.chunky.cell); D32.set(px); B32.set(isBase(E.baseId) ? pixelate(await srcOf(E.baseId), LOOKS.chunky.cell) : px); touchAll(); } catch (e) { await startFrom(START.includes(mine) ? mine : 'blank', true); } }
  else await startFrom(START.includes(mine) ? mine : 'blank', true);
  MN().openPanel('skinpaint'); for (let k = 0; k < 80 && !$('#panel .sp-shell'); k++) await new Promise((r) => setTimeout(r, 25)); mount(); E.dirtySlot = false; drawAll(); if (V) { V.yaw = -.35; V.grid = E.grid ? grid().N : 0; V.resize(); V.whole(); syncTurn(); } if (SV) { SV.w = 0; }
}
function mount() {
  const sh = $('#panel .sp-shell'); if (!sh) return;
  if (!rootEl) { rootEl = document.createElement('div'); rootEl.className = 'sp'; rootEl.innerHTML = shell(); const gl = $('.sp-gl', rootEl), c2 = $('.sp-2d', rootEl); let v = null; try { v = makeViewer(gl); } catch (e) { v = null; } V = v; SV = makeSheet(c2);
    if (V) runnerHands(gl); else { rootEl.dataset.nogl = '1'; E.view = 'sheet'; } sheetHands(c2); requestAnimationFrame(frame); }
  if (rootEl.parentNode !== sh) sh.appendChild(rootEl); texDirty = true; if (V) V.dirty = true; if (SV) SV.dirty = true; drawAll();
}
const watch = () => { const p = document.getElementById('panel'); if (!p) return false; new MutationObserver(() => { if (p.dataset.id === 'skinpaint') mount(); else if (rootEl && E.dirtySlot) keepSlot(); }).observe(p, { childList: true, attributes: true, attributeFilter: ['data-id'] }); return true; };
if (!watch()) { const t = setInterval(() => { if (watch()) clearInterval(t); }, 50); }
document.addEventListener('click', (e) => { if (rootEl && E.dirtySlot && e.target.closest?.('[data-close]') && rootEl.contains(e.target)) keepSlot(); }, true);

function lockerCard() {
  const m = E.mine; if (!S.signedIn || !m || m.enabled !== true) return '';
  const sl = slots(), s = m.skin, has = sl.some(Boolean);
  const what = 'Paint your own skin, pixel by pixel, or upload one.'; let line, why = '', state = 'none';
  if (m.banned) { state = 'barred'; line = 'Skin making is switched off for this account.'; why = m.banned.reason || ''; }
  else if (!m.pass) { state = s ? 'pass-ended' : 'no-pass'; line = s ? 'Your RS Pass ended. Your skin is kept and comes back with the Pass.' : has ? 'Your skin is ready. Wearing it comes with the RS Pass.' : what + ' Try it now. Wearing it comes with the RS Pass.'; }
  else if (s?.hidden) { state = 'hidden'; line = 'Hidden for now. Players reported this skin and staff will look at it. Until then nobody else sees it.'; }
  else if (s?.status === 'removed') { state = 'removed'; line = 'Removed by staff. Make another one.'; why = s.reason || ''; }
  else if (s?.status === 'refused') { state = 'removed'; line = 'Not approved. Make another one.'; why = s.reason || ''; }
  else if (s?.status === 'approved') { state = 'worn'; line = 'You are wearing your own skin. Other players see it in replays.'; }
  else if (s?.status === 'pending') { state = 'worn'; line = 'Saved. Waiting for review. Only you see it for now.'; }
  else line = what + ' Other players see your skin in replays.';
  const wornOk = state === 'worn', tag = state === 'hidden' ? 'Hidden' : state === 'pass-ended' ? 'Kept' : wornOk ? 'Wearing' : '';
  const away = s && tag && E.wornThumb && !sl.some((x) => x?.worn) ? sl.findIndex((x) => !x) : -1;
  return `<div class="lbl-s locker-sec">Your own skin</div>
    <div class="card st sp-card" data-sp-state="${state}"><div class="sp-slots">${sl.map((x, i) => i === away ? `<button type="button" class="sp-slot${wornOk ? ' worn' : ''}" data-sp-slot="${i}" aria-label="Your saved skin"><img src="${E.wornThumb}" alt=""><span>Saved skin</span><em>${lbl(tag)}</em></button>`
      : `<button type="button" class="sp-slot${x ? '' : ' empty'}${x?.worn && wornOk ? ' worn' : ''}" data-sp-slot="${i}"${x ? '' : ' aria-label="New skin"'}>${x?.thumb ? `<img src="${x.thumb}" alt="">` : `<span class="sp-plus">${ic('plus')}</span>`}<span translate="no" data-no-i18n>${x ? esc(x.name) : 'New skin'}</span>${x?.worn && s && tag ? `<em>${lbl(tag)}</em>` : ''}</button>`).join('')}</div>
      <div class="sp-cbody"><p class="sp-line" role="status">${line}</p>${why ? `<p class="sp-why" translate="no" data-no-i18n>${esc(why)}</p>` : ''}
        <div class="sp-acts"><button type="button" class="btn gold" data-sp="open">Make your skin</button>${!m.pass ? '<button type="button" class="btn navy" data-open="pass">See the RS Pass</button>' : ''}${s && m.pass ? '<button type="button" class="btn" data-sp="off">Take it off</button>' : ''}${m.staff ? `<button type="button" class="btn navy" data-sp="review"><span>Review skins</span>${m.waiting ? ` <b class="os-count">${Number(m.waiting) || 0}</b>` : ''}</button>` : ''}</div>
        ${m.pass && !m.banned ? `<p class="sp-saves"><span>Saves left today</span> <b>${Number(m.left) || 0}</b></p>` : ''}</div></div>`;
}

const R = { list: null, all: false, note: '', pics: new Map() };
const XBTN2 = '<button class="x" data-close aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
function reviewPanel() {
  const r = R.list, head = `<div class="ph"><h2>Review skins</h2>${XBTN2}</div>`;
  const tabs = `<div class="os-tabs"><span class="qtabs"><button type="button" class="${R.all ? '' : 'on'}" data-os-tab="open">${lbl('Waiting')}</button><button type="button" class="${R.all ? 'on' : ''}" data-os-tab="all">${lbl('All')}</button></span></div>`;
  if (!r) return head + tabs + '<div class="card st"><span class="lbl-s">Loadingâ€¦</span></div>';
  const row = (s) => {
    const pic = R.pics.get(s.id), state = s.hidden ? 'hidden by reports' : s.status === 'pending' ? 'waiting' : s.status;
    const acts = s.status === 'pending' ? ['approve', 'refuse'] : s.status === 'approved' ? (s.hidden || (s.reports && !s.confirmed) ? ['approve', 'remove'] : ['remove']) : s.status === 'replaced' && s.picture ? ['remove'] : [];
    return `<div class="card st os-row" data-os-skin="${esc(s.id)}">${pic ? `<img class="os-thumb" src="${pic}" alt="The picture">` : `<div class="os-thumb os-gone"><span>${s.picture ? 'Loadingâ€¦' : 'Picture deleted'}</span></div>`}
      <div class="os-body"><b class="os-name" translate="no" data-no-i18n>${esc(s.name)}</b>
        <p class="os-meta"><span>${lbl(state)}</span>${s.othersSee ? ' Â· <span>others see it</span>' : ''}${s.reports ? ` Â· <span>${lbl('reports')}</span> <b>${Number(s.reports) || 0}</b>` : ''}${s.by ? ` Â· <span translate="no" data-no-i18n>${esc(s.by)}</span>` : ''}</p>
        ${s.reason ? `<p class="os-why" translate="no" data-no-i18n>${esc(s.reason)}</p>` : ''}${(s.notes || []).map((n) => `<p class="os-why" translate="no" data-no-i18n>â€œ${esc(n)}â€</p>`).join('')}
        ${acts.length ? `<div class="os-acts"><input class="os-reason" type="text" maxlength="200" placeholder="Reason (the player reads it)" aria-label="Reason" data-os-reason>
          ${acts.map((a) => `<button type="button" class="btn sm${a === 'approve' ? ' gold' : ''}" data-os-act="${a}">${lbl(a === 'approve' ? 'Approve' : a === 'refuse' ? 'Refuse' : 'Remove')}</button>`).join('')}
          <button type="button" class="btn sm" data-os-bar="${esc(s.playerId)}">Bar from uploading</button></div>` : ''}</div></div>`;
  };
  const barred = (r.barred || []).map((b) => `<div class="mrow os-barred"><div class="grow"><b translate="no" data-no-i18n>${esc(b.name)}</b><small translate="no" data-no-i18n>${esc(b.reason)}</small></div><button type="button" class="btn sm" data-os-unbar="${esc(b.playerId)}">Allow again</button></div>`).join('');
  return head + tabs + (R.note ? `<p class="rs-shop-status" role="status">${esc(R.note)}</p>` : '')
    + (r.skins.length ? r.skins.map(row).join('') : '<div class="card st"><span class="lbl-s">Nothing waits for review.</span></div>')
    + (barred ? `<div class="lbl-s locker-sec" style="margin-top:18px">Barred from uploading</div>${barred}` : '');
}
const reviewShown = () => root.classList.contains('panel-open') && $('#panel')?.dataset.id === 'skins';
async function loadReview() {
  try { R.list = await api.staffSkins(R.all); R.note = ''; } catch (e) { R.list = { skins: [], barred: [] }; R.note = e.message; }
  if (reviewShown()) MN().openPanel('skins', true);
  for (const s of R.list.skins) if (s.picture && !R.pics.has(s.id)) {
    try {
      const r = await api.skin(s.id); if (!isPng(r?.image)) continue;
      if (R.pics.size >= 120) R.pics.delete(R.pics.keys().next().value); R.pics.set(s.id, r.image);
      const el = document.querySelector('[data-os-skin="' + s.id + '"] .os-thumb');
      if (el && el.tagName !== 'IMG') { const img = document.createElement('img'); img.className = 'os-thumb'; img.alt = 'The picture'; img.src = r.image; el.replaceWith(img); }
    } catch (e) { }
  }
}
function openReview() { if (!E.mine?.staff) return; R.list = null; if (MN()?.openId !== 'skins') MN().openPanel('skins'); loadReview(); }
async function act(id, action, reason) { try { await api.staffSkin(id, action, reason); R.note = ''; } catch (e) { R.note = e.message; } await loadReview(); refresh(); }
async function bar(player, onNow, reason) { try { await api.staffSkinBar(player, onNow, reason); R.note = ''; } catch (e) { R.note = e.message; } await loadReview(); }
document.addEventListener('click', (e) => {
  const tab = e.target.closest?.('[data-os-tab]'); if (tab) { R.all = tab.dataset.osTab === 'all'; R.list = null; if (reviewShown()) MN().openPanel('skins', true); loadReview(); return; }
  const a = e.target.closest?.('[data-os-act]');
  if (a) { const row = a.closest('[data-os-skin]'), reason = row?.querySelector('[data-os-reason]')?.value.trim() || '';
    if (a.dataset.osAct !== 'approve' && !reason) { R.note = 'Write a short reason first: the player reads it.'; MN().openPanel('skins', true); return; }
    act(row.dataset.osSkin, a.dataset.osAct, reason); return; }
  const br = e.target.closest?.('[data-os-bar]'); if (br) { const reason = br.closest('[data-os-skin]')?.querySelector('[data-os-reason]')?.value.trim() || ''; if (!reason) { R.note = 'Write a short reason first: the player reads it.'; MN().openPanel('skins', true); return; } bar(br.dataset.osBar, true, reason); return; }
  const un = e.target.closest?.('[data-os-unbar]'); if (un) bar(un.dataset.osUnbar, false, '');
});
function redrawLocker() {
  const p = $('#panel');
  if (MN()?.openId === 'locker' && root.classList.contains('panel-open') && p?.dataset.id === 'locker') {
    const old = $('.sp-card', p), lab = old?.previousElementSibling?.classList.contains('locker-sec') ? old.previousElementSibling : null, c = lockerCard();
    if (old) { if (c) (lab || old).insertAdjacentHTML('beforebegin', c); lab?.remove(); old.remove(); }
    else if (c) { const pv = $('.locker-preview', p); let at = pv?.nextElementSibling; while (at && !at.classList.contains('locker-sec')) at = at.nextElementSibling;
      if (at) at.insertAdjacentHTML('beforebegin', c); else if (pv) pv.insertAdjacentHTML('afterend', c); else $('.ph', p)?.insertAdjacentHTML('afterend', c); }
  }
  if (rootEl) drawBar();
}
function install() {
  const panels = MN()?.PANELS; if (!panels || !panels.locker) return false; const locker = panels.locker;
  const ROWS = '<div class="lbl-s locker-sec">Cape</div>';
  panels.locker = () => { if (S.signedIn && Date.now() - E.mineAt > (E.mine && E.mine.enabled === false ? 300000 : 20000)) refresh(); const h = locker(), c = lockerCard(); if (!c) return h;
    const at = h.indexOf(ROWS); return at >= 0 ? h.slice(0, at) + c + h.slice(at) : h.replace(/(<div class="ph">[\s\S]*?<\/div>)/, (m0) => m0 + c); };
  panels.skinpaint = () => '<div class="sp-shell"></div>'; panels.skins = reviewPanel; return true;
}
if (!install()) { const t = setInterval(() => { if (install()) clearInterval(t); }, 50); }

document.addEventListener('click', async (e) => {
  const t = e.target.closest?.('[data-sp],[data-sp-view],[data-sp-mode],[data-sp-tool],[data-sp-size],[data-sp-color],[data-sp-base],[data-sp-note],[data-sp-slot]'); if (!t) return; const d = t.dataset;
  if (d.spSlot !== undefined) return open(Number(d.spSlot));
  if (d.sp === 'open') return open();
  if (d.sp === 'review') return openReview();
  if (d.sp === 'off') { try { E.mine = await api.skinRemove(); } catch (x) { } putSlots(slots().map((s) => s ? { ...s, worn: false } : s)); return refresh(); }
  if (!rootEl) return; const box = d.spBox;
  if (d.sp === 'back') { keepSlot(); MN().openPanel('locker'); }
  else if (d.sp === 'undo') undo(); else if (d.sp === 'redo') redo(); else if (d.sp === 'save') save();
  else if (d.sp === 'mirror') { E.mirror = !E.mirror; drawTools(); }
  else if (d.sp === 'zin' || d.sp === 'zout') { const k = d.sp === 'zin' ? 1 / 1.5 : 1.5; if (box === 'runner' && V) { const r = V.canvas.getBoundingClientRect(); V.zoomAt(r.left + r.width / 2, r.top + r.height / 2, V.dist * k); } else if (SV) { const r = SV.canvas.getBoundingClientRect(); SV.zoomAt(r.left + (r.width - SV.inset) / 2, r.top + r.height / 2, SV.z / k); } }
  else if (d.sp === 'whole') { if (box === 'runner' && V) V.whole(); else if (SV) SV.whole(); }
  else if (d.sp === 'grid') { E.grid = !E.grid; if (V) { V.grid = E.grid ? grid().N : 0; V.dirty = true; } if (SV) SV.dirty = true; drawSegs(); }
  else if (d.sp === 'names') { E.names = !E.names; if (SV) SV.dirty = true; drawSegs(); }
  else if (d.sp === 'start') { E.over = 'start'; drawOver(); } else if (d.sp === 'over-close') { E.over = ''; drawOver(); }
  else if (d.sp === 'downloads') say({ title: 'Download', text: 'Your skin as a PNG file, or the blank template (the parts outlined and named) to paint in any picture program and upload here.', acts: [['Your skin', 'dl-skin', 'gold'], ['Template', 'dl-template'], ['Close', 'close']] });
  else if (d.spView) { E.view = d.spView; drawSegs(); if (V) V.dirty = true; if (SV) SV.dirty = true; }
  else if (d.spMode) { E.mode = d.spMode; drawSegs(); }
  else if (d.spTool) { E.tool = d.spTool; if (E.mode !== 'paint') { E.mode = 'paint'; drawSegs(); } drawTools(); }
  else if (d.spSize) { E.size = Number(d.spSize); drawPal(); }
  else if (d.spColor) setColor(d.spColor);
  else if (d.spBase) { E.over = ''; drawOver(); await startFrom(d.spBase); }
  else if (d.spNote) { const a = d.spNote; E.note = null; drawNote(); if (a === 'pass') MN().openPanel('pass'); else if (a === 'lobby') MN().closePanel?.(); else if (a === 'dl-skin') download('skin'); else if (a === 'dl-template') download('template'); }
});
document.addEventListener('input', (e) => { const t = e.target; if (!rootEl || !rootEl.contains(t)) return; if (t.classList.contains('sp-turn') && V) { V.yaw = Number(t.value) * Math.PI / 180; V.dirty = true; } });
document.addEventListener('change', (e) => { const t = e.target; if (!rootEl || !rootEl.contains(t)) return;
  if (t.dataset.spAny !== undefined) setColor(t.value); else if (t.dataset.spFile !== undefined && t.files && t.files[0]) { const f = t.files[0]; t.value = ''; usePicture(f); } });
document.addEventListener('keydown', (e) => { if (!rootEl || !shown() || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return; const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); } else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); redo(); }
  else if (!e.ctrlKey && !e.metaKey && !e.altKey) { const tool = { b: 'pencil', p: 'pencil', e: 'eraser', g: 'fill', f: 'fill', i: 'picker' }[k]; if (tool) { E.tool = tool; drawTools(); } else if (k === 'm') { E.mirror = !E.mirror; drawTools(); } else if (k === '1' || k === '2' || k === '3') { E.size = Number(k); drawPal(); } } });
const due = () => !(E.mine && E.mine.enabled === false && Date.now() - E.mineAt < 300000);
S.on('signed-in', () => { E.mineAt = 0; refresh(); }); S.on('signed-out', () => { E.mine = null; R.list = null; setImage('', ''); });
try { S.socket?.on?.('profile-changed', () => { if (due()) refresh(); }); } catch (e) { }
try { window.__i18n?.on?.(() => { if (SV) SV.dirty = true; drawAll(); redrawLocker(); }); } catch (e) { }
if (S.signedIn) refresh(); else S.on('ready', () => { if (S.signedIn && !E.mineAt && !asking) refresh(); });
Object.assign(E, { open, refresh, save, keepSlot, startFrom, usePicture, download, undo, redo, flush, LOOKS, PART, SIDE, viewer: () => V, sheet: () => SV, model: () => M, mesh: () => MESH, cells: grid, doc32: () => D32, base32: () => B32, canvas: doc, history: H, pointOf, mirrorOf, templateCanvas, exportPng, pixelate, srcOf,
  hash: (a = D32) => { let h = 2166136261; for (let i = 0; i < a.length; i++) { h ^= a[i]; h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, '0'); } });

const css = document.createElement('style'); css.dataset.skinPaint = '';
css.textContent = `#panel[data-id="skinpaint"]{padding:20px 26px}
.sp{position:relative;display:grid;grid-template-columns:minmax(0,1fr);gap:12px;min-height:100%;align-content:start}.sp-top{display:flex;align-items:center;gap:10px}.sp-top h2{margin:0;flex:1;font:300 32px/1 var(--display);letter-spacing:-.03em}
.sp-ic{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none}
.sp-ib{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.85);box-shadow:inset 0 0 0 1px var(--edge),0 8px 20px -12px rgba(20,70,160,.5);color:var(--navy);flex:none}
.sp-main{position:relative;display:grid;gap:10px 14px;grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"segs segs segs" "boxes boxes boxes" "tools now now" "sws sws bar";align-items:center}
.sp-segs{grid-area:segs;display:flex;gap:10px;flex-wrap:wrap}.sp-boxes{grid-area:boxes;display:grid;grid-template-columns:1fr 1fr;gap:14px}.sp-tools{grid-area:tools}.sp-now{grid-area:now}.sp-sws{grid-area:sws}.sp-bar{grid-area:bar;justify-self:end}
.sp-seg{display:inline-flex;gap:3px;padding:3px;border-radius:999px;background:rgba(40,90,170,.1)}.sp-seg button{height:34px;min-height:0!important;padding:0 16px;border-radius:999px;font:600 13px/1 var(--text);color:var(--muted);white-space:nowrap}.sp-seg button.on{background:#fff;color:var(--navy);box-shadow:0 6px 14px -8px rgba(20,70,160,.5)}
.sp-modes button.on{background:var(--navy);color:#fff}.sp-looks button.on{background:linear-gradient(180deg,var(--gold1),var(--gold2));color:#2a1a00}.sp-views{display:none}.sp-t2::before{content:' / '}
.sp-box{position:relative;height:clamp(280px,calc(100vh - 470px),560px);border-radius:22px;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;background:radial-gradient(120% 85% at 50% 18%,#fff 0%,#e9f3ff 52%,#cfe4fc 100%);box-shadow:inset 0 0 0 1px var(--edge),0 18px 34px -22px rgba(20,70,160,.55)}
.sp-box[data-box="sheet"]{background:#dfe8f4}.sp-gl,.sp-2d{position:absolute;inset:0;width:100%;height:100%;display:block;z-index:1;touch-action:none}.sp[data-mode="paint"] .sp-gl,.sp[data-mode="paint"] .sp-2d{cursor:crosshair}.sp[data-mode="turn"] .sp-gl,.sp[data-mode="turn"] .sp-2d{cursor:grab}
.sp-floor{position:absolute;left:50%;bottom:30px;width:44%;height:18px;transform:translateX(-50%);background:radial-gradient(closest-side,rgba(20,60,140,.28),transparent)}
.sp-side{position:absolute;z-index:2;right:7px;top:8px;display:grid;gap:5px}.sp-sb{width:34px;height:34px;min-height:0!important;border-radius:11px;display:grid;place-items:center;color:var(--navy);background:rgba(255,255,255,.86);box-shadow:inset 0 0 0 1px var(--edge)}.sp-sb .sp-ic{width:18px;height:18px}.sp-sb.on{background:var(--navy);color:#fff;box-shadow:none}
.sp-turn{position:absolute;z-index:2;left:14px;right:52px;bottom:4px;width:auto;height:28px;min-height:0!important;accent-color:#12305c;margin:0}
.sp-tools{display:grid;grid-template-columns:repeat(7,54px);gap:6px}.sp-tool{height:50px;min-height:0!important;border-radius:14px;display:grid;place-items:center;align-content:center;gap:3px;font:600 10.5px/1 var(--text);color:var(--muted);background:rgba(255,255,255,.75);box-shadow:inset 0 0 0 1px var(--edge);padding:0}
.sp-tool.on{background:var(--navy);color:#fff;box-shadow:none}.sp-tool:disabled{opacity:.35}.sp-tool.sp-mir{margin-left:6px}.sp-tool.sp-mir.on{background:#1f6fd6}.sp-tool.sp-un{background:rgba(40,90,170,.1);box-shadow:none;color:var(--navy)}
.sp-now{display:flex;align-items:center;gap:10px;min-width:0}.sp-sizes{display:flex;gap:5px;flex:none}.sp-size{width:36px;height:36px;min-height:0!important;border-radius:11px;display:grid;place-items:center;background:rgba(255,255,255,.75);box-shadow:inset 0 0 0 1px var(--edge);padding:0}.sp-size i{display:block;background:var(--navy);border-radius:1.5px}.sp-size.on{box-shadow:inset 0 0 0 2px #f0b23a;background:#fff}
.sp-cur{width:36px;height:36px;border-radius:11px;background:var(--c);box-shadow:inset 0 0 0 2px #fff,0 0 0 2px #12305c;flex:none}.sp-rec{display:flex;gap:5px;align-items:center;min-width:0;overflow:hidden}.sp-rec small{font:500 11.5px/1.2 var(--text);color:var(--muted)}
.sp-sws{display:grid;grid-template-columns:repeat(19,minmax(0,1fr));gap:6px}.sp-sw{position:relative;height:30px;min-height:0!important;border-radius:9px;background:var(--c);box-shadow:inset 0 0 0 1px rgba(8,20,45,.25);padding:0;overflow:hidden}.sp-sw.sm{width:26px;height:26px;flex:none}
.sp-sw.on{box-shadow:inset 0 0 0 2px #fff,0 0 0 2px #12305c}.sp-sw.any{background:conic-gradient(#f55,#fc3,#6d5,#3cf,#75f,#f5c,#f55);cursor:pointer;display:block}.sp-sw.any input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
.sp-files{display:flex;gap:7px;justify-content:flex-end;position:absolute;right:0;top:0}.sp-fb{height:38px;min-height:0!important;padding:0 13px;gap:6px;white-space:nowrap}.sp-fb .sp-ic{width:17px;height:17px}.sp-file{position:relative;overflow:hidden;cursor:pointer}.sp-file input{position:absolute;inset:0;opacity:0;cursor:pointer;font-size:0}
.sp-save{height:46px;padding:0 22px;gap:7px;white-space:nowrap}.sp-save em{font:700 10px/1 var(--text);font-style:normal;letter-spacing:.06em;text-transform:uppercase;padding:4px 7px;border-radius:999px;background:rgba(42,26,0,.16)}.sp-save .sp-ic{width:16px;height:16px}
.sp-note{position:sticky;bottom:6px;z-index:6}.sp-sheet{display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px;padding:16px 18px;background:rgba(255,255,255,.97);box-shadow:inset 0 0 0 1px var(--edge),0 24px 50px -18px rgba(12,35,66,.6)}.sp-sheet>div:first-of-type{flex:1 1 220px;min-width:0}
.sp-sheet b{display:block;font:600 17px/1.2 var(--display)}.sp-sheet p{margin:4px 0 0;font-size:13.5px;line-height:1.35;color:var(--muted);overflow-wrap:anywhere}.sp-sheet.good{box-shadow:inset 0 0 0 2px #35b36f,0 24px 50px -18px rgba(12,35,66,.6)}.sp-lock{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(180deg,var(--gold1),var(--gold2));color:#2a1a00;flex:none}
.sp-acts{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.sp-over{position:absolute;z-index:5;inset:50px 0 0 0;border-radius:22px;padding:14px;background:rgba(240,246,255,.99);box-shadow:inset 0 0 0 1px var(--edge);overflow:auto;display:grid;gap:12px;align-content:start}.sp-over[hidden]{display:none}
.sp-ohead{display:flex;align-items:center;gap:10px}.sp-ohead b{font:600 18px/1.1 var(--display)}.sp-ohead small{flex:1;font:500 12px/1.25 var(--text);color:var(--muted)}.sp-ohead .sp-ib{width:36px;height:36px;transform:rotate(45deg)}
.sp-bases{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:8px}.sp-base{padding:7px 3px 8px;border-radius:16px;display:grid;justify-items:center;gap:4px;background:rgba(255,255,255,.75);box-shadow:inset 0 0 0 1px var(--edge)}.sp-base img,.sp-blank{width:54px;height:66px;object-fit:contain}.sp-blank{border-radius:12px;background:${BLANK};box-shadow:inset 0 0 0 2px rgba(40,90,170,.25)}.sp-base span:last-child{font:600 11.5px/1 var(--text)}.sp-base.on{box-shadow:inset 0 0 0 2px #f0b23a;background:#fff}
.sp-card{display:flex;gap:20px;align-items:center;margin-bottom:18px;padding:16px 20px}.sp-card b{font:inherit;font-weight:700;display:inline;margin:0}
.sp-slots{display:flex;gap:8px;flex:none}.sp-slot{position:relative;width:84px;padding:6px 4px 8px;border-radius:18px;display:grid;justify-items:center;gap:4px;background:rgba(255,255,255,.7);box-shadow:inset 0 0 0 1px var(--edge)}.sp-slot img{width:66px;height:88px;object-fit:contain;image-rendering:auto;filter:drop-shadow(0 8px 10px rgba(20,60,140,.25))}
.sp-slot span{font:600 11px/1.15 var(--text);max-width:76px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sp-slot .sp-plus{width:66px;height:88px;display:grid;place-items:center;border-radius:14px;border:2px dashed rgba(40,90,170,.25);color:var(--muted)}
.sp-slot.worn{box-shadow:inset 0 0 0 2px #f0b23a,0 10px 20px -14px rgba(220,140,20,.8);background:#fff}.sp-slot em{position:absolute;top:-7px;left:50%;transform:translateX(-50%);font:700 9.5px/1 var(--text);font-style:normal;letter-spacing:.08em;text-transform:uppercase;padding:4px 7px;border-radius:999px;background:linear-gradient(180deg,var(--gold1),var(--gold2));color:#2a1a00;white-space:nowrap}
.sp-card[data-sp-state="hidden"] .sp-slot em,.sp-card[data-sp-state="pass-ended"] .sp-slot em{background:#5b6b86;color:#fff}.sp-card[data-sp-state="hidden"] .sp-slot.worn,.sp-card[data-sp-state="pass-ended"] .sp-slot.worn{box-shadow:inset 0 0 0 2px #9aa7ba}
.sp-cbody{min-width:0;display:grid;gap:9px;flex:1}.sp-line{margin:0;font-size:15px;line-height:1.35}.sp-why{margin:0;font-size:13px;opacity:.75;overflow-wrap:anywhere}.sp-saves{margin:0;font-size:12px;opacity:.7}
@media(max-width:860px){#panel[data-id="skinpaint"]{padding:12px 12px 14px}.sp{gap:8px}.sp-top h2{font-size:24px}.sp-top .x,.sp-top .sp-ib{width:38px;height:38px}
.sp-main{grid-template-columns:minmax(0,1fr);grid-template-areas:"segs" "boxes" "tools" "now" "sws" "files" "bar";gap:8px}.sp-files{grid-area:files}.sp-segs{gap:5px;flex-wrap:nowrap}.sp-views{display:inline-flex}.sp-seg{flex:1 1 0;min-width:0}.sp-seg button{flex:1 1 0;min-width:0;height:32px;padding:0 2px;font-size:12.5px}
.sp-boxes{grid-template-columns:minmax(0,1fr)}.sp[data-view="runner"] .sp-box[data-box="sheet"],.sp[data-view="sheet"] .sp-box[data-box="runner"]{display:none}.sp-t2::before{content:''}.sp[data-view="runner"] .sp-t2{display:none}.sp[data-view="sheet"] .sp-t1{display:none}
.sp-box{height:clamp(250px,calc(100dvh - 478px),460px);border-radius:18px}.sp-tools{grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}.sp-tool{height:46px}.sp-tool.sp-mir{margin-left:0}
.sp-sws{grid-template-columns:repeat(10,minmax(0,1fr));gap:5px}.sp-sw{height:31px}.sp-sw.sm{height:26px}.sp-now{gap:7px}.sp-size,.sp-cur{width:34px;height:34px}
.sp-files{justify-content:stretch;position:static}.sp-fb{flex:1;justify-content:center;padding:0 6px;font-size:12.5px}.sp-bar{justify-self:stretch}.sp-save{width:100%;justify-content:center}.sp-over{inset:46px 0 0 0;border-radius:18px;padding:12px}.sp-bases{grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.sp-card{flex-direction:column;align-items:stretch;gap:12px;padding:14px}.sp-slots{justify-content:space-between}.sp-slot{flex:1;width:auto}}
.sp[data-nogl] .sp-boxes{grid-template-columns:minmax(0,1fr)}.sp[data-nogl] .sp-box[data-box="runner"]{display:none}.sp[data-nogl] .sp-segs{flex-wrap:wrap}
.sp-nogl{flex:1 1 100%;margin:0;font:500 12.5px/1.3 var(--text);color:var(--muted)}.sp-count{margin:6px 0 0!important}.sp-count b{display:inline!important;font:700 14px/1 var(--text)!important;color:var(--navy)}
.sp-card .os-count{display:inline-block;min-width:20px;margin-left:4px;padding:1px 6px;border-radius:10px;background:#ffcf4a;color:#1b2a4a;font-size:12px;text-align:center}
.os-tabs{margin:0 0 14px}.os-tabs .qtabs{display:inline-flex;gap:4px;padding:3px;border-radius:999px;background:rgba(40,90,170,.08)}
.os-tabs button{height:28px;padding:0 14px;border-radius:999px;font:600 12px/1 var(--text);color:var(--muted,#5b6b86)}.os-tabs button.on{background:#fff;color:var(--navy,#12305c);box-shadow:0 4px 10px -6px rgba(20,70,160,.5)}
.os-row{display:flex;gap:16px;align-items:flex-start;margin-bottom:10px;padding:14px}.os-row b,.os-barred b{font:inherit;font-weight:700;margin:0;display:inline}.os-row b.os-name{display:block;font-size:17px}
.os-body{min-width:0;display:grid;gap:8px;flex:1}.os-why{margin:0;font-size:13px;opacity:.75;overflow-wrap:anywhere}.os-acts{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.os-thumb{width:176px;height:176px;border-radius:12px;flex:none;object-fit:cover;image-rendering:pixelated;background:rgba(40,90,170,.08)}.os-gone{display:grid;place-items:center;font-size:12px;opacity:.6;text-align:center}
.os-meta{margin:0;font-size:13px;opacity:.8}.os-reason{flex:1 1 180px;min-width:0;height:34px;padding:0 10px;border-radius:10px;border:1px solid rgba(40,90,170,.25);background:rgba(255,255,255,.8);font:inherit;font-size:13px}.os-barred{margin-bottom:6px}
@media(max-width:700px){.os-row{flex-direction:column;align-items:stretch}.os-thumb{width:100%;height:auto;aspect-ratio:1}}`;
css.textContent += "\n#sp-local-toggle,#sp-menu-toggle{position:fixed;z-index:99999;width:52px;height:52px;border:0;border-radius:50%;display:grid;place-items:center;background:#12305c;color:#fff;font:800 19px/1 system-ui;box-shadow:0 8px 24px rgba(0,0,0,.28);touch-action:none;user-select:none}\n#sp-local-toggle{right:18px;bottom:22px}#sp-menu-toggle{right:18px;bottom:84px;background:#fff;color:#12305c;font-size:24px}\n#sp-local-toggle.on{background:#16834b;box-shadow:0 0 0 4px rgba(22,131,75,.2),0 8px 24px rgba(0,0,0,.28)}\n#sp-local-toast{position:fixed;z-index:100000;right:16px;top:18px;max-width:calc(100vw - 32px);padding:12px 18px;border-radius:14px;background:#12305c;color:#fff;font:700 14px/1.35 system-ui;box-shadow:0 10px 30px rgba(0,0,0,.25);opacity:0;transform:translateX(120%);pointer-events:none}\n#sp-local-toast.show{animation:spToastIn .28s ease-out forwards}#sp-local-toast.out{animation:spToastOut .35s ease-in forwards}\n@keyframes spToastIn{to{opacity:1;transform:translateX(0)}}@keyframes spToastOut{to{opacity:0;transform:translateX(-120%)}}\n.sp-website{font-size:10px!important;padding:0 9px!important;white-space:nowrap;text-decoration:none!important}\n@media(max-width:600px){#sp-local-toggle{right:12px;bottom:18px}#sp-menu-toggle{right:12px;bottom:78px}.sp-website{font-size:9px!important}}\n";
document.head.appendChild(css);
