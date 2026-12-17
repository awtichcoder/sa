import * as THREE from 'three'
import glyphs from './letters.json'
import { openLoaf } from './loaf.js'
import { makeFillings, dropLayer } from './fillings.js'
import { clamp, lerp, smooth, outBack } from './util.js'

/* Cảnh 1: chữ "A TÀI" nổi khối kiểu bảng hiệu + ổ bánh mì mở ra, kẹp nhân theo thanh cuộn. */

function glyphShapes(ch) {
  const path = new THREE.ShapePath()
  for (const [op, ...v] of glyphs[ch].c) {
    if (op === 'moveTo') path.moveTo(v[0], v[1])
    else if (op === 'lineTo') path.lineTo(v[0], v[1])
    else if (op === 'qCurveTo') {
      // TrueType: chuỗi điểm điều khiển, điểm neo nằm giữa hai điểm liền nhau
      for (let i = 0; i < v.length - 2; i += 2) {
        const last = i >= v.length - 4
        const ex = last ? v[i + 2] : (v[i] + v[i + 2]) / 2
        const ey = last ? v[i + 3] : (v[i + 1] + v[i + 3]) / 2
        path.quadraticCurveTo(v[i], v[i + 1], ex, ey)
      }
    } else if (op === 'curveTo') path.bezierCurveTo(...v)
  }
  return path.toShapes()
}

function makeLetters() {
  const root = new THREE.Group()
  const red = new THREE.MeshPhysicalMaterial({ color: '#cf1710', roughness: 0.45, clearcoat: 0.35, clearcoatRoughness: 0.35 })
  const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45 })
  const blue = new THREE.MeshStandardMaterial({ color: '#1b8fd6', roughness: 0.4 })
  const S = 3.5
  let x = 0
  for (const ch of ['A', ' ', 'T', 'À', 'I']) {
    if (ch === ' ') { x += 0.2; continue }
    const shapes = glyphShapes(ch)
    const ex = (o) => {
      const g = new THREE.ExtrudeGeometry(shapes, { curveSegments: 10, bevelSegments: 3, ...o })
      g.scale(S, S, S)
      return g
    }
    const L = new THREE.Group()
    const face = new THREE.Mesh(ex({ depth: 0.02, bevelSize: 0.004, bevelThickness: 0.012 }), red)
    const rim = new THREE.Mesh(ex({ depth: 0.02, bevelSize: 0.026, bevelThickness: 0.012 }), white)
    const body = new THREE.Mesh(ex({ depth: 0.12, bevelSize: 0.03, bevelThickness: 0.016 }), blue)
    face.position.z = 0.16
    rim.position.z = 0.06
    body.position.set(0.05, -0.06, -0.48)
    L.add(face, rim, body)
    L.children.forEach((m) => (m.castShadow = m.receiveShadow = true))
    L.position.x = x * S
    L.userData.x = x * S
    root.add(L)
    x += glyphs[ch].w + 0.035
  }
  const W = x * S
  root.children.forEach((l) => { l.position.x -= W / 2; l.userData.x = l.position.x })
  root.userData.width = W
  return root
}

export function createFood({ lite = false } = {}) {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60)
  camera.position.set(0, 1.5, 11)

  scene.add(new THREE.HemisphereLight('#fff6dc', '#d98a1c', 0.75))
  const key = new THREE.DirectionalLight('#fff0d2', 2.1)
  key.position.set(-3.5, 6.5, 6)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -4, near: 1, far: 20 })
  key.shadow.bias = -0.0006
  key.shadow.normalBias = 0.02
  scene.add(key)
  const fill = new THREE.DirectionalLight('#ffcf90', 0.35)
  fill.position.set(5, 1, 4)
  scene.add(fill)

  const letters = makeLetters()
  scene.add(letters)

  const holder = new THREE.Group()
  const { group, lid } = openLoaf({ lite })
  const layers = makeFillings()
  layers.forEach((l) => group.add(l))
  holder.add(group)
  scene.add(holder)

  const look = new THREE.Vector3()
  let W = 10, H = 6, portrait = false, squat = 0

  return {
    scene,
    camera,
    resize(w, h) {
      camera.aspect = w / h
      portrait = w / h < 0.85
      H = 2 * 11 * Math.tan((15 * Math.PI) / 180)
      W = H * camera.aspect
      squat = portrait ? clamp((w / h - 0.47) / 0.1) * (w < 600 ? 1 : 0) : 0 // điện thoại thấp: dồn cảnh lên trên, chừa chỗ cho chữ
      camera.updateProjectionMatrix()
    },
    /**
     * intro: 0..1 lúc vừa mở trang
     * hero : 0..1 cuộn qua màn hình đầu
     * build: 0..1 cuộn qua phần kẹp bánh
     */
    update({ time, intro, hero, build, px, py }) {
      // chữ nổi
      const fit = Math.min(1.12, (W * (portrait ? 0.92 : 0.54)) / letters.userData.width)
      letters.scale.setScalar(fit)
      letters.visible = hero < 0.98
      letters.position.set(0, (portrait ? 1.32 + squat * 0.22 : 0.02) + hero * 3.2, -1.1 - hero * 2)
      letters.rotation.set(-py * 0.05 - hero * 0.5, px * 0.12, 0)
      letters.children.forEach((l, i) => {
        const k = clamp(intro * 2.1 - i * 0.16)
        l.position.y = (1 - outBack(k)) * 5
        l.rotation.x = (1 - k) * -1.2
        l.visible = k > 0
      })

      // ổ bánh
      const land = clamp(intro * 2 - 0.85)
      const e = land >= 1 ? 1 : outBack(land)
      const openWide = smooth(0.0, 0.12, build) * (1 - smooth(0.86, 0.97, build))
      const heroScale = portrait ? Math.min(0.8, (W * (0.95 - squat * 0.16)) / 5) : Math.min(0.96, (W * 0.46) / 5)
      const buildScale = portrait ? (W * 0.94) / 5 : Math.min(1.02, (W * 0.53) / 5)
      const k = smooth(0, 1, hero)
      const s = lerp(heroScale, buildScale, k)
      holder.scale.setScalar(s)
      holder.position.set(
        lerp(0, portrait ? 0 : W * 0.2, k),
        lerp(portrait ? squat * 0.62 : -0.95, portrait ? 0.95 : -0.1, k) + (1 - e) * 6,
        lerp(1.3, 0, k)
      )
      const idle = Math.sin(time * 0.9)
      holder.position.y += idle * 0.035
      const finale = smooth(0.9, 1, build)
      holder.rotation.set(
        0.3 + lerp(0, 0.16, k) - py * 0.08 + openWide * 0.08,
        lerp(-0.2, -0.32, k) + px * 0.28 + Math.sin(time * 0.5) * 0.04 + finale * 0.5 + (1 - e) * 2.4,
        lerp(portrait ? 0.2 : 0.1, 0.05, k) + idle * 0.008
      )
      lid.rotation.x = -lerp(0.56, 1.35, openWide)

      // nhân: bay ra hết ở đoạn đầu rồi lần lượt rơi vào
      const out = 1 - smooth(0.0, 0.13, build)
      const marks = [0.14, 0.2, 0.36, 0.52, 0.68]
      layers.forEach((l, i) => {
        const back = clamp((build - marks[i]) / 0.13)
        dropLayer(l, build < 0.135 ? out : back)
      })

      look.set(0, 0.1, 0)
      camera.position.set(px * 0.35, 1.5 + py * 0.2, 11)
      camera.lookAt(look)
    }
  }
}
