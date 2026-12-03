// Кубик d20 D&D-стола: икосаэдр, у каждой грани своя клетка атласа чисел (противоположные грани в сумме 21).
// Выгружено из D&D-стола (dnd/dice.js) скриптом dnd/tools/export-library.mjs — правки вносить в игре и выгружать заново.
// Лицензия библиотеки: CC BY-NC 4.0.
(function (root) {
  'use strict';
  const P3D = root.P3D, THREE = root.THREE;
  function d20Geometry() {
    const geo = new THREE.IcosahedronGeometry(1, 0).toNonIndexed();
    const pos = geo.attributes.position, uv = new Float32Array(pos.count * 2);
    const faces = [];
    for (let f = 0; f < 20; f++) {
      const a = new THREE.Vector3().fromBufferAttribute(pos, f * 3), b = new THREE.Vector3().fromBufferAttribute(pos, f * 3 + 1), c = new THREE.Vector3().fromBufferAttribute(pos, f * 3 + 2);
      const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
      faces.push({ a, b, c, n, centre: a.clone().add(b).add(c).divideScalar(3) });
    }
    // числа по парам противоположных граней: 1–20, 2–19…
    const val = new Array(20).fill(0); let next = 1;
    for (let f = 0; f < 20; f++) {
      if (val[f]) continue;
      let opp = 0, best = 2;
      for (let k = 0; k < 20; k++) if (!val[k] && k !== f) { const d = faces[f].n.dot(faces[k].n); if (d < best) { best = d; opp = k; } }
      val[f] = next; val[opp] = 21 - next; next++;
    }
    for (let f = 0; f < 20; f++) {
      const i = val[f] - 1, u0 = (i % 5) / 5, v0 = 1 - (Math.floor(i / 5) + 1) / 4, w = 1 / 5, h = 1 / 4;
      // вершина a — «верх» числа
      const tri = [[u0 + w / 2, v0 + h * 0.92], [u0 + w * 0.06, v0 + h * 0.1], [u0 + w * 0.94, v0 + h * 0.1]];
      tri.forEach(([u, v], k) => { uv[(f * 3 + k) * 2] = u; uv[(f * 3 + k) * 2 + 1] = v; });
      faces[f].value = val[f];
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    return { geo, faces };
  }
  
  
  P3D.defineGenerator({
    id: 'dnd.d20', version: '1.0.0', category: 'props', budget: { lod0: 200 }, description: 'Кубик d20 с гранями под атлас чисел 5×4 (слот dnd_d20.faces) и золотыми рёбрами',
    params: { size: { type: 'number', min: 0.01, max: 1, default: 0.03, unit: 'м' } },
    build(p) {
      const { geo } = d20Geometry(), g = new THREE.Group(), s = p.size / 2;
      const body = new THREE.Mesh(geo, P3D.material('dnd_d20.faces', 0x6a1a2c)); body.scale.setScalar(s);
      const edges = new THREE.Mesh(new THREE.IcosahedronGeometry(1.004, 0), P3D.material('dnd_d20.edges', 0xe2b75a, { mat: { wireframe: true } })); edges.scale.setScalar(s);
      g.add(body, edges); g.position.y = 0; g.children.forEach(c => { c.position.y = s * 0.95; });
      g.userData.category = 'props'; return g;
    }
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
