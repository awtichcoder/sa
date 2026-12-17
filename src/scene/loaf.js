import * as THREE from 'three'
import { fbm, noise, clamp, canvasTexture, rng } from './util.js'

/* Ổ bánh mì dựng hoàn toàn bằng code, không cần file model. */

const C = (h) => new THREE.Color(h)
const GOLD = C('#dc9a45'), DEEP = C('#a5561b'), PALE = C('#f7cd83'), TOAST = C('#6f2c08')

const SLASHES = [-1.55, -0.55, 0.45, 1.45]
const profile = (u) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.7)), 0.56)

function shell({ L, w, h, side, nx, ny }) {
  const pos = [], col = [], uv = [], idx = []
  const c = new THREE.Color()
  for (let i = 0; i <= nx; i++) {
    const u = Math.sin(((i / nx) * 2 - 1) * Math.PI * 0.5)
    const r = profile(u)
    const x = (u * L) / 2
    for (let j = 0; j <= ny; j++) {
      const th = (Math.PI * j) / ny
      const cz = Math.cos(th), sy = Math.sin(th)
      let z = cz * w * r
      let y = Math.pow(sy, 0.82) * h * r
      let d = fbm(x * 1.4 + 9, z * 1.8 + side * 4) * 0.055 * sy * r
      let pale = 0, burnt = 0
      if (side > 0) {
        for (const cx of SLASHES) {
          const q = x - cx - z * 0.95
          const m = clamp((0.66 - Math.abs(z) / (w * r + 0.001) * 0.72) * 5) * clamp(r * 1.6)
          d += m * (0.1 * Math.exp(-((q / 0.13) ** 2)) - 0.12 * Math.exp(-(((q - 0.21) / 0.055) ** 2)))
          pale = Math.max(pale, m * Math.exp(-(((q - 0.06) / 0.12) ** 2)))
          burnt = Math.max(burnt, m * Math.exp(-(((q + 0.14) / 0.07) ** 2)))
        }
      }
      y += d * sy
      z += d * cz
      pos.push(x, y * side, z)
      uv.push((x / L) * 4, j / ny)
      const tone = clamp(0.2 + sy * 0.36 + fbm(x * 2.2, z * 2.6 + 3) * 0.75 + noise(x * 13, z * 13) * 0.07 + (1 - r) * 0.3)
      c.copy(GOLD).lerp(DEEP, side > 0 ? tone : tone * 0.75)
      c.lerp(PALE, pale * 0.85)
      c.lerp(TOAST, burnt * 0.75 + (1 - r) * 0.22)
      col.push(c.r, c.g, c.b)
      if (i < nx && j < ny) {
        const a = i * (ny + 1) + j, b = a + ny + 1
        side < 0 ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1)
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

function cutFace({ L, w, side, nx, nz }) {
  const pos = [], uv = [], idx = [], col = []
  const c = new THREE.Color(), cream = C('#fff0cf'), rim = C('#d99a52')
  for (let i = 0; i <= nx; i++) {
    const u = Math.sin(((i / nx) * 2 - 1) * Math.PI * 0.5), r = profile(u)
    for (let k = 0; k <= nz; k++) {
      const v = (k / nz) * 2 - 1
      const x = (u * L) / 2, z = v * w * r
      const edge = Math.max(Math.abs(v), Math.abs(u))
      const dip = (1 - Math.pow(edge, 6)) * 0.07 + noise(x * 5, z * 5) * 0.018 * (1 - edge)
      pos.push(x, dip * side, z)
      uv.push(x * 0.5, z * 0.5)
      c.copy(cream).lerp(rim, Math.pow(edge, 9) * 0.9)
      col.push(c.r, c.g, c.b)
      if (i < nx && k < nz) {
        const a = i * (nz + 1) + k, b = a + nz + 1
        side < 0 ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1)
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

let mats
function materials() {
  if (mats) return mats
  const r = rng(4)
  const crustBump = canvasTexture(512, 256, (g, w, h) => {
    g.fillStyle = '#808080'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 5200; i++) {
      const v = 95 + r() * 80
      g.fillStyle = `rgba(${v},${v},${v},.35)`
      g.beginPath()
      g.arc(r() * w, r() * h, 0.6 + r() * 2.2, 0, 7)
      g.fill()
    }
    g.strokeStyle = 'rgba(40,40,40,.35)'
    for (let i = 0; i < 60; i++) {
      let x = r() * w, y = r() * h
      g.lineWidth = 0.6 + r()
      g.beginPath()
      g.moveTo(x, y)
      for (let k = 0; k < 6; k++) g.lineTo((x += (r() - 0.5) * 22), (y += (r() - 0.5) * 16))
      g.stroke()
    }
  }, { srgb: false, repeat: [1, 1] })
  const crumbTex = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#fff'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = `rgba(214,170,104,${0.08 + r() * 0.3})`
      g.beginPath()
      g.ellipse(r() * w, r() * h, 1 + r() * 7, 1 + r() * 4, r() * 3, 0, 7)
      g.fill()
    }
  }, { repeat: [1, 1] })
  mats = {
    crust: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, bumpMap: crustBump, bumpScale: 1.6, envMapIntensity: 0.8 }),
    crumb: new THREE.MeshStandardMaterial({ vertexColors: true, map: crumbTex, bumpMap: crumbTex, bumpScale: 2, roughness: 0.95, emissive: '#ffd9a0', emissiveIntensity: 0.28 })
  }
  return mats
}

