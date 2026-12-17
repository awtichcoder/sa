import * as THREE from 'three'
import { smallLoaf } from './loaf.js'
import { person, walk } from './people.js'
import { bake } from './bake.js'
import { rng, mat, mesh, canvasTexture, clamp, lerp, smooth, track } from './util.js'

/*
 * Cảnh 2: con đường trong câu chuyện "Mai trả cũng được".
 * s chạy từ 0 đến 6, mỗi đơn vị là một đoạn truyện:
 *   0 đêm, tủ kính sáng đèn   1 đứa nhỏ ghé qua   2 cuốn sổ, mười bảy ổ
 *   3 xé trang giấy           4 nhiều năm sau     5 đứa nhỏ khác
 */

const DISPLAY = '900 {s}px Phudu, Impact, sans-serif'
const font = (s) => DISPLAY.replace('{s}', s)

function outlined(g, text, x, y, size, fill = '#d21f17', edge = '#fff', drop = '#1b8fd6') {
  g.font = font(size)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineJoin = 'round'
  g.lineWidth = size * 0.17
  g.strokeStyle = drop
  g.strokeText(text, x + size * 0.05, y + size * 0.06)
  g.strokeStyle = edge
  g.strokeText(text, x, y)
  g.fillStyle = fill
  g.fillText(text, x, y)
}
function burst(g, w, h, a = '#ffd91a', b = '#ffc400') {
  g.fillStyle = a
  g.fillRect(0, 0, w, h)
  g.fillStyle = b
  const R = w + h
  for (let i = 0; i < 18; i++) {
    const t = (i / 18) * 6.283
    g.beginPath()
    g.moveTo(w / 2, h / 2)
    g.lineTo(w / 2 + Math.cos(t) * R, h / 2 + Math.sin(t) * R)
    g.lineTo(w / 2 + Math.cos(t + 0.175) * R, h / 2 + Math.sin(t + 0.175) * R)
    g.fill()
  }
}

