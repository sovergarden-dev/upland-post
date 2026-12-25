import * as T from '../vendor/three.module.min.js';

const forms = {
  block: new T.BoxGeometry(1, 1, 1), ball: new T.IcosahedronGeometry(1, 1), rock: new T.IcosahedronGeometry(1, 0),
  post: new T.CylinderGeometry(.5, .54, 1, 9), cone: new T.ConeGeometry(.5, 1, 9), barrel: new T.CylinderGeometry(.48, .5, 1, 16)
};
const paints = new Map();
export function paint(color) {
  if (!paints.has(color)) paints.set(color, new T.MeshStandardMaterial({ color, flatShading: true, roughness: .94, side: T.DoubleSide }));
  return paints.get(color);
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g;
}
export function form(parent, type, color, x, y, z, sx, sy = sx, sz = sx) {
  const m = new T.Mesh(forms[type], paint(color)); m.position.set(x, y, z); m.scale.set(sx, sy, sz);
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
export function pole(parent, color, a, b, width, type = 'post') {
  const start = new T.Vector3(...a), end = new T.Vector3(...b), delta = end.sub(start);
  const m = form(parent, type, color, a[0] + delta.x / 2, a[1] + delta.y / 2, a[2] + delta.z / 2, width, delta.length(), width);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize()); return m;
}
export function facet(parent, color, points, triangles = [0, 1, 2]) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3)); g.setIndex(triangles); g.computeVertexNormals();
  const mesh = new T.Mesh(g, paint(color)); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
export function consolidate(root) {
  root.updateWorldMatrix(true, true);
  const local = root.matrixWorld.clone().invert(), xyz = [], rgb = [], v = new T.Vector3(), mat = new T.Matrix4();
  root.traverse(m => {
    if (!m.isMesh) return;
    mat.multiplyMatrices(local, m.matrixWorld);
    const pos = m.geometry.attributes.position, idx = m.geometry.index, c = m.material.color;
    for (let i = 0; i < (idx?.count ?? pos.count); i++) {
      v.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(mat); xyz.push(v.x, v.y, v.z); rgb.push(c.r, c.g, c.b);
    }
  });
  root.clear();
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3)); g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3)); g.computeVertexNormals();
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide, roughness: .95 }));
  m.castShadow = true; m.receiveShadow = true; root.add(m); return m;
}
export function seeded(seed) { return () => { seed = Math.imul(seed, 1664525) + 1013904223 | 0; return (seed >>> 0) / 4294967296; }; }
