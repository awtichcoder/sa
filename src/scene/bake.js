import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/**
 * Gộp các khối một màu trong `root` thành vài khối lớn để điện thoại đỡ phải vẽ hàng trăm lần mỗi khung hình.
 * `keep`: nhóm con có chuyển động riêng, không gộp.
 */
export function bake(root, keep = []) {
  root.updateMatrixWorld(true)
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert()
  const bins = new Map(), used = []
  const visit = (o) => {
    if (keep.includes(o)) return
    const m = o.material
    if (o.isMesh && !o.isInstancedMesh && m && !Array.isArray(m) && m.type === 'MeshStandardMaterial' && !m.map && !m.transparent && !m.vertexColors) {
      const key = [m.roughness, m.metalness, m.flatShading, m.side, o.castShadow].join()
      if (!bins.has(key)) bins.set(key, { m, cast: o.castShadow, geos: [] })
      const src = o.geometry, g = new THREE.BufferGeometry(), n = src.attributes.position.count
      g.setAttribute('position', src.attributes.position.clone())
      g.setAttribute('normal', src.attributes.normal.clone())
      g.setIndex(src.index ? Array.from(src.index.array) : Array.from({ length: n }, (_, i) => i))
      const c = new Float32Array(n * 3)
      for (let i = 0; i < n; i++) m.color.toArray(c, i * 3)
      g.setAttribute('color', new THREE.BufferAttribute(c, 3))
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))
      bins.get(key).geos.push(g)
      used.push(o)
    }
    o.children.forEach(visit)
  }
  root.children.forEach(visit)
  used.forEach((o) => {
    // khối cha có thể còn chứa con không gộp được
    const rest = o.children.filter((c) => !used.includes(c))
    if (rest.length) { o.geometry = new THREE.BufferGeometry(); o.castShadow = false } else o.removeFromParent()
  })
  for (const { m, cast, geos } of bins.values()) {
    const mat = m.clone()
    mat.color.set('#ffffff')
    mat.vertexColors = true
    const out = new THREE.Mesh(mergeGeometries(geos), mat)
    out.castShadow = cast
    out.receiveShadow = true
    root.add(out)
  }
  return root
}
