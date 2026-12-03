// Фигурки героев, NPC и врагов D&D: 14 рас, 14 комплектов одежды и оружия, риг двуногого, анимации.
// Выгружено из D&D-стола (dnd/figures.js) скриптом dnd/tools/export-library.mjs — правки вносить в игре и выгружать заново.
// Лицензия библиотеки: CC BY-NC 4.0.
(function (root) {
  'use strict';
  const P3D = root.P3D, THREE = root.THREE;
  // случайность — генератор студии (Park–Miller), а не свой
  const rngOf = s => P3D.random((s % 2147483646) + 1);
  // материал-слот студии: 'dnd_figure.<часть>'
  const mat = (slot, color, tex, extra = {}) => P3D.material('dnd_figure.' + String(slot).replace(/^fig\./, '').replace(/[^a-z0-9]+/gi, '_').toLowerCase(), color, { emissive: extra.emissive, side: extra.side === THREE.DoubleSide ? 'double' : undefined });
  function box(w, h, d, uvm = 1) {
    const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / uvm, uv.getY(i) * dims[f][1] / uvm); }
    return g;
  }
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3(1, 1, 1);
  function place(geo, x, y, z, rx = 0, ry = 0, rz = 0) { tmpQ.setFromEuler(tmpE.set(rx, ry, rz)); tmpM.compose(new THREE.Vector3(x, y, z), tmpQ, tmpS); return geo.applyMatrix4(tmpM); }
  function merge(geos) {
    const list = geos.map(g => (g.index ? g.toNonIndexed() : g));
    let n = 0; for (const g of list) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
    for (const g of list) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.computeBoundingSphere(); return out;
  }
  
  
  // Процедурные фигурки героев, NPC и врагов: тело на шарнирах, приметы расы, одежда и оружие по классу, анимации.
  // Размеры в метрах, ноги стоят на y=0, лицом к +z. Внутри каждого шарнира детали слиты в один меш на материал.
  
  
  // ---------- расы: рост (5e, средний), голова, плечи, толщина конечностей, доля ног ----------
  const RACE = {
    human:          { H: 1.75, head: 0.112, sh: 0.2,  hip: 0.1,  limb: 1,    leg: 0.47, skin: [0xe2b896, 0xc8966f, 0x8e5d3d, 0xf0cdb0, 0x6b4128] },
    hill_dwarf:     { H: 1.3,  head: 0.12,  sh: 0.24, hip: 0.13, limb: 1.4,  leg: 0.38, skin: [0xd9a07a, 0xc78a64, 0xa86d4c], nose: 'big', beard: 'long' },
    mountain_dwarf: { H: 1.36, head: 0.12,  sh: 0.25, hip: 0.13, limb: 1.45, leg: 0.38, skin: [0xdfb08c, 0xc39070, 0x9c6a4c], nose: 'big', beard: 'long' },
    high_elf:       { H: 1.78, head: 0.104, sh: 0.18, hip: 0.09, limb: 0.82, leg: 0.5,  skin: [0xf2dcc8, 0xe8c9ae, 0xd9b494], ears: 'elf', chin: 0.8 },
    wood_elf:       { H: 1.74, head: 0.104, sh: 0.18, hip: 0.09, limb: 0.84, leg: 0.5,  skin: [0xc99a72, 0xa87650, 0xdcb48c], ears: 'elf', chin: 0.8 },
    half_elf:       { H: 1.72, head: 0.108, sh: 0.19, hip: 0.095, limb: 0.92, leg: 0.48, skin: [0xe6c0a0, 0xc8986f, 0x9a6a48], ears: 'half' },
    lightfoot:      { H: 0.95, head: 0.1,   sh: 0.13, hip: 0.08, limb: 0.75, leg: 0.4,  skin: [0xe9c3a1, 0xd2a07a, 0xa8754e], barefoot: true, curly: true },
    stout:          { H: 0.98, head: 0.102, sh: 0.15, hip: 0.09, limb: 0.85, leg: 0.39, skin: [0xe6bc98, 0xcc9a72, 0x9e6e4a], barefoot: true, curly: true },
    forest_gnome:   { H: 1.0,  head: 0.118, sh: 0.13, hip: 0.08, limb: 0.72, leg: 0.39, skin: [0xe8c2a0, 0xc9a07c, 0xb08460], nose: 'gnome', ears: 'gnome' },
    rock_gnome:     { H: 1.0,  head: 0.118, sh: 0.13, hip: 0.08, limb: 0.74, leg: 0.39, skin: [0xdcb898, 0xc49a78, 0xa47e5e], nose: 'gnome', ears: 'gnome' },
    dragonborn:     { H: 1.95, head: 0.12,  sh: 0.26, hip: 0.12, limb: 1.3,  leg: 0.46, skin: [0x9a2a1e, 0x2c5a9a, 0x3a7a3c, 0xa8702c, 0xc8a238, 0xd0d4d8, 0x3a3440], dragon: true },
    half_orc:       { H: 1.85, head: 0.118, sh: 0.25, hip: 0.12, limb: 1.25, leg: 0.47, skin: [0x8a9a72, 0x7a8a66, 0x9aa080, 0x6e7c5e], tusks: 0.6, ears: 'orc', brow: true },
    orc:            { H: 1.9,  head: 0.122, sh: 0.27, hip: 0.13, limb: 1.4,  leg: 0.46, skin: [0x6f8a58, 0x5e7a4c, 0x7c8a5e, 0x8a8e6a], tusks: 1, ears: 'orc', brow: true },
    tiefling:       { H: 1.75, head: 0.11,  sh: 0.2,  hip: 0.1,  limb: 0.98, leg: 0.48, skin: [0xb4443a, 0x9a3550, 0x7a3a6a, 0xc8604a, 0xa04a4a], horns: true, tail: true, ears: 'elf', eyesGlow: 0xffc24a },
  };
  const HAIR = { 'чёрные': 0x1d1a17, 'черные': 0x1d1a17, 'русые': 0x8a6a45, 'рыжие': 0xa2491e, 'седые': 0xc9c5bd, 'каштановые': 0x5a3620, 'светлые': 0xd9bf7a, 'белые': 0xe8e4dc, 'нет': -1, 'лысый': -1 };
  
  // ---------- одежда и оружие по классу ----------
  const KIT = {
    barbarian: { top: 'bare', fur: 0x6b5236, pants: 0x4a3a2a, belt: 0x3a2618, main: 'greataxe' },
    bard:      { top: 0x8a2a4a, trim: 0xd8b04a, pants: 0x3a2c48, main: 'rapier', back: 'lute', cap: 0x5a1e34 },
    cleric:    { top: 0xc8c0a8, tabard: 0x8a2a2a, robe: 0xb8ae94, main: 'mace', shield: true },
    druid:     { top: 0x4a6a38, robe: 0x56703c, cloak: 0x3c4e2a, main: 'staff', staffTop: 'leaf' },
    fighter:   { top: 'mail', plate: 0x8a8e94, pants: 0x3a3430, main: 'sword', shield: true },
    monk:      { top: 0xc87a2a, wrap: 0xd8a24a, pants: 0xb86a24, main: 'quarterstaff', barefoot: true },
    paladin:   { top: 'plate', plate: 0xb8bcc2, tabard: 0xe8dcb8, pants: 0x4a4038, main: 'sword', shield: true },
    ranger:    { top: 0x4e5a34, cloak: 0x34442a, hood: true, pants: 0x3e3426, main: 'bow', back: 'quiver' },
    rogue:     { top: 0x2c2a2e, cloak: 0x1e1c22, hood: true, pants: 0x262428, main: 'dagger', off: 'dagger' },
    sorcerer:  { top: 0x3a2a5a, robe: 0x40306a, trim: 0xc8a44a, main: 'orb' },
    warlock:   { top: 0x2a1a2a, robe: 0x301c34, cloak: 0x1a1018, trim: 0x8a3a8a, main: 'dagger', off: 'orb' },
    wizard:    { top: 0x2a3a6a, robe: 0x2e4072, trim: 0xc8a44a, main: 'staff', staffTop: 'crystal', hat: 0x24325c },
    commoner:  { top: 0x8a7458, pants: 0x4e4234, main: null },
    bandit:    { top: 0x5a4632, cloak: 0x3a2c22, scarf: 0x8a2a22, pants: 0x3a3028, main: 'scimitar' },
  };
  const FIG_CLASSES = Object.keys(KIT);
  
  // ---------- геометрия ----------
  // протянутые сечения: кольца суперэллипса вдоль оси y (rx, rz, сдвиг вперёд)
  function loft(rings, seg = 14, n = 2.4) {
    const pos = [], idx = [];
    for (const [y, rx, rz, oz = 0] of rings) for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const se = v => Math.sign(v) * Math.pow(Math.abs(v), 2 / n);
      pos.push(se(s) * rx, y, se(c) * rz + oz);
    }
    for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < seg; i++) {
      const a = r * (seg + 1) + i, b = a + seg + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    // крышки
    const cap = (r, flip) => { const c0 = pos.length / 3; const [y, , , oz = 0] = rings[r]; pos.push(0, y, oz); for (let i = 0; i < seg; i++) { const a = r * (seg + 1) + i; flip ? idx.push(c0, a + 1, a) : idx.push(c0, a, a + 1); } };
    cap(0, true); cap(rings.length - 1, false);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  // конусная трубка по кривой: рога, хвост, лук
  function taper(points, r0, r1, seg = 7, steps = 14) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    const fr = curve.computeFrenetFrames(steps, false), pos = [], idx = [];
    for (let k = 0; k <= steps; k++) {
      const p = curve.getPointAt(k / steps), r = r0 + (r1 - r0) * (k / steps), N = fr.normals[k], B = fr.binormals[k];
      for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; pos.push(p.x + r * (Math.cos(a) * N.x + Math.sin(a) * B.x), p.y + r * (Math.cos(a) * N.y + Math.sin(a) * B.y), p.z + r * (Math.cos(a) * N.z + Math.sin(a) * B.z)); }
    }
    for (let k = 0; k < steps; k++) for (let i = 0; i < seg; i++) { const a = k * (seg + 1) + i, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)); return g.applyMatrix4(m); };
  const sph = (r, ws = 12, hs = 9) => new THREE.SphereGeometry(r, ws, hs);
  const cyl = (r0, r1, h, s = 10) => new THREE.CylinderGeometry(r0, r1, h, s);
  const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const fm = (slot, color, extra) => mat('fig.' + slot, color, null, extra);
  
  // детали шарнира: {mat: [geo...]} → по мешу на материал
  function bake(joint, parts, shadow = true) {
    for (const [, list] of parts) {
      const m = list.m, geos = list.g; if (!geos.length) continue;
      const mesh = new THREE.Mesh(merge(geos), m); mesh.castShadow = shadow; mesh.receiveShadow = true; joint.add(mesh);
    }
  }
  const kit = () => { const P = new Map(); P.put = (m, g) => { if (!P.has(m.uuid)) P.set(m.uuid, { m, g: [] }); P.get(m.uuid).g.push(g); }; return P; };
  function J(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
  
  function seedOf(s) { let h = 2166136261; for (const ch of String(s || 'x')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; }
  
  // ---------- сборка фигуры ----------
  // look: { race, sex, cls, hair, seed, outfit, build }
  function buildFigure(look = {}) {
    const race = RACE[look.race] ? look.race : 'human', R = RACE[race], K = KIT[look.cls] || KIT.commoner;
    const rnd = rngOf(seedOf(look.seed) || 7), F = look.sex === 'F';
    const H = R.H * (F ? 0.95 : 1) * (0.97 + rnd() * 0.06), s = H / 1.75, L = R.limb * (F ? 0.88 : 1) * (look.build === 'plump' ? 1.2 : 1);
    const skinC = R.skin[Math.floor(rnd() * R.skin.length)], hairC = HAIR[String(look.hair || '').toLowerCase()] ?? [0x1d1a17, 0x5a3620, 0x8a6a45, 0xa2491e, 0xd9bf7a][Math.floor(rnd() * 5)];
    const skin = fm(`${race}.skin`, skinC), hair = hairC >= 0 ? fm('hair', hairC) : null;
    const dark = fm('eye', 0x16110e), white = fm('eye.white', 0xeee6da);
    const eye = R.eyesGlow || R.dragon ? fm('eye.glow', R.eyesGlow || 0xf0c040, { emissive: R.eyesGlow || 0xc89020, emissiveIntensity: 0.9 }) : dark;
    const C = (k, def) => (K[k] == null || typeof K[k] === 'string' ? def : K[k]);
    const topC = K.top === 'bare' ? null : C('top', 0x6a5a48);
    const top = K.top === 'bare' ? skin : K.top === 'mail' || K.top === 'plate' ? fm('armor.' + K.top, K.plate) : fm('cloth.top', topC);
    const pantsM = fm('cloth.pants', K.pants || (K.robe ?? 0x3a3028)), boot = fm('leather.boot', 0x3a2618), belt = fm('leather.belt', K.belt || 0x4a2e1a), metal = fm('metal', 0xa8acb2), gold = fm('metal.gold', 0xc8a040), wood = fm('wood.haft', 0x6a4426);
    const bare = R.barefoot || K.barefoot;
  
    const legL = H * R.leg, torsoH = H * 0.3, headR = R.head * 1.12 * (F ? 0.96 : 1);
    const shW = R.sh * s * (F ? 0.86 : 1) * (look.build === 'plump' ? 1.1 : 1), hipW = R.hip * s * (F ? 1.12 : 1) * (look.build === 'plump' ? 1.35 : 1);
    const armR = 0.04 * L * Math.max(0.7, s), legR = 0.06 * L * Math.max(0.7, s);
    const ua = H * 0.175, fa = H * 0.15, th = legL * 0.52, sh = legL * 0.44;
  
    const root = new THREE.Group(); const fig = { root, H, race, cls: look.cls, j: {}, hands: {} };
    const hips = J(root, 0, legL, 0); fig.j.hips = hips; fig.hipY = legL;
    // ---- таз и туловище
    const pk = kit();
    pk.put(pantsM, loft([[-0.06 * s, hipW * 1.25, hipW * 0.9], [0.05 * s, hipW * 1.45, hipW], [0.1 * s, hipW * 1.3, hipW * 0.85]]));
    pk.put(belt, at(cyl(hipW * 1.48, hipW * 1.5, 0.05 * s, 16), 0, 0.075 * s, 0, 0, 0, 0, 1, 1, 0.72));
    pk.put(gold, at(bx(0.06 * s, 0.045 * s, 0.02), 0, 0.075 * s, hipW * 1.08));
    bake(hips, pk);
    const spine = J(hips, 0, 0.08 * s, 0); fig.j.spine = spine;
    const tk = kit(), chestW = shW * (F ? 0.9 : 1), dep = 0.62;
    const plump = look.build === 'plump' ? 1.25 : 1;
    tk.put(top, loft([[0, hipW * 1.35, hipW * 0.95], [torsoH * 0.32, chestW * 0.82 * plump, chestW * 0.55 * plump, 0.01 * plump], [torsoH * 0.62, chestW * 0.98, chestW * dep, F ? 0.02 : 0.01], [torsoH * 0.86, chestW * 1.02, chestW * 0.55], [torsoH, chestW * 0.6, chestW * 0.4]], 16, 2.6));
    if (F && K.top !== 'mail' && K.top !== 'plate') tk.put(top, at(sph(chestW * 0.32, 10, 8), 0, torsoH * 0.62, chestW * dep * 0.62, 0, 0, 0, 1.15, 0.85, 0.8));
    if (K.top === 'bare') { tk.put(fm('fur', K.fur), at(sph(shW * 0.8, 12, 8), 0, torsoH * 0.95, -0.01, 0, 0, 0, 1.45, 0.45, 0.95)); tk.put(belt, at(taper([[-shW, torsoH * 0.95, shW * 0.4], [0, torsoH * 0.5, shW * 0.62], [shW * 0.9, torsoH * 0.1, shW * 0.5]], 0.025 * s, 0.025 * s), 0, 0, 0)); }
    if (K.tabard) tk.put(fm('cloth.tabard', K.tabard), at(bx(chestW * 0.9, torsoH * 1.15, 0.015), 0, torsoH * 0.38, chestW * dep + 0.012));
    if (K.top === 'plate' || K.top === 'mail') for (const x of [-1, 1]) tk.put(top, at(sph(shW * 0.42, 10, 7, 0), x * shW * 0.95, torsoH * 0.93, 0, 0, 0, 0, 1.1, 0.75, 1.1));
    if (K.trim) tk.put(fm('cloth.trim', K.trim), at(bx(0.035 * s, torsoH * 0.9, 0.01), 0, torsoH * 0.5, chestW * dep + 0.006));
    if (K.scarf) tk.put(fm('cloth.scarf', K.scarf), at(cyl(chestW * 0.5, chestW * 0.62, 0.07 * s, 12), 0, torsoH * 0.97, 0));
    if (K.wrap) tk.put(fm('cloth.wrap', K.wrap), at(cyl(hipW * 1.42, hipW * 1.46, 0.08 * s, 14), 0, 0.02 * s, 0, 0, 0, 0, 1, 1, 0.75));
    if (look.outfit === 'apron') tk.put(fm('cloth.apron', 0xd8ccb0), at(bx(chestW * 1.2, torsoH * 1.2, 0.012), 0, torsoH * 0.25, chestW * dep * plump + 0.02));
    // плащ: полукольцо от плеч до колен
    if (K.cloak) { const cl = new THREE.LatheGeometry([0, 0.25, 0.55, 0.85, 1].map(k => new THREE.Vector2(shW * (0.95 + k * 0.55), torsoH - k * (torsoH + legL * 0.55))), 10, Math.PI * 0.55, Math.PI * 0.9); tk.put(fm('cloth.cloak', K.cloak, { side: THREE.DoubleSide }), at(cl, 0, 0, -0.02)); }
    // на спине: лютня, колчан, лук
    if (K.back === 'lute') { tk.put(wood, at(sph(0.13 * s, 12, 8), 0.04, torsoH * 0.35, -chestW * 0.7, 0.2, 0, 0.5, 1, 1.25, 0.45)); tk.put(wood, at(bx(0.04 * s, 0.38 * s, 0.025), -0.07 * s, torsoH * 0.78, -chestW * 0.72, 0.2, 0, 0.5)); }
    if (K.back === 'quiver') { tk.put(belt, at(cyl(0.05 * s, 0.045 * s, 0.42 * s, 8), 0.08 * s, torsoH * 0.62, -chestW * 0.68, 0.25, 0, -0.35)); for (let k = 0; k < 4; k++) tk.put(fm('feather', 0xe0d8c8), at(bx(0.012, 0.08 * s, 0.03), 0.12 * s + k * 0.012, torsoH * 0.98 + k * 0.01, -chestW * 0.62 - k * 0.01, 0.25, 0, -0.35)); }
    bake(spine, tk);
    // ---- голова
    const neck = J(spine, 0, torsoH, 0.005); fig.j.neck = neck;
    const nk = kit(); nk.put(skin, at(cyl(headR * 0.42 * (R.dragon ? 1.4 : 1), headR * 0.5 * (R.dragon ? 1.4 : 1), 0.08 * s, 10), 0, 0.03 * s, 0)); bake(neck, nk);
    const head = J(neck, 0, 0.06 * s + headR * 0.95, 0.01); fig.j.head = head;
    const hk = kit(), r = headR;
    if (R.dragon) {
      hk.put(skin, at(sph(r * 0.95, 14, 10), 0, 0, -0.01, 0, 0, 0, 1, 1.02, 1.08));
      hk.put(skin, loft([[0, r * 0.66, r * 0.6], [r * 0.7, r * 0.52, r * 0.44], [r * 1.5, r * 0.36, r * 0.28], [r * 1.62, r * 0.2, r * 0.18]], 12, 2.2).rotateX(Math.PI / 2).translate(0, -r * 0.22, r * 0.1));
      for (const x of [-1, 1]) hk.put(dark, at(sph(r * 0.06, 6, 5), x * r * 0.14, -r * 0.05, r * 1.68));
      hk.put(skin, at(bx(r * 0.62, r * 0.18, r * 1.35), 0, -r * 0.55, r * 0.75)); // нижняя челюсть
      for (const x of [-1, 1]) {
        hk.put(fm('horn.bone', 0xd8ccb0), taper([[x * r * 0.45, r * 0.55, -r * 0.2], [x * r * 0.6, r * 0.75, -r * 0.8], [x * r * 0.62, r * 0.7, -r * 1.35]], r * 0.16, r * 0.02));
        hk.put(eye, at(sph(r * 0.11, 8, 6), x * r * 0.42, r * 0.22, r * 0.68));
        for (let k = 0; k < 3; k++) hk.put(skin, at(new THREE.ConeGeometry(r * 0.07, r * 0.3, 5), x * r * 0.15, r * 0.82 - k * r * 0.25, -r * 0.55 - k * r * 0.22, -0.9));
      }
    } else {
      hk.put(skin, at(sph(r, 16, 12), 0, 0, 0, 0, 0, 0, 0.92, 1.08, 1));
      hk.put(skin, at(sph(r * 0.72, 12, 9), 0, -r * 0.42, r * 0.22, 0, 0, 0, 0.95 * (R.chin || 1), 0.75, 0.9)); // челюсть и скулы
      // глаза: белок и зрачок, надбровье
      for (const x of [-1, 1]) {
        hk.put(white, at(sph(r * 0.15, 8, 6), x * r * 0.36, r * 0.08, r * 0.8, 0, 0, 0, 1, 0.75, 0.6));
        hk.put(eye, at(sph(r * 0.085, 8, 6), x * r * 0.36, r * 0.08, r * 0.88));
        hk.put(R.brow ? skin : (hair || skin), at(bx(r * 0.36, r * (R.brow ? 0.12 : 0.06), r * 0.12), x * r * 0.36, r * 0.27, r * 0.84, 0.2, 0, -x * 0.12));
      }
      // нос
      const nose = R.nose === 'gnome' ? at(sph(r * 0.22, 10, 8), 0, -r * 0.08, r * 1.0) : R.nose === 'big' ? at(sph(r * 0.17, 10, 8), 0, -r * 0.1, r * 0.98, 0, 0, 0, 1, 1.1, 1) : at(new THREE.ConeGeometry(r * 0.11, r * 0.32, 6), 0, -r * 0.04, r * 0.98, 1.25);
      hk.put(skin, nose);
      hk.put(fm('lip', 0x8a4a3e), at(bx(r * 0.36, r * 0.05, r * 0.05), 0, -r * 0.42, r * 0.84));
      // уши
      for (const x of [-1, 1]) {
        if (R.ears === 'elf') hk.put(skin, at(new THREE.ConeGeometry(r * 0.13, r * 0.75, 5), x * r * 0.98, r * 0.18, -r * 0.08, -0.5, 0, -x * 1.05));
        else if (R.ears === 'gnome' || R.ears === 'orc' || R.ears === 'half') hk.put(skin, at(new THREE.ConeGeometry(r * 0.13, r * (R.ears === 'half' ? 0.4 : 0.5), 5), x * r * 0.95, r * 0.1, -r * 0.05, -0.35, 0, -x * 1.2));
        else hk.put(skin, at(sph(r * 0.16, 8, 6), x * r * 0.93, r * 0.02, 0, 0, 0, 0, 0.45, 1, 0.8));
        if (R.tusks) hk.put(fm('tusk', 0xece2c8), at(new THREE.ConeGeometry(r * 0.06 * R.tusks, r * 0.3 * R.tusks, 5), x * r * 0.24, -r * 0.4, r * 0.82, 0.1));
      }
      // рога тифлинга: толстые, загнутые назад и вниз, как у барана
      if (R.horns) for (const x of [-1, 1]) hk.put(fm('horn', 0x5a2a28), taper([[x * r * 0.35, r * 0.72, r * 0.42], [x * r * 0.6, r * 1.45, r * 0.05], [x * r * 1.0, r * 1.35, -r * 0.85], [x * r * 1.22, r * 0.55, -r * 0.75], [x * r * 1.2, r * 0.25, -r * 0.05]], r * 0.27, r * 0.04, 8, 20));
      // волосы, борода
      const bald = !hair || (look.build === 'stooped' && !F) || K.top === 'bare' && rnd() > 0.7;
      if (!bald && !K.hood) {
        hk.put(hair, at(new THREE.SphereGeometry(r * 1.07, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.43), 0, r * 0.02, -r * 0.04, -0.55));
        if (F || R.curly || rnd() > 0.65) hk.put(hair, at(sph(r * 0.95, 12, 9), 0, -r * (F ? 0.5 : 0.2), -r * 0.58, 0, 0, 0, 1.0, F ? 1.4 : 0.9, 0.6));
        if (R.curly) for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; hk.put(hair, at(sph(r * 0.24, 7, 5), Math.sin(a) * r * 0.85, r * 0.45 + Math.cos(a * 2) * r * 0.1, Math.cos(a) * r * 0.75 - r * 0.15)); }
      } else if (look.build === 'stooped') hk.put(hair, at(new THREE.TorusGeometry(r * 0.8, r * 0.14, 6, 14, Math.PI * 1.2), 0, r * 0.05, -r * 0.1, Math.PI / 2 + 0.2, 0, -Math.PI * 0.1));
      const beard = !F && (R.beard || (!R.tusks && rnd() > 0.72 && look.race !== 'high_elf' && look.race !== 'wood_elf'));
      if (beard && hair) {
        hk.put(hair, at(sph(r * 0.62, 12, 9), 0, -r * 0.62, r * 0.42, 0, 0, 0, 1.05, R.beard ? 1.25 : 0.7, 0.8));
        if (R.beard === 'long') { hk.put(hair, at(new THREE.ConeGeometry(r * 0.42, r * 1.3, 9), 0, -r * 1.3, r * 0.52, Math.PI + 0.2)); hk.put(gold, at(cyl(r * 0.1, r * 0.1, r * 0.1, 8), 0, -r * 1.6, r * 0.62, 0.2)); }
      }
      if (K.hood) hk.put(fm('cloth.cloak', K.cloak, { side: THREE.DoubleSide }), at(new THREE.SphereGeometry(r * 1.2, 14, 10, Math.PI * 0.875, Math.PI * 1.25, 0, Math.PI * 0.7), 0, r * 0.05, -r * 0.1, -0.15));
      if (K.hat) { const hm = fm('cloth.hat', K.hat); hk.put(hm, at(cyl(r * 1.55, r * 1.55, r * 0.06, 18), 0, r * 0.62, -r * 0.05, -0.12)); hk.put(hm, at(taper([[0, r * 0.62, -r * 0.05], [0, r * 1.3, -r * 0.15], [0, r * 1.85, -r * 0.55]], r * 0.75, r * 0.04, 10, 10), 0, 0, 0)); }
      if (K.cap) { hk.put(fm('cloth.cap', K.cap), at(sph(r * 1.05, 12, 8), 0, r * 0.45, -r * 0.05, -0.25, 0, 0, 1, 0.45, 1.05)); hk.put(fm('feather', 0xe8d8b0), at(bx(r * 0.08, r * 0.9, r * 0.04), r * 0.6, r * 0.85, -r * 0.3, -0.6, 0, -0.5)); }
    }
    bake(head, hk);
    // ---- руки
    for (const side of [1, -1]) { // +x — левая, -x — правая
      const shJ = J(spine, side * shW * 1.02, torsoH * 0.9, 0); const ak = kit();
      const sleeve = K.top === 'bare' ? skin : top;
      ak.put(sleeve, at(sph(armR * 1.35, 10, 8), 0, 0, 0));
      ak.put(sleeve, at(cyl(armR * 1.15, armR, ua, 10), 0, -ua / 2, 0));
      bake(shJ, ak);
      const elJ = J(shJ, 0, -ua, 0); const ek = kit();
      const robeArm = K.robe ? fm('cloth.robe', K.robe) : null;
      ek.put(K.top === 'bare' ? skin : (robeArm || top), at(cyl(armR, armR * 0.82, fa, 10), 0, -fa / 2, 0));
      if (K.top === 'plate' || K.top === 'mail') ek.put(metal, at(cyl(armR * 1.1, armR * 0.95, fa * 0.6, 10), 0, -fa * 0.6, 0));
      if (K.top === 'bare' || K.wrap) ek.put(fm('leather.wrap', K.wrap || 0x6a4a2a), at(cyl(armR * 0.95, armR * 0.9, fa * 0.35, 8), 0, -fa * 0.75, 0));
      ek.put(skin, at(sph(armR * 0.95, 8, 6), 0, 0, 0));
      bake(elJ, ek);
      const hand = J(elJ, 0, -fa, 0); const hdk = kit();
      hdk.put(skin, at(bx(armR * 1.6, armR * 2.2, armR * 1.1), 0, -armR * 1.0, armR * 0.1));
      hdk.put(skin, at(bx(armR * 0.5, armR * 1.1, armR * 0.5), -side * armR * 0.9, -armR * 0.7, armR * 0.4, 0.4));
      bake(hand, hdk, false);
      fig.j[side > 0 ? 'shL' : 'shR'] = shJ; fig.j[side > 0 ? 'elL' : 'elR'] = elJ; fig.hands[side > 0 ? 'L' : 'R'] = hand;
    }
    // ---- ноги
    for (const side of [1, -1]) {
      const thJ = J(hips, side * hipW * 0.72, 0, 0); const lk = kit();
      lk.put(pantsM, at(cyl(legR * 1.2, legR * 0.85, th, 10), 0, -th / 2, 0));
      bake(thJ, lk);
      const knJ = J(thJ, 0, -th, 0); const kk = kit();
      const bootH = bare ? 0 : sh * 0.55;
      kk.put(pantsM, at(sph(legR * 0.88, 8, 6), 0, 0, 0));
      kk.put(pantsM, at(cyl(legR * 0.85, legR * 0.65, sh - bootH, 10), 0, -(sh - bootH) / 2, 0));
      if (!bare) kk.put(boot, at(cyl(legR * 0.82, legR * 0.7, bootH, 10), 0, -sh + bootH / 2, 0));
      else kk.put(skin, at(cyl(legR * 0.6, legR * 0.55, sh * 0.3, 8), 0, -sh * 0.85, 0));
      const footL = 0.13 * s * (bare && R.barefoot ? 1.35 : 1) + 0.04;
      kk.put(bare ? skin : boot, at(bx(legR * 1.4, legR * 0.9, footL), 0, -sh - legR * 0.1, footL * 0.3));
      bake(knJ, kk);
      fig.j[side > 0 ? 'thL' : 'thR'] = thJ; fig.j[side > 0 ? 'knL' : 'knR'] = knJ;
    }
    // ---- мантия до пят: конус от пояса
    if (K.robe) { const rk = kit(); rk.put(fm('cloth.robe', K.robe), new THREE.LatheGeometry([[hipW * 1.45, 0.1 * s], [hipW * 1.75, -legL * 0.4], [hipW * 2.3, -legL * 0.95]].map(([x, y]) => new THREE.Vector2(x, y)), 16)); if (K.trim) rk.put(fm('cloth.trim', K.trim), at(new THREE.TorusGeometry(hipW * 2.3, 0.012 * s + 0.004, 5, 24), 0, -legL * 0.94, 0, Math.PI / 2)); bake(hips, rk); fig.robe = true; }
    // ---- хвост тифлинга
    if (R.tail) { const tJ = J(hips, 0, 0.0, -hipW * 0.8); const tl = kit(); tl.put(skin, taper([[0, 0, 0], [0, -0.12 * s, -0.15 * s], [0.05, -0.38 * s, -0.25 * s], [0.12, -0.6 * s, -0.12 * s], [0.18, -0.68 * s, 0.05]], 0.03 * s, 0.01 * s)); tl.put(skin, at(new THREE.ConeGeometry(0.035 * s, 0.07 * s, 4), 0.19, -0.69 * s, 0.09, 1.6, 0, 0)); bake(tJ, tl); fig.j.tail = tJ; }
    // ---- оружие и щит
    const W = weapon(K.main, s, { metal, wood, gold, belt, K }), W2 = K.off ? weapon(K.off, s, { metal, wood, gold, belt, K }) : null;
    if (W) { (K.main === 'bow' ? fig.hands.L : fig.hands.R).add(W); fig.weapon = W; }
    if (W2) fig.hands.L.add(W2);
    if (K.shield) { const sg = new THREE.Group(); const sk = kit(); sk.put(fm('wood.shield', 0x7a4a2a), at(cyl(0.27 * s, 0.27 * s, 0.035, 18), 0, 0, 0, 0, 0, Math.PI / 2)); sk.put(metal, at(new THREE.TorusGeometry(0.27 * s, 0.015, 6, 22), 0, 0, 0, 0, Math.PI / 2)); sk.put(metal, at(sph(0.06 * s, 8, 6), 0.025, 0, 0, 0, 0, 0, 0.6, 1, 1)); if (K.tabard) sk.put(fm('cloth.tabard', K.tabard), at(bx(0.01, 0.3 * s, 0.07 * s), 0.02, 0, 0)); bake(sg, sk); sg.position.set(armR * 1.5, fa * 0.5, 0); fig.j.elL.add(sg); }
    root.traverse(o => { o.userData.fig = true; });
    fig.phase = rnd() * 10; fig.seed = rnd();
    return fig;
  }
  
  function weapon(kind, s, { metal, wood, gold, belt, K }) {
    if (!kind) return null; const g = new THREE.Group(), k = kit();
    if (kind === 'sword' || kind === 'scimitar' || kind === 'rapier') {
      const len = kind === 'rapier' ? 0.85 : kind === 'scimitar' ? 0.7 : 0.78;
      if (kind === 'scimitar') k.put(metal, taper([[0, 0.12, 0], [0, 0.45, 0.03], [0, 0.7, 0.12], [0, len + 0.05, 0.25]], 0.022, 0.006, 4, 10));
      else k.put(metal, at(bx(kind === 'rapier' ? 0.014 : 0.045, len, 0.01), 0, 0.1 + len / 2, 0));
      k.put(kind === 'rapier' ? gold : metal, kind === 'rapier' ? at(sph(0.05, 8, 6, 0), 0, 0.09, 0, 0, 0, 0, 1, 0.5, 1) : at(bx(0.18, 0.025, 0.035), 0, 0.09, 0));
      k.put(belt, at(cyl(0.017, 0.017, 0.12, 6), 0, 0.02, 0)); k.put(gold, at(sph(0.025, 6, 5), 0, -0.05, 0));
    } else if (kind === 'dagger') { k.put(metal, at(new THREE.ConeGeometry(0.02, 0.26, 4), 0, 0.2, 0)); k.put(metal, at(bx(0.08, 0.018, 0.025), 0, 0.07, 0)); k.put(belt, at(cyl(0.014, 0.014, 0.09, 6), 0, 0.02, 0)); }
    else if (kind === 'greataxe') { k.put(wood, at(cyl(0.022, 0.022, 1.15, 7), 0, 0.35, 0)); const sh = new THREE.Shape(); sh.moveTo(0, -0.06); sh.quadraticCurveTo(0.2, -0.2, 0.26, -0.02); sh.quadraticCurveTo(0.28, 0.12, 0.24, 0.24); sh.quadraticCurveTo(0.16, 0.12, 0, 0.08); sh.lineTo(0, -0.06); for (const x of [1, -1]) k.put(metal, at(new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false }), 0, 0.82, -0.01, 0, x > 0 ? 0 : Math.PI, 0, 0.62, 0.62, 1)); }
    else if (kind === 'staff' || kind === 'quarterstaff') {
      k.put(wood, at(cyl(0.022, 0.026, 1.6 * Math.max(0.7, s), 7), 0, 0.45 * Math.max(0.7, s), 0));
      if (K.staffTop === 'crystal') k.put(fm('crystal', 0x7ac0ff, { emissive: 0x3a7acc, emissiveIntensity: 0.9 }), at(new THREE.OctahedronGeometry(0.06), 0, 1.3 * Math.max(0.7, s), 0, 0, 0, 0, 1, 1.6, 1));
      if (K.staffTop === 'leaf') for (let i = 0; i < 4; i++) k.put(fm('leaf', 0x5a8a3a), at(sph(0.05, 6, 4), Math.cos(i * 1.6) * 0.05, 1.26 * Math.max(0.7, s) + i * 0.02, Math.sin(i * 1.6) * 0.05, 0, 0, 0, 1, 0.4, 1.6));
    }
    else if (kind === 'mace') { k.put(wood, at(cyl(0.02, 0.02, 0.5, 7), 0, 0.15, 0)); k.put(metal, at(sph(0.07, 8, 6), 0, 0.42, 0)); for (let i = 0; i < 6; i++) k.put(metal, at(bx(0.02, 0.12, 0.06), Math.cos(i) * 0.06, 0.42, Math.sin(i) * 0.06, 0, -i, 0)); }
    else if (kind === 'orb') { k.put(fm('orb', 0xb070ff, { emissive: 0x7030c0, emissiveIntensity: 1 }), at(sph(0.06, 10, 8), 0, -0.04, 0.05)); }
    else if (kind === 'bow') { const B = 0.62 * Math.max(0.75, s); k.put(wood, taper([[0, -B, 0.02], [0, -B * 0.5, 0.14], [0, 0, 0.18], [0, B * 0.5, 0.14], [0, B, 0.02]], 0.014, 0.014, 5, 16)); k.put(fm('string', 0xe8e0d0), at(cyl(0.003, 0.003, B * 2, 3), 0, 0, 0.02)); }
    bake(g, k, true);
    // как держит: клинки вперёд-вверх, древко вертикально, лук в левой руке поперёк
    if (kind === 'staff' || kind === 'quarterstaff') g.rotation.set(0, 0, 0), g.position.set(0, -0.05, 0.03);
    else if (kind === 'bow') g.rotation.set(0, Math.PI / 2, 0), g.position.set(0, -0.06, 0.04);
    else if (kind === 'orb') g.position.set(0, -0.05, 0);
    else g.rotation.set(Math.PI / 2 - 0.35, 0, 0), g.position.set(0, -0.07, 0.03);
    return g;
  }
  
  // ---------- анимации ----------
  // st: { mode: 'idle'|'walk'|'down', act: {kind, t0, dur}, talk: until }
  const lerp = (a, b, k) => a + (b - a) * k;
  const easeOut = u => 1 - (1 - u) * (1 - u);
  function animateFigure(f, st, dt, now) {
    const j = f.j, t = now / 1000 + f.phase, k = Math.min(1, dt * 10);
    // сброс к позе
    let hipsY = f.hipY, spX = 0.02, spY = 0, spZ = 0, hdX = 0, hdY = 0, shLx = 0.05, shRx = 0.05, shLz = 0.1, shRz = -0.1, elL = -0.25, elR = -0.3, thL = 0, thR = 0, knL = 0, knR = 0, lunge = 0, rootX = 0, lieY = 0;
    if (f.weapon && !f.robe) { shRx = -0.25; elR = -0.9; }
    if (f.cls === 'ranger') { shLx = -0.15; elL = -0.5; }
    if (st.mode === 'walk') {
      f.walk = (f.walk || 0) + dt * 9.5; const p = f.walk, sn = Math.sin(p), sw = f.robe ? 0.55 : 1;
      thL = -0.6 * sn * sw; thR = 0.6 * sn * sw; knL = 0.95 * Math.max(0, -sn) * sw + 0.1; knR = 0.95 * Math.max(0, sn) * sw + 0.1;
      shLx += 0.5 * sn; shRx += -0.5 * sn * (f.weapon ? 0.4 : 1); hipsY += Math.abs(Math.cos(p)) * 0.03 * (f.H / 1.75) - 0.015; spY = 0.12 * sn; spX = 0.08;
    } else {
      // дыхание и лёгкое покачивание
      spX += Math.sin(t * 1.7) * 0.015; shLz += Math.sin(t * 1.7) * 0.02; shRz -= Math.sin(t * 1.7) * 0.02; hdY = Math.sin(t * 0.35) * 0.25; hdX = Math.sin(t * 0.5) * 0.05;
      if (f.j.tail) f.j.tail.rotation.y = Math.sin(t * 1.3) * 0.35;
    }
    if (st.talk && now < st.talk) { const q = Math.sin(t * 7); hdX += q * 0.06; shRx = lerp(shRx, -0.7, 0.8) + Math.sin(t * 3) * 0.15; elR = -1.2 + Math.sin(t * 4) * 0.2; shRz = -0.25; }
    // разовые действия: удар, выстрел, заклинание, получил удар
    const a = st.act; if (a) {
      const u = Math.min(1, (now - a.t0) / a.dur);
      if (u >= 1) st.act = null;
      else if (a.kind === 'melee') {
        if (u < 0.4) { const e = easeOut(u / 0.4); shRx = lerp(shRx, -2.7, e); elR = lerp(elR, -0.8, e); spY = 0.35 * e; spX = -0.1 * e; }
        else { const e = easeOut(Math.min(1, (u - 0.4) / 0.25)), back = Math.max(0, (u - 0.7) / 0.3); shRx = lerp(-2.7, -0.4, e) * (1 - back) + shRx * back; elR = lerp(-0.8, -0.15, e) * (1 - back) + elR * back; spY = lerp(0.35, -0.4, e) * (1 - back); spX = 0.25 * e * (1 - back); lunge = 0.18 * (f.H / 1.75) * e * (1 - back); }
      } else if (a.kind === 'ranged') {
        const e = easeOut(Math.min(1, u / 0.35)), rel = u > 0.65 ? (u - 0.65) / 0.35 : 0;
        shLx = lerp(shLx, -1.55, e * (1 - rel)); elL = lerp(elL, -0.05, e * (1 - rel)); shRx = lerp(shRx, -1.5, e * (1 - rel)); elR = lerp(elR, -2.1, e * (1 - rel)); shRz = lerp(shRz, 0.25, e * (1 - rel)); spY = -0.25 * e * (1 - rel);
      } else if (a.kind === 'spell') {
        const e = Math.sin(Math.PI * u); shLx = lerp(shLx, -1.4, e); shRx = lerp(shRx, -1.4, e); shLz = 0.35 * e; shRz = -0.35 * e; elL = elR = -0.2; spX = -0.12 * e; hdX = -0.15 * e;
      } else if (a.kind === 'hit') {
        const e = Math.sin(Math.PI * u); spX = -0.4 * e; hdX = -0.3 * e; shLz = 0.5 * e; shRz = -0.5 * e; lunge = -0.12 * e;
      } else if (a.kind === 'dodge') {
        const e = Math.sin(Math.PI * u); spZ = 0.3 * e; rootX = 0.15 * e;
      }
    }
    if (st.mode === 'down') { lieY = 0.14 * (f.H / 1.75); shLz = 1.2; shRz = -1.2; shLx = shRx = 0; elL = elR = -0.2; thL = -0.15; thR = 0.12; knL = 0.3; knR = 0.1; hdY = 0.6; }
    // применяем плавно
    const S = (o, prop, v) => { o.rotation[prop] += (v - o.rotation[prop]) * k; };
    j.hips.position.y += (hipsY - j.hips.position.y) * k;
    S(j.spine, 'x', spX); S(j.spine, 'y', spY); S(j.spine, 'z', spZ); S(j.head, 'x', hdX); S(j.head, 'y', hdY);
    S(j.shL, 'x', shLx); S(j.shR, 'x', shRx); S(j.shL, 'z', shLz); S(j.shR, 'z', shRz); S(j.elL, 'x', elL); S(j.elR, 'x', elR);
    S(j.thL, 'x', thL); S(j.thR, 'x', thR); S(j.knL, 'x', knL); S(j.knR, 'x', knR);
    const body = f.root; const lie = st.mode === 'down' ? -Math.PI / 2 : 0;
    body.rotation.x += (lie - body.rotation.x) * Math.min(1, dt * 5);
    f.inner = f.inner || 0; f.inner += (lunge - f.inner) * Math.min(1, dt * 14);
    body.position.z = f.inner; body.position.x = rootX; body.position.y = lieY * Math.min(1, -body.rotation.x / (Math.PI / 2));
  }
  const RACES_3D = Object.keys(RACE);
  
  // шарниры фигурки → имена рига двуногого студии
  const JMAP = { hips: 'hips', spine: 'spine', neck: 'neck', head: 'head', shL: 'upperArmL', elL: 'foreArmL', shR: 'upperArmR', elR: 'foreArmR', thL: 'thighL', knL: 'shinL', thR: 'thighR', knR: 'shinR', tail: 'tail' };
  P3D.defineGenerator({
    id: 'dnd.figure', version: '1.0.0', category: 'people', rig: 'biped', budget: { lod0: 6000, lod1: 3000, lod2: 1200 },
    description: 'Фигурка D&D 5e: раса (рост и приметы по книге 2014 года), пол, класс (одежда и оружие), волосы, сложение; риг двуногого и анимации',
    params: {
      race: { type: 'enum', values: RACES_3D, default: 'human' },
      sex: { type: 'enum', values: ['M', 'F'], default: 'M' },
      cls: { type: 'enum', values: FIG_CLASSES, default: 'fighter' },
      hair: { type: 'enum', values: ['', 'чёрные', 'русые', 'рыжие', 'седые', 'каштановые', 'светлые', 'белые', 'нет'], default: '' },
      build: { type: 'enum', values: ['', 'stooped', 'plump'], default: '' },
      outfit: { type: 'enum', values: ['', 'apron'], default: '' }
    },
    build(p, ctx) {
      const f = buildFigure(Object.assign({}, p, { seed: String(ctx.seed) }));
      const g = new THREE.Group(); g.add(f.root); P3D.rig(g, 'biped');
      for (const [k, j] of Object.entries(f.j)) { const n = JMAP[k] || k; j.name = n; j.userData.joint = n; g.userData.joints[n] = j; g.userData.rest[n] = [j.rotation.x, j.rotation.y, j.rotation.z]; }
      for (const [k, h] of Object.entries(f.hands)) { h.name = 'hand' + k; h.userData.socket = true; h.userData.noMerge = true; (g.userData.sockets = g.userData.sockets || {})['hand' + k] = h; }
      g.userData.category = 'people'; g.userData.figure = f; g.userData.height = f.H;
      return g;
    }
  });
  // анимации фигурки (как в игре): P3D.animateDndFigure(g, {mode:'idle'|'walk'|'down', act:{kind:'melee'|'ranged'|'spell'|'hit'|'dodge', t0, dur}, talk}, dt, now)
  P3D.animateDndFigure = (g, st, dt, now) => animateFigure(g.userData.figure, st, dt, now);
})(typeof globalThis !== 'undefined' ? globalThis : this);
