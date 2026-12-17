import * as THREE from 'three'
import { mat, mesh } from './util.js'
import { bake } from './bake.js'

/* Nhân vật kiểu tượng đồ chơi: đầu to, mắt cười, giống nét vẽ trên logo. Chiều cao tính bằng mét. */

const SKIN = '#f3c39a', INK = '#3a1a0c'
const arcGeo = (r, t, a) => new THREE.TorusGeometry(r, t, 6, 14, a)

export function person(o = {}) {
  const {
    h = 1.6, shirt = '#ffffff', pants = '#26304f', hair = '#1c1716', skin = SKIN,
    hairStyle = 'short', glasses, hat, bag, scarf, seated = false, shoes = '#5b3a22', skirt
  } = o
  const g = new THREE.Group()
  const u = h / 1.6
  const kid = h < 1.25
  const hr = (kid ? 0.265 : 0.215) * (kid ? u * 1.15 : u)
  const M = { skin: mat(skin), shirt: mat(shirt), pants: mat(pants), hair: mat(hair, { roughness: 0.55 }), ink: mat(INK), shoes: mat(shoes) }
  const legH = (kid ? 0.42 : 0.62) * u, bodyH = (kid ? 0.5 : 0.56) * u
  const bw = (kid ? 0.2 : 0.205) * u
  const base = seated ? 0.34 : legH

  const legs = []
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group()
    pivot.position.set(s * bw * 0.48, base, 0)
    if (seated) {
      pivot.add(mesh(new THREE.CapsuleGeometry(bw * 0.4, legH * 0.4, 4, 12), M.pants, [0, 0.02, legH * 0.3], [Math.PI / 2, 0, 0]))
      pivot.add(mesh(new THREE.CapsuleGeometry(bw * 0.33, base * 0.55, 4, 12), kid ? M.skin : M.pants, [0, -base * 0.45, legH * 0.56]))
      pivot.add(mesh(new THREE.SphereGeometry(bw * 0.42, 14, 10), M.shoes, [0, -base + 0.04, legH * 0.64]))
    } else {
      pivot.add(mesh(new THREE.CapsuleGeometry(bw * 0.38, legH * 0.62, 4, 12), kid ? M.skin : M.pants, [0, -legH * 0.48, 0]))
      if (kid) pivot.add(mesh(new THREE.CylinderGeometry(bw * 0.44, bw * 0.5, legH * 0.5, 14), M.pants, [0, -legH * 0.2, 0]))
      pivot.add(mesh(new THREE.SphereGeometry(bw * 0.44, 14, 10), M.shoes, [0, -legH + bw * 0.2, bw * 0.16]))
    }
    g.add(pivot)
    legs.push(pivot)
  }
  if (skirt) g.add(mesh(new THREE.CylinderGeometry(bw * 0.9, bw * 1.45, legH * 0.62, 20), mat(skirt), [0, base - legH * 0.2, 0]))

  const pts = [[0.86, 0], [1.02, 0.12], [1.0, 0.5], [0.9, 0.82], [0.5, 0.98], [0, 1]].map(([x, y]) => new THREE.Vector2(x * bw, y * bodyH))
  const body = mesh(new THREE.LatheGeometry(pts, 22), M.shirt, [0, base - 0.03, 0])
  body.scale.z = 0.8
  g.add(body)

  const top = base + bodyH
  const arms = []
  for (const s of [-1, 1]) {
    const a = new THREE.Group()
    a.position.set(s * bw * 0.95, top - bodyH * 0.22, 0)
    const len = bodyH * 0.72
    a.add(mesh(new THREE.CapsuleGeometry(bw * 0.28, len * 0.4, 4, 10), M.shirt, [0, -len * 0.25, 0]))
    a.add(mesh(new THREE.CapsuleGeometry(bw * 0.21, len * 0.6, 4, 10), M.skin, [0, -len * 0.6, 0]))
    a.add(mesh(new THREE.SphereGeometry(bw * 0.27, 12, 10), M.skin, [0, -len * 1.0, 0]))
    a.rotation.z = s * 0.16
    g.add(a)
    arms.push(a)
  }

  const head = new THREE.Group()
  head.position.y = top + hr * 0.86
  g.add(head)
  const skull = mesh(new THREE.SphereGeometry(hr, 30, 24), M.skin)
  skull.scale.set(1, 1.04, 0.95)
  head.add(skull)
  for (const s of [-1, 1]) {
    head.add(mesh(new THREE.SphereGeometry(hr * 0.2, 10, 8), M.skin, [s * hr * 0.98, -hr * 0.1, 0]))
    head.add(mesh(arcGeo(hr * 0.15, hr * 0.032, Math.PI), M.ink, [s * hr * 0.38, -hr * 0.04, hr * 0.885], [0, s * 0.35, 0], false))
    const cheek = mesh(new THREE.CircleGeometry(hr * 0.15, 14), new THREE.MeshBasicMaterial({ color: '#f08f78', transparent: true, opacity: 0.5 }), [s * hr * 0.58, -hr * 0.31, hr * 0.76], [0.2, s * 0.62, 0], false)
    head.add(cheek)
  }
  head.add(mesh(arcGeo(hr * 0.24, hr * 0.036, Math.PI * 0.8), M.ink, [0, -hr * 0.3, hr * 0.885], [0.28, 0, Math.PI * 1.1], false))

  if (hairStyle !== 'none') {
    const cap = mesh(new THREE.SphereGeometry(hr * 1.09, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.5), M.hair, [0, hr * 0.1, -hr * 0.1], [-0.28, 0, 0])
    head.add(cap)
    for (let i = 0; i < 5; i++) {
      const t = mesh(new THREE.SphereGeometry(hr * 0.27, 12, 10), M.hair, [(-0.62 + i * 0.31) * hr, hr * (0.62 + (i % 2) * 0.07), hr * (0.68 - Math.abs(i - 2) * 0.07)])
      t.scale.set(1.15, 0.75, 0.75)
      head.add(t)
    }
  }
  if (hairStyle === 'long') {
    const b = mesh(new THREE.CapsuleGeometry(hr * 0.78, hr * 1.1, 6, 18), M.hair, [0, -hr * 0.5, -hr * 0.42])
    b.scale.set(1.25, 1, 0.6)
    head.add(b)
  }
  if (hairStyle === 'bun') head.add(mesh(new THREE.SphereGeometry(hr * 0.42, 16, 12), M.hair, [0, hr * 0.15, -hr * 1.08]))
  if (hairStyle === 'tails') {
    for (const s of [-1, 1]) {
      const t = mesh(new THREE.CapsuleGeometry(hr * 0.2, hr * 0.6, 4, 12), M.hair, [s * hr * 1.12, -hr * 0.2, -hr * 0.2], [0, 0, s * 0.4])
      head.add(t, mesh(new THREE.SphereGeometry(hr * 0.17, 10, 8), mat('#e23b2e'), [s * hr * 1.0, hr * 0.22, -hr * 0.2]))
    }
  }
  if (glasses) {
    const gm = mat(glasses, { roughness: 0.3 })
    for (const s of [-1, 1]) {
      const r = mesh(new THREE.TorusGeometry(hr * 0.27, hr * 0.05, 8, 4), gm, [s * hr * 0.39, -hr * 0.02, hr * 0.95], [0, s * 0.3, 0], false)
      r.geometry.rotateZ(Math.PI / 4)
      r.scale.set(1.12, 0.82, 1)
      head.add(r)
    }
    head.add(mesh(new THREE.BoxGeometry(hr * 0.2, hr * 0.06, hr * 0.05), gm, [0, hr * 0.02, hr * 1.02], null, false))
  }
  if (hat === 'nonla') {
    const n = mesh(new THREE.ConeGeometry(hr * 1.95, hr * 1.15, 40, 1, true), mat('#eed69a', { side: THREE.DoubleSide, roughness: 0.9 }), [0, hr * 1.05, 0], [0.06, 0, 0])
    head.add(n)
    for (let i = 1; i < 6; i++) {
      const k = i / 6
      n.add(mesh(new THREE.TorusGeometry(hr * 1.96 * k, hr * 0.012, 4, 40), mat('#c79f55'), [0, hr * (0.575 - 1.15 * k), 0], [Math.PI / 2, 0, 0], false))
    }
  }
  if (hat === 'helmet') {
    head.add(mesh(new THREE.SphereGeometry(hr * 1.2, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.5), mat('#1d7fd0', { roughness: 0.25 }), [0, hr * 0.12, -hr * 0.04], [-0.1, 0, 0]))
    head.add(mesh(new THREE.TorusGeometry(hr * 1.2, hr * 0.06, 8, 32), mat('#ffffff'), [0, hr * 0.12, -hr * 0.04], [Math.PI / 2 - 0.1, 0, 0]))
  }
  if (scarf) {
    const t = mesh(new THREE.TorusGeometry(bw * 0.52, bw * 0.14, 8, 20), mat(scarf), [0, top - 0.015, 0], [Math.PI / 2, 0, 0])
    g.add(t, mesh(new THREE.ConeGeometry(bw * 0.2, bw * 0.8, 8), mat(scarf), [0, top - bw * 0.5, bw * 0.82], [0.15, 0, 0]))
  }
  if (bag) {
    g.add(mesh(new THREE.BoxGeometry(bw * 1.7, bodyH * 0.78, bw * 0.75, 2, 2, 2), mat(bag), [0, base + bodyH * 0.5, -bw * 1.12]))
    g.add(mesh(new THREE.BoxGeometry(bw * 1.2, bodyH * 0.34, bw * 0.25), mat('#ffd91a'), [0, base + bodyH * 0.34, -bw * 1.58]))
  }

  const moving = [...legs, ...arms, head]
  moving.forEach((p) => bake(p))
  bake(g, moving)
  g.userData = { legs, arms, head }
  return g
}

/** Dáng đi: phase tính theo quãng đường. amount 0 = đứng yên. */
export function walk(p, phase, amount) {
  const { legs, arms } = p.userData
  const a = Math.sin(phase) * 0.6 * amount
  legs[0].rotation.x = a
  legs[1].rotation.x = -a
  arms[0].rotation.x = -a * 0.8
  arms[1].rotation.x = a * 0.8
  p.position.y = Math.abs(Math.cos(phase)) * 0.025 * amount
}