/* ---------- xe bánh mì ---------- */
function makeCart(style) {
  const isNew = style === 'new'
  const g = new THREE.Group()
  const steel = mat(isNew ? '#d5dade' : '#9fb3ad', { metalness: 0.75, roughness: 0.32 })
  const panel = isNew ? null : mat('#4f9e97', { roughness: 0.65 })
  const W = 1.9, D = 0.72

  const front = canvasTexture(1024, 440, (c, w, h) => {
    if (isNew) {
      burst(c, w, h)
      outlined(c, 'A TÀI', w * 0.5, h * 0.4, 230)
      c.font = font(78)
      c.fillStyle = '#d21f17'
      c.fillText('BÁNH MÌ, XÔI THẬP CẨM', w / 2, h * 0.83)
    } else {
      c.fillStyle = '#4f9e97'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#f3e3b0'
      c.lineWidth = 10
      c.strokeRect(34, 34, w - 68, h - 68)
      c.font = font(170)
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = '#f3e3b0'
      c.fillText('BÁNH MÌ', w / 2, h / 2 + 8)
      const r = rng(8)
      for (let i = 0; i < 60; i++) {
        c.fillStyle = `rgba(120,70,40,${r() * 0.28})`
        c.fillRect(r() * w, r() > 0.5 ? r() * 40 : h - r() * 50, 4 + r() * 46, 3 + r() * 9)
      }
    }
  })
  const top = canvasTexture(1024, 150, (c, w, h) => {
    if (isNew) {
      burst(c, w, h)
      outlined(c, 'BÁNH MÌ - XÔI', w / 2, h * 0.54, 106)
    } else {
      c.fillStyle = '#b7402c'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#e9d9b2'
      for (let i = 0; i < 16; i += 2) c.fillRect((i * w) / 16, 0, w / 16, h)
    }
  })

  // thùng xe
  const side = isNew ? mat('#ffd21a') : panel
  g.add(mesh(new THREE.BoxGeometry(W, 0.6, D), [side, side, steel, steel, new THREE.MeshStandardMaterial({ map: front, roughness: 0.55 }), side], [0, 0.6, 0]))
  g.add(mesh(new THREE.BoxGeometry(W + 0.12, 0.05, D + 0.16), steel, [0, 0.93, 0]))
  for (const x of [-0.62, 0.62]) {
    for (const z of [-0.3, 0.3]) {
      const wheel = mesh(new THREE.TorusGeometry(0.13, 0.04, 10, 26), mat('#26211f'), [x, 0.17, z])
      g.add(wheel, mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 16), steel, [x, 0.17, z], [Math.PI / 2, 0, 0]))
    }
  }
  // khung tủ kính
  const H0 = 0.955, H1 = isNew ? 1.86 : 1.6
  for (const x of [-W / 2 + 0.03, W / 2 - 0.03]) for (const z of [-D / 2 + 0.03, D / 2 - 0.03]) g.add(mesh(new THREE.BoxGeometry(0.045, H1 - H0, 0.045), steel, [x, (H0 + H1) / 2, z]))
  g.add(mesh(new THREE.BoxGeometry(W, 0.04, D), steel, [0, H1, 0]))
  const glass = new THREE.MeshPhysicalMaterial({ color: '#dff2ff', transparent: true, opacity: 0.1, roughness: 0.05, depthWrite: false, envMapIntensity: 1.4 })
  const pane = mesh(new THREE.PlaneGeometry(W - 0.08, H1 - H0), glass, [0, (H0 + H1) / 2, D / 2 - 0.02], null, false)
  pane.receiveShadow = false
  g.add(pane)
  const signMat = new THREE.MeshStandardMaterial({ map: top, roughness: 0.6, emissive: '#ffffff', emissiveMap: top, emissiveIntensity: 0.12 })
  if (isNew) g.add(mesh(new THREE.BoxGeometry(W + 0.1, 0.28, D + 0.06), [side, side, side, side, signMat, side], [0, H1 + 0.16, 0]))
  else {
    const aw = mesh(new THREE.BoxGeometry(W + 0.3, 0.03, D + 0.5), new THREE.MeshStandardMaterial({ map: top, roughness: 0.85 }), [0, H1 + 0.17, 0.08], [0.22, 0, 0])
    g.add(aw)
  }
  // kệ và chồng bánh
  const shelfY = isNew ? [1.2, 1.5] : [1.24]
  shelfY.forEach((y) => g.add(mesh(new THREE.BoxGeometry(W - 0.1, 0.015, D * 0.62), steel, [0, y, -0.06])))
  const { geometry, material } = smallLoaf()
  const topShelf = shelfY[shelfY.length - 1]
  const spots = []
  const rows = isNew ? [8, 7] : [7, 6]
  rows.forEach((n, r) => { for (let i = 0; i < n; i++) spots.push([(-(n - 1) / 2 + i) * 0.195 - (isNew ? 0.14 : 0), topShelf + 0.085 + r * 0.115, -0.04]) })
  const pile = new THREE.InstancedMesh(geometry, material, spots.length)
  const dummy = new THREE.Object3D(), rr = rng(5)
  spots.forEach((p, i) => {
    dummy.position.set(...p)
    dummy.rotation.set(0, Math.PI / 2 + (rr() - 0.5) * 0.24, 0)
    dummy.scale.set(0.46, 0.46, 0.5)
    dummy.updateMatrix()
    pile.setMatrixAt(i, dummy.matrix)
  })
  pile.castShadow = true
  g.add(pile)
  // khay nhân
  const trays = ['#f2c14e', '#f4ece0', '#5aa63a', '#ee8f7a', '#e9822a', '#b85c24']
  const heap = (x, y, z, w, c, sd) => {
    g.add(mesh(new THREE.BoxGeometry(w, 0.06, 0.24), steel, [x, y + 0.03, z]))
    const s = new THREE.SphereGeometry(1, 22, 12, 0, 6.283, 0, Math.PI / 2)
    const p = s.attributes.position, r = rng(sd)
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + r() * 0.1), p.getY(i) * (0.75 + r() * 0.45), p.getZ(i) * (1 + r() * 0.1))
    s.computeVertexNormals()
    const m = mesh(s, mat(c, { flatShading: true }), [x, y + 0.055, z])
    m.scale.set(w * 0.43, 0.07, 0.1)
    g.add(m)
  }
  const n = isNew ? 6 : 5
  for (let i = 0; i < n; i++) heap((-(n - 1) / 2 + i) * 0.3, H0, 0.1, 0.27, trays[i], i + 2)
  if (isNew) for (let i = 0; i < 4; i++) heap((-1.5 + i) * 0.42, 1.21, 0.0, 0.37, ['#5aa63a', '#f2dcb8', '#f5c23c', '#efe0d0'][i], i + 12)

  // đèn
  const glowMat = new THREE.MeshBasicMaterial({ color: '#fff0b8' })
  if (isNew) g.add(mesh(new THREE.BoxGeometry(W - 0.2, 0.025, 0.04), glowMat, [0, H1 - 0.04, D / 2 - 0.1], null, false))
  else {
    g.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14), mat('#222'), [0, H1 - 0.06, 0.14], null, false))
    g.add(mesh(new THREE.SphereGeometry(0.05, 16, 12), glowMat, [0, H1 - 0.15, 0.14], null, false))
  }
  const light = new THREE.PointLight('#ffc66b', 5, 6, 1.6)
  light.position.set(0, H1 - 0.14, 0.2)
  const spill = new THREE.PointLight('#ffbf66', 5, 8, 1.5)
  spill.position.set(0.2, 1.45, 1.0)
  g.add(light, spill)
  const lucky = isNew ? cat([0.76, topShelf + 0.01, 0.05]) : null
  if (lucky) g.add(lucky)
  bake(g, [lucky])
  g.userData = { light, spill, glowMat }
  return g
}

