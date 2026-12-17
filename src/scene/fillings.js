import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { rng, noise, canvasTexture, clamp, outBack } from './util.js'

/* Nhân bánh. Mỗi lớp là một Group; từng miếng nhớ vị trí "nhà" để rơi vào ổ bánh. */

function slice(tex, side, { rx, rz, t = 0.05, wave = 0.04, seed = 1 }) {
  const g = new THREE.CylinderGeometry(1, 1, t, 44, 1)
  g.scale(rx, 1, rz)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    p.setY(i, p.getY(i) + noise(x * 2.4 + seed * 7, z * 2.4) * wave - (x * x + z * z) * wave * 0.5)
  }
  g.computeVertexNormals()
  const face = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.4 })
  return new THREE.Mesh(g, [side, face, face])
}

const disc = (draw) => canvasTexture(256, 256, (g, w) => {
  g.translate(w / 2, w / 2)
  draw(g, w / 2, rng(11))
})

const texCha = () => disc((g, R, r) => {
  g.fillStyle = '#ecc7b2'
  g.fillRect(-R, -R, R * 2, R * 2)
  for (let i = 0; i < 420; i++) {
    g.fillStyle = r() > 0.5 ? 'rgba(255,236,222,.55)' : 'rgba(196,140,116,.35)'
    g.beginPath()
    g.arc((r() - 0.5) * R * 2, (r() - 0.5) * R * 2, 0.8 + r() * 2.6, 0, 7)
    g.fill()
  }
  g.lineWidth = 9
  g.strokeStyle = '#cf9a80'
  g.beginPath()
  g.arc(0, 0, R - 4, 0, 7)
  g.stroke()
})

const texHam = () => disc((g, R, r) => {
  g.fillStyle = '#ee8f8f'
  g.fillRect(-R, -R, R * 2, R * 2)
  for (let i = 0; i < 46; i++) {
    g.strokeStyle = `rgba(255,226,216,${0.25 + r() * 0.5})`
    g.lineWidth = 1 + r() * 6
    let a = r() * 7, d = r() * R * 0.8
    g.beginPath()
    g.moveTo(Math.cos(a) * d, Math.sin(a) * d)
    for (let k = 0; k < 4; k++) {
      a += (r() - 0.5) * 0.9
      d += (r() - 0.5) * 40
      g.lineTo(Math.cos(a) * d, Math.sin(a) * d)
    }
    g.stroke()
  }
  g.lineWidth = 30
  g.strokeStyle = '#e2571f'
  g.beginPath()
  g.arc(0, 0, R - 8, 0, 7)
  g.stroke()
  g.lineWidth = 7
  g.strokeStyle = 'rgba(255,205,170,.8)'
  g.beginPath()
  g.arc(0, 0, R - 27, 0, 7)
  g.stroke()
})

const texCucumber = () => disc((g, R, r) => {
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, R)
  gr.addColorStop(0, '#e6f2b8')
  gr.addColorStop(0.55, '#d3e99a')
  gr.addColorStop(0.84, '#a9d468')
  gr.addColorStop(0.88, '#2f7a2c')
  gr.addColorStop(1, '#1f5c22')
  g.fillStyle = gr
  g.fillRect(-R, -R, R * 2, R * 2)
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 6.283 + r() * 0.2, d = R * (0.28 + r() * 0.26)
    g.save()
    g.rotate(a)
    g.fillStyle = 'rgba(250,255,225,.85)'
    g.beginPath()
    g.ellipse(d, 0, 10, 3.6, 0, 0, 7)
    g.fill()
    g.restore()
  }
})

const texChili = () => disc((g, R) => {
  g.fillStyle = '#c9150f'
  g.fillRect(-R, -R, R * 2, R * 2)
  g.fillStyle = '#c0240f'
  g.beginPath()
  g.arc(0, 0, R * 0.74, 0, 7)
  g.fill()
  g.fillStyle = '#cf1c10'
  for (let k = 0; k < 3; k++) {
    g.save()
    g.rotate((k * 6.283) / 3)
    g.fillRect(0, -9, R * 0.74, 18)
    g.restore()
  }
  g.fillStyle = '#ffe9a6'
  for (let k = 0; k < 9; k++) {
    const a = k * 0.7
    g.beginPath()
    g.ellipse(Math.cos(a) * R * 0.42, Math.sin(a) * R * 0.42, 13, 8, a, 0, 7)
    g.fill()
  }
})

