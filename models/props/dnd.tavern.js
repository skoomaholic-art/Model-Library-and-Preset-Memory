// Мебель и предметы D&D-стола: ящик, бочка, столы, стойка, телега, дверь, ящик вина, люк, фонарь.
// Выгружено из D&D-стола (dnd/models.js) скриптом dnd/tools/export-library.mjs — правки вносить в игре и выгружать заново.
// Лицензия библиотеки: CC BY-NC 4.0.
(function (root) {
  'use strict';
  const P3D = root.P3D, THREE = root.THREE;
  function rngOf(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  
  const m = (part, color, o) => P3D.material('dnd_tavern.' + part, color, o);
  const CS = 1.524, WALL_H = 1.5; // клетка 5 футов и высота цоколя — как в игре
  const mat = (slot, color) => m(String(slot).replace(/[^a-z0-9]+/gi, '_').toLowerCase(), color);
  // фактуры в игре рисуются на холсте; здесь — только цвет, картинка по слоту tex/models/<слот>.png
  const M = { wood: m('wood', 0xb8946a, { uvm: 0.6 }), woodDark: m('wood_dark', 0x7a5a3c, { uvm: 0.6 }), beam: m('beam', 0x5a3a22, { uvm: 1 }), iron: m('iron', 0x4a4c52), oil: m('oil_barrel', 0x8a2a1e),
    wax: m('seal_wax', 0xb01822), glass: m('bottle_glass', 0x2c5a30), door: m('door', 0x8a5a33, { uvm: 0.6 }), plank: m('plank', 0xb8a080), lamp: m('lamp', 0xffc070, { emissive: 0xffa040 }) };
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
  
  
  const MODELS = {
    crate(r) { // ящик 0,9 м: рама из брусьев и рейки по бокам
      const P = [], s = 0.9, t = 0.05;
      const slat = (w, h, d, x, y, z, ry = 0) => P.push({ geo: place(box(w, h, d, 0.6), x, y, z, 0, ry), mat: M.wood });
      for (const sy of [0.025, s - 0.025]) for (const [x, z, ry] of [[0, s / 2 - t / 2, 0], [0, -s / 2 + t / 2, 0], [s / 2 - t / 2, 0, Math.PI / 2], [-s / 2 + t / 2, 0, Math.PI / 2]]) slat(s, t, t * 1.4, x, sy, z, ry);
      for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) P.push({ geo: place(box(t * 1.4, s, t * 1.4, 0.6), x * (s / 2 - t), s / 2, z * (s / 2 - t)), mat: M.woodDark });
      for (let side = 0; side < 4; side++) for (let k = 0; k < 4; k++) { const y = 0.12 + k * 0.215, a = side * Math.PI / 2; slat(s - 0.1, 0.17, 0.025, Math.sin(a) * (s / 2 - 0.02), y, Math.cos(a) * (s / 2 - 0.02), a); }
      for (let k = 0; k < 5; k++) slat(s - 0.08, 0.025, 0.16, 0, s - 0.012, -0.36 + k * 0.18);
      return P;
    },
    barrel(r, oil = false) { // бочка 1 м: 14 клёпок с пузом, два обруча, крышка
      const P = [], n = 14, Hh = 1.0, R = 0.33, bulge = 0.06;
      for (let i = 0; i < n; i++) {
        const g = box(2 * Math.PI * R / n * 1.02, Hh, 0.03, 0.5); const p = g.attributes.position;
        const g2 = new THREE.BoxGeometry(2 * Math.PI * R / n * 1.02, Hh, 0.03, 1, 6, 1); // с сегментами по высоте, чтобы согнуть
        g2.setAttribute('uv', g2.attributes.uv); const p2 = g2.attributes.position;
        for (let v = 0; v < p2.count; v++) { const y = p2.getY(v) / (Hh / 2); p2.setZ(v, p2.getZ(v) + bulge * (1 - y * y)); }
        g2.computeVertexNormals(); g.dispose();
        const a = i / n * Math.PI * 2;
        P.push({ geo: place(g2, Math.sin(a) * R, Hh / 2, Math.cos(a) * R, 0, a), mat: oil ? M.oil : M.woodDark });
      }
      for (const y of [0.18, 0.82]) { const tg = new THREE.TorusGeometry(R + bulge * (1 - ((y - 0.5) / 0.5) ** 2) + 0.02, 0.018, 6, 28); P.push({ geo: place(tg, 0, y, 0, Math.PI / 2), mat: M.iron }); }
      P.push({ geo: place(new THREE.CylinderGeometry(R - 0.01, R - 0.01, 0.03, 20), 0, Hh - 0.03, 0), mat: oil ? M.oil : M.wood });
      if (oil) P.push({ geo: place(box(0.22, 0.16, 0.01), 0, 0.5, R + bulge + 0.02), mat: mat('barrel.label', 0xe8d9a0) });
      return P;
    },
    table(r, small) { // стол: столешница из досок, ножки, царги
      const P = [], w = small ? 0.9 : 1.2, d = 0.8, h = 0.76;
      for (let k = 0; k < 4; k++) P.push({ geo: place(box(w, 0.04, d / 4 - 0.01, 0.7), 0, h, -d / 2 + d / 8 + k * d / 4, 0, (r() - 0.5) * 0.02), mat: M.woodDark });
      for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) P.push({ geo: place(box(0.06, h, 0.06), x * (w / 2 - 0.08), h / 2, z * (d / 2 - 0.08)), mat: M.beam });
      for (const z of [-1, 1]) P.push({ geo: place(box(w - 0.2, 0.08, 0.03), 0, h - 0.08, z * (d / 2 - 0.08)), mat: M.beam });
      if (r() > 0.4) { const mug = new THREE.CylinderGeometry(0.045, 0.04, 0.12, 10); P.push({ geo: place(mug, (r() - 0.5) * w * 0.6, h + 0.08, (r() - 0.5) * 0.3), mat: mat('mug.tin', 0x9a9a8c) }); }
      // табуреты вокруг: круглое сиденье на трёх ножках
      const nS = small ? 2 : 3 + (r() > 0.5 ? 1 : 0), spots = [[0, d / 2 + 0.28], [0, -d / 2 - 0.28], [w / 2 + 0.26, 0], [-w / 2 - 0.26, 0]];
      for (let i = 0; i < nS; i++) { const [sx, sz] = spots[i], ox = sx + (r() - 0.5) * 0.12, oz = sz + (r() - 0.5) * 0.12;
        P.push({ geo: place(new THREE.CylinderGeometry(0.17, 0.16, 0.05, 12), ox, 0.46, oz), mat: M.woodDark });
        for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + r(); P.push({ geo: place(box(0.04, 0.45, 0.04), ox + Math.cos(a) * 0.1, 0.22, oz + Math.sin(a) * 0.1, Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12), mat: M.beam }); } }
      return P;
    },
    bar(r) { // стойка трактира: передние доски и столешница
      const P = [], w = CS, h = 1.05;
      for (let k = 0; k < 5; k++) P.push({ geo: place(box(0.3, h - 0.06, 0.04, 0.7), -w / 2 + 0.15 + k * 0.305, (h - 0.06) / 2, 0.28), mat: M.woodDark });
      P.push({ geo: place(box(w, 0.06, 0.7, 0.8), 0, h - 0.03, 0), mat: M.beam });
      P.push({ geo: place(box(w - 0.06, h - 0.1, 0.03), 0, (h - 0.1) / 2, -0.28), mat: M.woodDark });
      for (let k = 0; k < 2; k++) { const b = new THREE.CylinderGeometry(0.035, 0.04, 0.28, 8); P.push({ geo: place(b, -0.4 + k * 0.5 + r() * 0.2, h + 0.14, 0), mat: M.glass }); }
      return P;
    },
    cart(r) { // телега на 2 клетки (вдоль x): кузов, борта, колёса со спицами, оглобли
      const P = [], L = 2.6, Wd = 1.2, y0 = 0.55;
      for (let k = 0; k < 6; k++) P.push({ geo: place(box(L, 0.04, Wd / 6 - 0.01, 0.8), 0, y0, -Wd / 2 + Wd / 12 + k * Wd / 6), mat: M.wood });
      for (const z of [-1, 1]) for (let k = 0; k < 2; k++) P.push({ geo: place(box(L, 0.12, 0.04, 0.8), 0, y0 + 0.1 + k * 0.16, z * Wd / 2), mat: M.woodDark });
      for (const x of [-1, 1]) P.push({ geo: place(box(0.04, 0.3, Wd, 0.8), x * L / 2, y0 + 0.17, 0), mat: M.woodDark });
      for (const z of [-1, 1]) {
        const wr = 0.5; P.push({ geo: place(new THREE.TorusGeometry(wr, 0.04, 6, 24), 0.2, wr, z * (Wd / 2 + 0.1)), mat: M.beam });
        P.push({ geo: place(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 10), 0.2, wr, z * (Wd / 2 + 0.1), Math.PI / 2), mat: M.iron });
        for (let s = 0; s < 6; s++) P.push({ geo: place(box(0.03, wr * 2 - 0.08, 0.03), 0.2, wr, z * (Wd / 2 + 0.1), 0, 0, s * Math.PI / 6), mat: M.woodDark });
      }
      for (const z of [-0.35, 0.35]) P.push({ geo: place(box(1.6, 0.06, 0.06, 0.8), L / 2 + 0.75, y0 - 0.1, z, 0, 0, -0.25), mat: M.beam });
      for (let k = 0; k < 2; k++) P.push({ geo: place(box(0.5, 0.35, 0.4, 0.6), -0.6 + k * 0.7, y0 + 0.2, (r() - 0.5) * 0.3, 0, r()), mat: M.wood });
      return P;
    },
    door(r, alongX) { // дверь в проёме стены: 4 доски, две железные полосы, рама
      const P = [], w = CS * 0.9, h = WALL_H + 0.3;
      for (let k = 0; k < 4; k++) P.push({ geo: place(box(w / 4 - 0.01, h - 0.05, 0.05, 0.7), -w / 2 + w / 8 + k * w / 4, h / 2, 0), mat: M.door });
      for (const y of [0.4, h - 0.4]) P.push({ geo: place(box(w - 0.05, 0.06, 0.02), 0, y, 0.04), mat: M.iron });
      P.push({ geo: place(box(w + 0.16, 0.12, 0.2), 0, h + 0.06, 0), mat: M.beam });
      const rot = alongX ? 0 : Math.PI / 2; for (const p of P) p.geo.applyMatrix4(new THREE.Matrix4().makeRotationY(rot));
      return P;
    },
    wine(r) { // ящик вина Скалетта: ящик, горлышки бутылок, сургучная печать
      const P = MODELS.crate(r).filter(p => p.geo.boundingBox === null || true).slice(0, -5);
      for (let i = 0; i < 6; i++) { const b = new THREE.CylinderGeometry(0.03, 0.04, 0.22, 8); P.push({ geo: place(b, -0.25 + (i % 3) * 0.25, 0.9, -0.15 + Math.floor(i / 3) * 0.3), mat: M.glass }); }
      P.push({ geo: place(new THREE.SphereGeometry(0.09, 12, 8).scale(1, 0.4, 1), 0, 0.55, 0.47, Math.PI / 2), mat: M.wax });
      return P;
    },
    hatch() { const P = []; for (let k = 0; k < 4; k++) P.push({ geo: place(box(0.22, 0.04, 0.95, 0.7), -0.36 + k * 0.24, 0.03, 0), mat: M.woodDark }); P.push({ geo: place(new THREE.TorusGeometry(0.08, 0.015, 6, 12), 0, 0.06, 0.3, Math.PI / 2), mat: M.iron }); return P; },
    lantern() { const P = [{ geo: place(box(0.1, 2.2, 0.1), 0, 1.1, 0), mat: M.beam }, { geo: place(box(0.4, 0.05, 0.05), 0.15, 2.1, 0), mat: M.beam }, { geo: place(box(0.2, 0.28, 0.2), 0.3, 1.86, 0), mat: M.lamp }, { geo: place(new THREE.ConeGeometry(0.17, 0.12, 4), 0.3, 2.05, 0, 0, Math.PI / 4), mat: M.iron }]; return P; },
  };
  
  
  const LIST = [
    ['crate', 'Ящик 0,9 м', {}], ['barrel', 'Бочка 1 м', { oil: { type: 'boolean', default: false } }], ['table', 'Стол из досок', { small: { type: 'boolean', default: false } }],
    ['bar', 'Стойка трактира', {}], ['cart', 'Телега на две клетки', {}], ['door', 'Дверь в проёме стены', { alongX: { type: 'boolean', default: true } }],
    ['wine', 'Ящик вина с печатью', {}], ['hatch', 'Люк в полу', {}], ['lantern', 'Уличный фонарь', {}]];
  for (const [id, title, params] of LIST) P3D.defineGenerator({
    id: 'dnd.' + id, version: '1.0.0', category: 'props', budget: { lod0: 6000, lod1: 2500, lod2: 1000 }, description: title + ' (D&D-стол)', params,
    build(p, ctx) {
      const r = rngOf(ctx.seed), arg = id === 'barrel' ? p.oil : id === 'table' ? p.small : id === 'door' ? p.alongX : undefined;
      const g = new THREE.Group();
      for (const part of MODELS[id](r, arg)) { const mesh = new THREE.Mesh(part.geo, part.mat); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); }
      const box = new THREE.Box3().setFromObject(g); if (box.min.y < 0) g.children.forEach(c => c.geometry.translate(0, -box.min.y, 0)); // колёса телеги в игре чуть утоплены в мостовую
      const out = P3D.bake(g); out.userData.category = 'props'; return out;
    }
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