function cat(pos) {
  // mèo thần tài trên kệ, như ở xe thật
  const g = new THREE.Group()
  g.position.set(...pos)
  const w = mat('#fff3dc'), red = mat('#d8281e'), gold = mat('#f2b632', { metalness: 0.5, roughness: 0.35 })
  const b = mesh(new THREE.SphereGeometry(0.085, 18, 14), w, [0, 0.08, 0])
  b.scale.set(1, 1.1, 0.9)
  g.add(b, mesh(new THREE.SphereGeometry(0.07, 18, 14), w, [0, 0.2, 0.01]))
  for (const s of [-1, 1]) {
    g.add(mesh(new THREE.ConeGeometry(0.025, 0.05, 8), w, [s * 0.042, 0.268, 0]))
    g.add(mesh(new THREE.SphereGeometry(0.009, 8, 6), mat('#2a1408'), [s * 0.025, 0.21, 0.076], null, false))
  }
  const paw = new THREE.Group()
  paw.position.set(-0.075, 0.12, 0.02)
  paw.add(mesh(new THREE.CapsuleGeometry(0.022, 0.09, 4, 10), w, [0, 0.06, 0]))
  g.add(paw, mesh(new THREE.TorusGeometry(0.055, 0.011, 8, 20), red, [0, 0.145, 0.01], [Math.PI / 2, 0, 0]), mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 18), gold, [0.02, 0.085, 0.086], [Math.PI / 2, 0, 0]))
  bake(g, [paw])
  g.userData.paw = paw
  g.name = 'cat'
  return g
}

