// Yansıma ortamları: her zaman için küçük bir ışık odası (yalnız bir kez ortam haritasına çevrilir).
import * as THREE from 'three';

export function ortamSahnesi(era) {
  const s = new THREE.Scene();
  const kutu = (renk, guc, x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(renk).multiplyScalar(guc) })); m.position.set(x, y, z); s.add(m); };
  const oda = (ust, orta, alt, guc) => {                    // yukarıdan aşağı renk geçişli küre
    const g = new THREE.SphereGeometry(60, 32, 24), p = g.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color(ust), b = new THREE.Color(orta), d = new THREE.Color(alt), t = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 60; t.copy(b).lerp(y > 0 ? a : d, Math.pow(Math.abs(y), .6)).multiplyScalar(guc); t.toArray(c, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  };
  if (era === 0) {
    oda('#a39a9c', '#a08674', '#94735a', 1);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) kutu('#ffd09a', 7, 42, 8 + j * 15, -26 + i * 26, 1, 12, 10);  // batan güneşli camlar
    for (let i = 0; i < 5; i++) kutu('#ffbe70', 18, -26, 12, -40 + i * 20, 3, 5, 3);                                   // gaz lambaları
    kutu('#ffd8a8', 3.2, 0, 22, 52, 60, 26, 1); kutu('#8fa4c8', 1.6, 0, 4, 54, 90, 8, 1);
    kutu('#ffd9a0', 2.5, 0, 44, 0, 26, 1, 26);
  } else if (era === 1) {
    oda('#f4f6f8', '#d0dade', '#b9aca0', .9);
    for (let i = 0; i < 4; i++) kutu('#eaf6ff', 9, 42, 14, -42 + i * 27, 1, 28, 19);
    for (let i = 0; i < 3; i++) kutu('#ffffff', 8, -6, 40, -36 + i * 34, 28, 1, 4);
    kutu('#ffffff', 3.4, 0, 24, 52, 64, 22, 1); kutu('#7f9aa8', .5, 0, -4, 54, 90, 10, 1);
    kutu('#ff6a55', 1.6, -34, 6, 12, 2, 18, 8); kutu('#ffffff', 1.5, -36, 10, -20, 1, 20, 34);
  } else {
    oda('#5668c0', '#3c4aa4', '#54389a', 1.2);
    for (let i = 0; i < 3; i++) { kutu('#55e0ff', 9, 40, 8 + i * 13, 0, 1.2, 2, 84); kutu('#ff62cc', 6.5, -38, 4 + i * 13, 0, 1.2, 2, 84); }
    kutu('#c9d8ff', 3, 0, 24, 52, 60, 18, 1); kutu('#ff9ae4', 2, 0, 3, 53, 70, 2, 1);
    kutu('#9fd4ff', 7, 0, 42, 0, 14, 1, 60); kutu('#7a5cff', 5, 0, 12, -46, 50, 16, 1); kutu('#38ffd0', 5, 0, 10, 46, 30, 3, 1);
  }
  return s;
}