function tint(geo, color) {
  const n = geo.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3)
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3))
  return geo
}
const tube = (pts, r, seg = 10, rad = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, rad)
const V = (x, y, z) => new THREE.Vector3(x, y, z)

function leafGeo(size, r) {
  // lá ngò: ba thuỳ, mỗi thuỳ khía răng
  const s = new THREE.Shape(), N = 46
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 1.7 - Math.PI * 0.85
    const lobe = 0.62 + 0.38 * Math.abs(Math.cos(a * 1.75)) + 0.09 * Math.cos(a * 11)
    const x = Math.sin(a) * lobe * size, y = Math.cos(a) * lobe * size
    i ? s.lineTo(x, y) : s.moveTo(x, y)
  }
  s.lineTo(0, -size * 0.2)
  const g = new THREE.ShapeGeometry(s)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i)
    p.setZ(i, (-(x * x) * 1.6 + Math.sin(y * 9) * 0.02) / 1)
  }
  g.computeVertexNormals()
  const greens = ['#3f9a2c', '#57b13a', '#2e7d24', '#6cbf45']
  return tint(g, greens[Math.floor(r() * 4)])
}

export function makeFillings() {
  const r = rng(23)
  const layers = []
  const layer = () => {
    const g = new THREE.Group()
    layers.push(g)
    return g
  }
  const put = (g, m, pos, rot) => {
    m.position.set(...pos)
    m.rotation.set(...rot)
    m.castShadow = m.receiveShadow = true
    m.userData = { home: m.position.clone(), rot: m.rotation.clone(), spin: V((r() - 0.5) * 5, (r() - 0.5) * 4, (r() - 0.5) * 5) }
    g.add(m)
  }
  const veg = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide })

  // 0. nước xốt phết trong ruột bánh
  const sauce = layer()
  const sauceMat = new THREE.MeshPhysicalMaterial({ color: '#8a3b12', roughness: 0.25, clearcoat: 0.7 })
  for (let i = 0; i < 7; i++) {
    const g = new THREE.SphereGeometry(1, 28, 12)
    g.scale(0.42 + r() * 0.12, 0.045, 0.5 + r() * 0.15)
    const p = g.attributes.position
    for (let k = 0; k < p.count; k++) p.setY(k, p.getY(k) + noise(p.getX(k) * 7 + i, p.getZ(k) * 7) * 0.025)
    g.computeVertexNormals()
    put(sauce, new THREE.Mesh(g, sauceMat), [-1.8 + i * 0.6, -0.02, 0.12 + (r() - 0.5) * 0.2], [0, r(), 0])
  }

  // 1. chả lụa và thịt nguội xếp so le
  const meat = layer()
  const cha = texCha(), ham = texHam()
  const chaSide = new THREE.MeshStandardMaterial({ color: '#d9a68b', roughness: 0.5 })
  const hamSide = new THREE.MeshStandardMaterial({ color: '#dd5521', roughness: 0.45 })
  for (let i = 0; i < 11; i++) {
    const isHam = i % 2 === 1
    const x = -1.95 + i * 0.39
    const end = 1 - Math.pow(Math.abs(x) / 2.7, 3)
    const m = slice(isHam ? ham : cha, isHam ? hamSide : chaSide, { rx: 0.54, rz: 0.56 * clamp(end + 0.15, 0.6, 1), t: 0.055, wave: 0.07, seed: i })
    put(meat, m, [x, 0.13 + (i % 2) * 0.05, 0.1 + 0.46 * end], [0.1 + r() * 0.08, r() * 3, -0.12])
  }

  // 2. chà bông
  const floss = layer()
  for (let c = 0; c < 10; c++) {
    const parts = []
    for (let i = 0; i < 90; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * 0.36
      const x = Math.cos(a) * d, z = Math.sin(a) * d * 0.8, y = r() * 0.16 * (1 - d * 1.5)
      const l = 0.05 + r() * 0.1, b = r() * 6.28
      const dx = Math.cos(b) * l, dz = Math.sin(b) * l
      parts.push(tint(tube([V(x - dx, y, z - dz), V(x + (r() - 0.5) * 0.06, y + 0.05 * r(), z + (r() - 0.5) * 0.06), V(x + dx, y + (r() - 0.5) * 0.06, z + dz)], 0.0085, 5, 3), ['#e9b04a', '#d99334', '#f2c767', '#c97e27'][Math.floor(r() * 4)]))
    }
    const x = -1.85 + c * 0.41
    put(floss, new THREE.Mesh(mergeGeometries(parts), veg), [x, 0.27, 0.45 + (r() - 0.5) * 0.12], [0.12, r(), 0])
  }

  // 3. dưa leo và đồ chua
  const crisp = layer()
  const cu = texCucumber()
  const cuSide = new THREE.MeshStandardMaterial({ color: '#2c7429', roughness: 0.4 })
  for (let i = 0; i < 8; i++) {
    const m = slice(cu, cuSide, { rx: 0.42, rz: 0.27, t: 0.05, wave: 0.02, seed: i + 30 })
    put(crisp, m, [-1.75 + i * 0.5, 0.42, 0.34 + (r() - 0.5) * 0.1], [0.55, 0.25 + r() * 0.3, 0.05])
  }
  for (let c = 0; c < 11; c++) {
    const parts = []
    for (let i = 0; i < 7; i++) {
      const l = 0.26 + r() * 0.2, b = (r() - 0.5) * 2.2
      const dx = Math.cos(b) * l, dz = Math.sin(b) * l
      const x = (r() - 0.5) * 0.3, z = (r() - 0.5) * 0.2, y = r() * 0.14
      parts.push(tint(tube([V(x - dx, y - 0.02, z - dz), V(x, y + 0.06 + r() * 0.06, z), V(x + dx, y - 0.05, z + dz)], 0.026 + r() * 0.008, 9, 5), r() > 0.42 ? '#f5791a' : '#fff3df'))
    }
    put(crisp, new THREE.Mesh(mergeGeometries(parts), veg), [-1.95 + c * 0.39, 0.4, 0.74 + (r() - 0.5) * 0.14 - Math.abs(c - 5) * 0.03], [0.15, 0, 0])
  }

  // 4. ngò và ớt
  const herb = layer()
  for (let c = 0; c < 19; c++) {
    const parts = []
    const top = V((r() - 0.5) * 0.2, 0.16 + r() * 0.1, 0.22 + r() * 0.16)
    parts.push(tint(tube([V(0, -0.05, -0.25), V(0, 0.08, 0), top], 0.011, 7, 4), '#79b94d'))
    for (let k = 0; k < 4; k++) {
      const g = leafGeo(0.13 + r() * 0.07, r)
      g.rotateX(-1.1 + (r() - 0.5) * 0.9)
      g.rotateY((k - 1.5) * 0.95 + (r() - 0.5) * 0.4)
      g.translate(top.x + (k - 1.5) * 0.1, top.y + (r() - 0.5) * 0.07, top.z + (k % 2) * 0.09)
      parts.push(g)
    }
    parts.forEach((g) => g.deleteAttribute('uv'))
    const merged = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))
    const x = -1.95 + c * 0.215
    put(herb, new THREE.Mesh(merged, veg), [x, 0.48 + r() * 0.08, 0.56 + (r() - 0.5) * 0.2 - Math.abs(x) * 0.05], [0.2, (r() - 0.5) * 1.2, 0])
  }
  const chili = texChili()
  const chiliSide = new THREE.MeshPhysicalMaterial({ color: '#c3120d', roughness: 0.22, clearcoat: 0.8 })
  ;[-1.5, -1.05, -0.25, 0.1, 0.8, 1.35].forEach((x, i) => {
    const m = slice(chili, chiliSide, { rx: 0.19, rz: 0.12, t: 0.08, wave: 0, seed: i })
    put(herb, m, [x, 0.6 + (i % 2) * 0.05, 0.94 - Math.abs(x) * 0.06], [0.85, (r() - 0.5) * 0.9, (r() - 0.5) * 0.3])
  })

  return layers
}

/** t = 0: lơ lửng ngoài khung hình, t = 1: nằm gọn trong ổ. */
export function dropLayer(group, t, fromY = 4.6) {
  const n = group.children.length
  group.visible = t > 0.001
  if (!group.visible) return
  group.children.forEach((m, i) => {
    const { home, rot, spin } = m.userData
    const order = (i * 0.618) % 1
    const k = clamp(t * 1.7 - order * 0.7)
    const e = k >= 1 ? 1 : outBack(k)
    const f = 1 - e
    m.position.set(home.x + spin.z * 0.12 * f, home.y + fromY * f, home.z + spin.x * 0.12 * f)
    m.rotation.set(rot.x + spin.x * f, rot.y + spin.y * f, rot.z + spin.z * f)
  })
  return n
}