/* ---------- phố ---------- */
function makeStreet() {
  const g = new THREE.Group(), r = rng(77), glow = []
  const tiles = canvasTexture(512, 512, (c, w, h) => {
    c.fillStyle = '#a79a8e'
    c.fillRect(0, 0, w, h)
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const v = 150 + r() * 34
      c.fillStyle = `rgb(${v + 16},${v},${v - 12})`
      c.fillRect(x * 64 + 2 + ((y % 2) * 32), y * 64 + 2, 60, 60)
      c.fillRect(x * 64 + 2 + ((y % 2) * 32) - 512, y * 64 + 2, 60, 60)
    }
  }, { repeat: [9, 2.6] })
  const walkway = mesh(new THREE.PlaneGeometry(34, 8), new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.92 }), [0, 0, -1.2], [-Math.PI / 2, 0, 0], false)
  g.add(walkway)
  g.add(mesh(new THREE.BoxGeometry(34, 0.16, 0.22), mat('#cfc6ba'), [0, -0.07, 2.9], null, false))
  g.add(mesh(new THREE.PlaneGeometry(60, 14), mat('#4b4a52', { roughness: 0.95 }), [0, -0.14, 9.9], [-Math.PI / 2, 0, 0], false))

  // dãy nhà phố
  const walls = ['#e9c98e', '#8fb8b4', '#e5a583', '#f0dfb6', '#b9c69a', '#d98d7a', '#9fb4cf', '#eed08a', '#d6c3b0']
  let x = -13.5
  for (let i = 0; x < 13.5; i++) {
    const w = 2.1 + r() * 1.1, fl = 1 + Math.floor(r() * 3), h = 1.5 + fl * 1.35
    const lit = []
    const draw = (em) => (c, cw, ch) => {
      c.fillStyle = em ? '#000' : walls[i % walls.length]
      c.fillRect(0, 0, cw, ch)
      const fh = ch / (fl + 1)
      for (let f = 0; f <= fl; f++) {
        const y = ch - (f + 1) * fh
        if (!em) {
          c.fillStyle = 'rgba(255,255,255,.35)'
          c.fillRect(0, y, cw, 7)
          c.fillStyle = 'rgba(70,40,20,.13)'
          c.fillRect(0, y + 7, cw, 9)
        }
        if (f === 0) {
          if (!em) {
            c.fillStyle = ['#3f7f86', '#8a5a3a', '#5d7d58', '#8c8f95'][i % 4]
            c.fillRect(cw * 0.12, y + fh * 0.2, cw * 0.76, fh * 0.8)
            c.strokeStyle = 'rgba(0,0,0,.2)'
            c.lineWidth = 3
            for (let k = 0; k < 13; k++) {
              c.beginPath()
              c.moveTo(cw * (0.12 + k * 0.0633), y + fh * 0.2)
              c.lineTo(cw * (0.12 + k * 0.0633), ch)
              c.stroke()
            }
          }
        } else for (const k of [0.16, 0.56]) {
          const key = f + '-' + k
          if (lit[key] === undefined) lit[key] = r() > 0.72
          c.fillStyle = em ? (lit[key] ? '#ffc56a' : '#000') : '#51697a'
          c.fillRect(cw * k, y + fh * 0.26, cw * 0.28, fh * 0.48)
          if (!em) {
            c.strokeStyle = 'rgba(255,255,255,.75)'
            c.lineWidth = 6
            c.strokeRect(cw * k, y + fh * 0.26, cw * 0.28, fh * 0.48)
            c.beginPath()
            c.moveTo(cw * (k + 0.14), y + fh * 0.26)
            c.lineTo(cw * (k + 0.14), y + fh * 0.74)
            c.stroke()
          }
        }
      }
    }
    const m = new THREE.MeshStandardMaterial({ map: canvasTexture(384, Math.round((384 * h) / w), draw(false)), emissiveMap: canvasTexture(384, Math.round((384 * h) / w), draw(true)), emissive: '#ffffff', roughness: 0.9 })
    glow.push(m)
    const plain = mat(walls[i % walls.length])
    const hz = -5.6 - r() * 0.25
    g.add(mesh(new THREE.BoxGeometry(w - 0.04, h, 2), plain, [x + w / 2, h / 2, hz], null, false))
    g.add(mesh(new THREE.PlaneGeometry(w - 0.04, h), m, [x + w / 2, h / 2, hz + 1.005], null, false))
    const aw = mesh(new THREE.BoxGeometry(w * 0.9, 0.04, 0.8), mat(['#c8452f', '#2f7d8c', '#e0a52b', '#4d8a4b'][Math.floor(r() * 4)]), [x + w / 2, h / (fl + 1) + 0.02, -4.2], [0.25, 0, 0])
    g.add(aw)
    x += w
  }
  // cây
  for (const [tx, tz, s] of [[-4.3, -2.6, 1], [5.6, -2.9, 1.15], [-10.5, -2.8, 1.1], [11, -2.5, 0.95]]) {
    const t = new THREE.Group()
    t.add(mesh(new THREE.CylinderGeometry(0.1, 0.17, 2.4, 10), mat('#6b4a33'), [0, 1.2, 0]))
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283, d = i < 6 ? 0.75 : 0.25
      const b = mesh(new THREE.IcosahedronGeometry(0.62 + r() * 0.26, 2), mat(['#3f8a3b', '#4f9c41', '#357a38'][i % 3], { flatShading: true }), [Math.cos(a) * d, 2.65 + r() * 0.75 + (i > 5 ? 0.45 : 0), Math.sin(a) * d * 0.8])
      t.add(b)
    }
    t.position.set(tx, 0, tz)
    t.scale.setScalar(s)
    g.add(t)
  }
  // cột điện và dây
  const pole = mat('#8d8a85')
  for (const px of [-7.2, 2.9, 13]) {
    g.add(mesh(new THREE.CylinderGeometry(0.08, 0.12, 5.4, 10), pole, [px, 2.7, -2.1]))
    g.add(mesh(new THREE.BoxGeometry(1.2, 0.07, 0.07), pole, [px, 4.95, -2.1]))
  }
  for (const [a, b] of [[-7.2, 2.9], [2.9, 13], [-17, -7.2]]) for (let k = 0; k < 4; k++) {
    const o = (k - 1.5) * 0.3
    const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(a + o, 5, -2.1), new THREE.Vector3((a + b) / 2 + o, 4.35 - k * 0.07, -2.1), new THREE.Vector3(b + o, 5, -2.1))
    g.add(mesh(new THREE.TubeGeometry(c, 18, 0.012, 4), mat('#2b2a30'), null, null, false))
  }
  return { group: bake(g), glow }
}

