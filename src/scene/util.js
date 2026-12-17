import * as THREE from 'three'

/* Các hàm dùng chung cho cảnh 3D: số ngẫu nhiên cố định, nhiễu, làm mượt, texture vẽ bằng canvas. */

export function rng(seed = 1) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y)
  const xf = x - xi, yf = y - yi
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf)
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1)
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1
}
export const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3) * 0.15

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const outBack = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2)

export function canvasTexture(w, h, draw, { srgb = true, repeat } = {}) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(...repeat)
  }
  return t
}

export function mat(color, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o })
}

export function mesh(geo, material, pos, rot, cast = true) {
  const m = new THREE.Mesh(geo, material)
  if (pos) m.position.set(...pos)
  if (rot) m.rotation.set(...rot)
  m.castShadow = cast
  m.receiveShadow = true
  return m
}

/** Nội suy theo các mốc: [[s, giá trị], ...], giá trị là số hoặc mảng số. */
export function track(keys, s) {
  if (s <= keys[0][0]) return keys[0][1]
  for (let i = 1; i < keys.length; i++) {
    if (s <= keys[i][0]) {
      const [s0, a] = keys[i - 1], [s1, b] = keys[i]
      const t = smooth(s0, s1, s)
      return Array.isArray(a) ? a.map((v, k) => lerp(v, b[k], t)) : lerp(a, b, t)
    }
  }
  return keys[keys.length - 1][1]
}