export const LOAF = { L: 5, w: 0.98, hinge: -0.94 }

/** Ổ bánh đã rạch: trả về nhóm, kèm `lid` là nửa trên xoay quanh mép sau. */
export function openLoaf({ lite = false } = {}) {
  const { crust, crumb } = materials()
  const g = new THREE.Group()
  const lid = new THREE.Group()
  lid.position.z = LOAF.hinge
  const add = (p, geo, m, z = 0) => {
    const x = new THREE.Mesh(geo, m)
    x.position.z = z
    x.castShadow = x.receiveShadow = true
    p.add(x)
  }
  add(g, shell({ L: LOAF.L, w: LOAF.w, h: 0.6, side: -1, nx: lite ? 90 : 150, ny: lite ? 24 : 36 }), crust)
  add(g, cutFace({ L: LOAF.L, w: LOAF.w, side: -1, nx: 90, nz: 24 }), crumb)
  add(lid, shell({ L: LOAF.L, w: LOAF.w, h: 0.82, side: 1, nx: lite ? 170 : 260, ny: lite ? 54 : 84 }), crust, -LOAF.hinge)
  add(lid, cutFace({ L: LOAF.L, w: LOAF.w, side: 1, nx: 90, nz: 24 }), crumb, -LOAF.hinge)
  g.add(lid)
  return { group: g, lid }
}

/** Ổ bánh nguyên, nhẹ, dùng cho chồng bánh trong tủ kính. Dài 1 đơn vị. */
let small
export function smallLoaf() {
  const { crust } = materials()
  if (!small) {
    const a = shell({ L: 5, w: 1, h: 0.95, side: 1, nx: 44, ny: 14 })
    const b = shell({ L: 5, w: 1, h: 0.6, side: -1, nx: 24, ny: 8 })
    const pos = [], col = [], uv = [], nor = [], idx = []
    let off = 0
    for (const g of [a, b]) {
      pos.push(...g.attributes.position.array)
      col.push(...g.attributes.color.array)
      uv.push(...g.attributes.uv.array)
      nor.push(...g.attributes.normal.array)
      idx.push(...Array.from(g.index.array, (i) => i + off))
      off += g.attributes.position.count
    }
    small = new THREE.BufferGeometry()
    small.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    small.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    small.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    small.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
    small.setIndex(idx)
    small.scale(0.2, 0.2, 0.2)
  }
  return { geometry: small, material: crust }
}