function stool(color) {
  const g = new THREE.Group()
  g.add(mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.04, 20), mat(color, { roughness: 0.4 }), [0, 0.29, 0]))
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * 6.283 + 0.78
    g.add(mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.3, 8), mat(color, { roughness: 0.4 }), [Math.cos(a) * 0.14, 0.14, Math.sin(a) * 0.14], [Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12]))
  }
  return g
}

export function createStreet({ lite = false } = {}) {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 120)
  scene.fog = new THREE.Fog('#2a2a5e', 13, 42)

  const sky = new THREE.Mesh(new THREE.SphereGeometry(70, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: 0 }, sunDir: { value: new THREE.Vector3(-0.35, 0.16, -1).normalize() } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 top, low, sunDir; uniform float sun;
      void main(){ vec3 n = normalize(d); float h = smoothstep(-.02,.62,n.y); vec3 c = mix(low, top, h);
        float s = max(dot(n, sunDir), 0.); c += sun * (vec3(1.,.72,.35)*pow(s,14.)*.45 + vec3(1.,.9,.6)*pow(s,420.)*1.2);
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }))
  scene.add(sky)

  const r = rng(3)
  const starPos = []
  for (let i = 0; i < 420; i++) {
    const a = r() * 6.283, y = 0.12 + r() * 0.85, q = Math.sqrt(1 - y * y)
    starPos.push(Math.cos(a) * q * 60, y * 60, Math.sin(a) * q * 60)
  }
  const starGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3))
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#fff3d0', size: 2.2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }))
  scene.add(stars)

  const hemi = new THREE.HemisphereLight('#8fa0ff', '#2c2233', 0.6)
  const sun = new THREE.DirectionalLight('#a9b8ff', 0.6)
  sun.position.set(-5, 7, 6)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(lite ? 1024 : 2048)
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -5, near: 1, far: 26 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.03
  scene.add(hemi, sun)

  const street = makeStreet()
  scene.add(street.group)

  // quầng sáng trên vỉa hè
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4.6), new THREE.MeshBasicMaterial({
    map: canvasTexture(256, 256, (c) => {
      const gr = c.createRadialGradient(128, 128, 0, 128, 128, 128)
      gr.addColorStop(0, 'rgba(255,190,90,.85)')
      gr.addColorStop(0.5, 'rgba(255,170,70,.25)')
      gr.addColorStop(1, 'rgba(255,160,60,0)')
      c.fillStyle = gr
      c.fillRect(0, 0, 256, 256)
    }),
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
  }))
  halo.rotation.x = -Math.PI / 2
  halo.position.set(0.2, 0.012, 0.9)
  scene.add(halo)

  const oldCart = makeCart('old'), newCart = makeCart('new')
  const past = new THREE.Group(), now = new THREE.Group()
  past.add(oldCart)
  now.add(newCart)
  scene.add(past, now)

  // ngày xưa
  const me = person({ h: 1.6, shirt: '#b04a6a', pants: '#2a2230', hairStyle: 'long', hat: 'nonla' })
  me.position.set(1.3, 0, 0.12)
  me.rotation.y = -0.25
  const tai = person({ h: 1.02, shirt: '#ffffff', pants: '#3a5f9a', glasses: '#59636e', seated: true })
  tai.position.set(2.0, 0, 0.42)
  tai.rotation.y = -0.3
  const s1 = stool('#e0382c')
  s1.position.set(2.0, 0, 0.42)
  const hocTro = person({ h: 1.08, shirt: '#ffffff', pants: '#24335f', scarf: '#d8281e', bag: '#2f6fb8', hairStyle: 'short' })
  past.add(me, tai, s1, hocTro)

  // bây giờ
  const taiLon = person({ h: 1.66, shirt: '#2763c9', pants: '#2b2f3a', glasses: '#17130f' })
  taiLon.position.set(1.3, 0, 0.12)
  taiLon.rotation.y = -0.45
  const meGia = person({ h: 1.48, shirt: '#b04a6a', pants: '#2a2230', hair: '#b9b4b0', hairStyle: 'bun', seated: true })
  meGia.position.set(2.05, 0, 0.38)
  meGia.rotation.y = -0.4
  const s2 = stool('#2a86cf')
  s2.position.set(2.05, 0, 0.38)
  const khach = person({ h: 1.66, shirt: '#4d8f57', pants: '#3d4a63', hat: 'helmet' })
  const beGai = person({ h: 1.0, shirt: '#ffffff', pants: '#24335f', skirt: '#24335f', hairStyle: 'tails', bag: '#e46a8a', scarf: '#d8281e' })
  now.add(taiLon, meGia, s2, khach, beGai)

  // đồ vật chuyền tay
  const { geometry, material } = smallLoaf()
  const gift = mesh(geometry, material)
  gift.scale.setScalar(0.42)
  scene.add(gift)
  const paperTex = canvasTexture(256, 340, (c, w, h) => {
    c.fillStyle = '#fffdf3'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#bcd3ee'
    c.lineWidth = 2
    for (let y = 34; y < h; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke() }
    c.strokeStyle = '#e88'
    c.beginPath(); c.moveTo(34, 0); c.lineTo(34, h); c.stroke()
    c.strokeStyle = '#2a3f9a'
    c.lineWidth = 5
    c.lineCap = 'round'
    for (let i = 0; i < 17; i++) {
      const grp = Math.floor(i / 5), k = i % 5
      const x0 = 56 + (grp % 2) * 96, y0 = 62 + Math.floor(grp / 2) * 96
      c.beginPath()
      if (k < 4) { c.moveTo(x0 + k * 15, y0); c.lineTo(x0 + k * 15 + 2, y0 + 48) } else { c.moveTo(x0 - 10, y0 + 38); c.lineTo(x0 + 58, y0 + 8) }
      c.stroke()
    }
  })
  const page = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.36, 8, 8), new THREE.MeshStandardMaterial({ map: paperTex, side: THREE.DoubleSide, roughness: 0.9 }))
  page.castShadow = true
  const book = mesh(new THREE.BoxGeometry(0.34, 0.03, 0.4), mat('#2d6cb5'))
  book.position.set(1.9, 0.5, 0.8)
  book.rotation.set(0.5, -0.3, 0)
  past.add(book)
  scene.add(page)
  const bills = new THREE.Group()
  ;['#e8d27c', '#d9a24d', '#b4c98a'].forEach((c, i) => bills.add(mesh(new THREE.BoxGeometry(0.2, 0.005, 0.1), mat(c), [i * 0.02, i * 0.008, i * 0.015], [0, i * 0.3, 0])))
  scene.add(bills)

  // mười bảy ổ
  const debt = []
  for (let i = 0; i < 17; i++) {
    const m = mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: '#ff9a3c', emissiveIntensity: 0.12 }))
    const row = i < 9 ? 0 : 1, n = row ? 8 : 9, k = row ? i - 9 : i
    const a = Math.PI * (0.86 - (k / (n - 1)) * 0.72)
    const R = row ? 1.5 : 2.05
    m.userData = { x: 0.35 + Math.cos(a) * R, y: 1.5 + Math.sin(a) * R * 0.72, a, r: r(), q: r() }
    scene.add(m)
    debt.push(m)
  }

  const col = new THREE.Color(), hexTrack = (keys, s, out) => {
    for (let i = 1; i < keys.length; i++) if (s <= keys[i][0] || i === keys.length - 1) {
      out.set(keys[i - 1][1]).lerp(col.set(keys[i][1]), smooth(keys[i - 1][0], keys[i][0], s))
      return out
    }
  }
  const TOP = [[0, '#0b1238'], [2.8, '#131c50'], [3.9, '#2b3f86'], [4.4, '#4d80bf'], [5.2, '#4fa9e2'], [6, '#49b3ee']]
  const LOW = [[0, '#33306a'], [2.8, '#54406f'], [3.9, '#e58a6a'], [4.4, '#ffc08a'], [5.2, '#ffe0a4'], [6, '#d3edfa']]
  const CAM = [
    [0, [0.9, 1.75, 9.2, 0.6, 1.25, 0]],
    [0.75, [1.7, 1.45, 7.0, 0.72, 1.0, 0]],
    [1.35, [-1.7, 1.3, 5.6, 0.1, 0.9, 0.2]],
    [1.8, [-1.5, 1.2, 4.9, 0.1, 0.88, 0.3]],
    [2.5, [1.2, 1.5, 8.2, 0.5, 1.72, 0]],
    [3.2, [2.3, 1.35, 6.0, 0.95, 0.95, 0.1]],
    [3.55, [2.0, 1.35, 6.2, 0.85, 1.1, 0.1]],
    [3.96, [0.6, 1.5, 7.0, 0.3, 6.4, -4]],
    [4.1, [0.2, 1.5, 7.2, 0.2, 5.6, -4]],
    [4.5, [-0.2, 1.45, 7.0, 0.4, 1.02, 0]],
    [4.95, [-0.3, 1.4, 6.6, 0.4, 0.98, 0]],
    [5.5, [-0.6, 1.25, 6.0, 0.25, 0.9, 0.3]],
    [6, [0.4, 2.0, 9.6, 0.5, 1.45, 0]]
  ]
  const PHONE_X = [[0, 0.1], [0.9, 0.1], [1.4, 0.3], [1.9, 0.3], [2.5, 0.2], [3.4, 0.1], [4.3, -0.3], [5.6, -0.12], [6, -0.1]]
  const look = new THREE.Vector3()
  let portrait = false, vw = 1, vh = 1
  const arc = (m, a, b, t, lift) => m.position.set(lerp(a[0], b[0], t), lerp(a[1], b[1], t) + Math.sin(t * Math.PI) * lift, lerp(a[2], b[2], t))

  return {
    scene,
    camera,
    resize(w, h) {
      vw = w
      vh = h
      camera.aspect = w / h
      portrait = w / h < 0.85
      // đẩy cảnh lệch khỏi cột chữ
      if (portrait) camera.setViewOffset(w, h, 0, h * (w > 600 ? 0.12 : 0.17), w, h)
      else camera.setViewOffset(w, h, -w * 0.19, 0, w, h)
      camera.updateProjectionMatrix()
    },
    update({ s, time, px, py }) {
      const isNow = s >= 4.02
      past.visible = !isNow
      now.visible = isNow

      hexTrack(TOP, s, sky.material.uniforms.top.value)
      hexTrack(LOW, s, sky.material.uniforms.low.value)
      scene.fog.color.copy(sky.material.uniforms.low.value)
      const day = smooth(3.7, 5.1, s)
      sky.material.uniforms.sun.value = smooth(3.5, 4.4, s) * (1 - day * 0.35)
      stars.material.opacity = 1 - smooth(3.1, 4.1, s)
      hemi.intensity = lerp(0.42, 1.7, day)
      hemi.color.set('#7f8fe8').lerp(col.set('#e6f3ff'), day)
      hemi.groundColor.set('#2c2233').lerp(col.set('#c79b6a'), day)
      sun.intensity = lerp(0.4, 2.5, day)
      sun.color.set('#9fb0ff').lerp(col.set('#ffe2ae'), day)
      const night = 1 - day
      street.glow.forEach((m) => (m.emissiveIntensity = night * 1.3))
      const on = smooth(-0.15, 0.25, s)
      for (const c of [oldCart, newCart]) {
        c.userData.light.intensity = lerp(1.6, 5, night) * on
        c.userData.spill.intensity = lerp(0.3, 6.5, night) * on
      }
      halo.material.opacity = night * 0.6 * on

      // đoạn 1: đứa nhỏ ghé qua
      const inX = smooth(0.85, 1.22, s), outX = smooth(1.78, 2.15, s)
      hocTro.position.x = lerp(-5.2, -0.55, inX) + outX * -5
      hocTro.position.z = 1.15
      hocTro.rotation.y = lerp(Math.PI / 2, Math.PI * 0.78, smooth(1.1, 1.25, s)) - outX * 2.4
      walk(hocTro, hocTro.position.x * 6, inX < 1 && inX > 0 ? 1 : outX > 0 && outX < 1 ? 1 : 0)
      hocTro.visible = s > 0.5 && s < 2.3
      const give = smooth(1.36, 1.62, s)
      hocTro.userData.arms.forEach((a) => (a.rotation.x = Math.max(give, 0) * -1.25 * (outX > 0 ? 1 : 1) + (give ? 0 : a.rotation.x)))
      me.userData.arms[0].rotation.x = -1.25 * smooth(1.22, 1.36, s) * (1 - smooth(1.6, 1.8, s))
      me.userData.arms[1].rotation.x = -0.5 + Math.sin(time * 2.2) * 0.06
      me.rotation.y = lerp(-0.25, -0.95, smooth(1.1, 1.3, s)) + smooth(2.9, 3.1, s) * 1.3
      me.userData.head.rotation.z = Math.sin(time * 1.3) * 0.03
      tai.userData.arms.forEach((a) => (a.rotation.x = -0.95))
      tai.userData.head.rotation.x = lerp(0.3, -0.12, smooth(2.6, 3.0, s))
      tai.userData.head.rotation.y = lerp(0, -0.5, smooth(2.9, 3.1, s))

      // đoạn 5
      const gi = smooth(4.95, 5.28, s)
      beGai.position.set(lerp(-5.4, -0.9, gi), beGai.position.y, 1.15)
      beGai.rotation.y = lerp(Math.PI / 2, Math.PI * 0.78, smooth(5.2, 5.32, s))
      walk(beGai, beGai.position.x * 6, gi > 0 && gi < 1 ? 1 : 0)
      const give2 = smooth(5.42, 5.68, s)
      if (give2) beGai.userData.arms.forEach((a) => (a.rotation.x = -1.25 * give2))
      beGai.visible = s > 4.9
      const ko = smooth(4.82, 5.2, s)
      khach.position.set(-1.0 - ko * 6, 0, 1.12)
      khach.rotation.y = Math.PI * 0.78 - smooth(4.78, 4.9, s) * 2.3 * 1.0
      walk(khach, khach.position.x * 5, ko > 0 && ko < 1 ? 1 : 0)
      khach.visible = s < 5.25
      const pay = smooth(4.42, 4.68, s)
      if (ko === 0) khach.userData.arms[1].rotation.x = -1.3 * smooth(4.3, 4.42, s) * (1 - smooth(4.68, 4.78, s))
      taiLon.userData.arms[0].rotation.x = -1.25 * Math.max(smooth(4.5, 4.62, s) * (1 - smooth(4.74, 4.86, s)), smooth(5.3, 5.42, s) * (1 - smooth(5.68, 5.8, s)))
      taiLon.userData.arms[1].rotation.x = -0.45 + Math.sin(time * 2) * 0.05
      taiLon.rotation.y = -0.85
      meGia.userData.arms.forEach((a) => (a.rotation.x = -0.75))
      meGia.userData.head.rotation.z = Math.sin(time * 1.1) * 0.05
      const c = newCart.getObjectByName('cat')
      c.userData.paw.rotation.x = Math.sin(time * 3.4) * 0.5

      // ổ bánh được đưa
      const from = [1.02, 1.0, 0.62], to = [-0.28, 0.72, 0.9]
      gift.visible = (s > 1.24 && s < 2.2) || (s > 5.32)
      if (s < 3) {
        arc(gift, from, to, give, 0.35)
        if (outX > 0) gift.position.x += outX * -5.1
      } else arc(gift, from, [-0.62, 0.7, 0.92], give2, 0.35)
      const gg = s < 3 ? give : give2
      gift.rotation.set(0, 0.6 + gg * 0.4, Math.sin(gg * Math.PI) * 0.35)

      bills.visible = s > 4.36 && s < 4.9
      arc(bills, [-0.7, 1.05, 0.8], [0.98, 1.02, 0.62], pay, 0.3)

      // mười bảy ổ xếp lên trời
      const rise = smooth(3.5, 4.02, s)
      debt.forEach((m, i) => {
        const t = clamp((s - 2.04 - i * 0.034) / 0.07)
        m.visible = t > 0 && s < 4.35
        if (!m.visible) return
        const d = m.userData, pop = t < 1 ? Math.sin(t * Math.PI * 0.65) * 1.12 : 1
        const up = rise * (4.5 + d.r * 3.2)
        m.position.set(d.x + (d.q - 0.5) * rise * 5, d.y + up + Math.sin(time * 1.1 + i) * 0.03, -0.35 - rise * 4)
        m.rotation.set(0.35, Math.sin(time * 0.7 + i * 2) * 0.15 + rise * d.r * 5, d.a - Math.PI / 2 + rise * d.q * 3)
        m.scale.setScalar(0.36 * pop * (1 - smooth(3.98, 4.32, s)))
        m.material.emissiveIntensity = 0.12 + rise * 1.1
      })

      // trang giấy bay từ cuốn sổ tới tay mẹ
      const fly = smooth(3.02, 3.42, s)
      page.visible = s > 2.55 && s < 3.95
      page.position.set(lerp(1.9, 1.15, fly) + Math.sin(fly * 9) * 0.1, lerp(0.56, 1.06, fly) + Math.sin(fly * Math.PI) * 0.62, lerp(0.84, 0.66, fly) + Math.sin(fly * Math.PI) * 0.35)
      page.rotation.set(lerp(-1.1, -0.35, fly) + Math.sin(fly * 12) * 0.3 * (1 - fly), lerp(-0.3, 0.2, fly), Math.sin(fly * 10) * 0.4 * (1 - fly))

      const k = [...track(CAM, s)]
      const far = portrait ? 1.74 : Math.max(1, 1.72 / (vw / vh))
      const dx = portrait ? track(PHONE_X, s) : 0 // màn hình dọc hẹp hơn: dời máy quay để không cắt mất người
      k[0] += dx
      k[3] += dx
      look.set(k[3], k[4], k[5])
      camera.position.set(lerp(k[3], k[0], far) + px * 0.25, lerp(k[4], k[1], portrait ? 1.1 : 1) + py * 0.12, lerp(k[5], k[2], far))
      camera.lookAt(look)
      sky.position.copy(camera.position)
      stars.position.copy(camera.position)
    }
  }
}
