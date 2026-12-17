import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { createFood } from './food.js'
import { createStreet } from './street.js'
import { clamp } from './util.js'

/* Một canvas cố định, hai cảnh. Vị trí cuộn quyết định cảnh nào vẽ và vẽ tới đâu. */

const $ = (s) => document.querySelector(s)
const narrow = matchMedia('(max-width: 860px), (max-aspect-ratio: 17/20)') // trùng với mốc trong styles.css
const still = matchMedia('(prefers-reduced-motion: reduce)').matches

export async function initStage() {
  const canvas = $('#stage'), bar = $('.bar')
  const hero = $('#hero'), build = $('#build'), story = $('#chuyen')
  const steps = [...document.querySelectorAll('.steps li')], pages = [...document.querySelectorAll('.page')]

  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  } catch {
    document.body.classList.add('flat')
    addEventListener('scroll', () => bar.classList.toggle('solid', scrollY > 40), { passive: true })
    return
  }
  const phone = matchMedia('(pointer: coarse)').matches
  let ratio = Math.min(devicePixelRatio, phone ? 1.6 : 1.75)
  renderer.setPixelRatio(ratio)
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap

  const pm = new THREE.PMREMGenerator(renderer)
  const env = pm.fromScene(new RoomEnvironment(), 0.04).texture
  pm.dispose()

  const food = createFood({ lite: phone })
  food.scene.environment = env
  food.scene.environmentIntensity = 0.3
  let street = null

  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight
    renderer.setSize(w, h, false)
    food.resize(w, h)
    street?.resize(w, h)
    dirty = true
  }
  let dirty = true
  addEventListener('resize', size)

  const mouse = { x: 0, y: 0 }, m = { x: 0, y: 0 }
  if (!still) addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return
    mouse.x = (e.clientX / innerWidth) * 2 - 1
    mouse.y = (e.clientY / innerHeight) * 2 - 1
  }, { passive: true })

  // tiến độ cuộn, được làm mượt
  const want = { hero: 0, build: 0, story: 0 }, cur = { hero: 0, build: 0, story: 0 }
  let scene = 'food', first = true
  const measure = () => {
    const vh = innerHeight
    want.hero = clamp(scrollY / hero.offsetHeight)
    const b = build.getBoundingClientRect()
    want.build = clamp(-b.top / (b.height - vh))
    const s = story.getBoundingClientRect()
    want.story = clamp(-s.top / (s.height - vh)) * 6
    scene = b.bottom > 0 ? 'food' : s.top < vh && s.bottom > 0 ? 'street' : null
    const overStage = b.bottom > 60 || (s.top < 60 && s.bottom > 60 && want.story < 4)
    bar.classList.toggle('solid', !overStage)
    bar.classList.toggle('night', s.top < 60 && s.bottom > 60 && want.story < 4)
    dirty = true
    if (!street && street !== false && s.top < vh * 4) buildStreet()
  }
  addEventListener('scroll', measure, { passive: true })

  let shownStep = -1
  const MARKS = [0, 0.2, 0.36, 0.52, 0.68, 0.86]
  function copy() {
    let i = 0
    MARKS.forEach((v, k) => { if (cur.build >= v) i = k })
    if (i !== shownStep) {
      steps.forEach((el, k) => el.classList.toggle('on', k === i))
      shownStep = i
    }
    pages.forEach((el, k) => {
      const a = k === 0 ? 1 : clamp((cur.story - k - 0.04) / 0.1)
      const z = k === pages.length - 1 ? 1 : clamp((k + 1 - cur.story - 0.02) / 0.1)
      const o = Math.min(a, z)
      el.style.opacity = o
      el.style.visibility = o > 0.01 ? 'visible' : 'hidden'
      const base = !narrow.matches ? '-50%' : '0%'
      el.style.transform = `translateY(${base}) translateY(${(1 - a) * 26}px) rotate(${(k % 2 ? 1 : -1) * 0.9 + (1 - z) * -7}deg)`
    })
  }

  function buildStreet() {
    street = false
    document.fonts.load('900 100px Phudu', 'BÁNH MÌ XÔI THẬP CẨM TÀI').catch(() => {}).then(async () => {
      const s = createStreet({ lite: phone })
      s.scene.environment = env
      s.scene.environmentIntensity = 0.12
      s.resize(canvas.clientWidth, canvas.clientHeight)
      s.update({ s: 0, time: 0, px: 0, py: 0 })
      await renderer.compileAsync(s.scene, s.camera).catch(() => {})
      street = s
      dirty = true
    })
  }

  size()
  measure()
  Object.assign(cur, want)
  copy()

  // Máy yếu: khung hình chậm kéo dài thì giảm độ nét dần, cuối cùng tắt bóng đổ
  let slow = 0, seen = 0
  const tune = (ms) => {
    if (still || ms > 1500) return // vừa quay lại từ tab khác
    slow += Math.min(ms, 250)
    if (++seen < 45 && slow < 2500) return
    const avg = slow / seen
    slow = seen = 0
    if (avg < 24) return
    if (ratio > 1) {
      ratio = Math.max(1, ratio - 0.3)
      renderer.setPixelRatio(ratio)
      size()
    } else if (renderer.shadowMap.enabled) {
      renderer.shadowMap.enabled = false
      for (const s of [food, street]) s?.scene.traverse((o) => [o.material].flat().forEach((x) => x && (x.needsUpdate = true)))
    }
  }

  // Điện thoại: không ai chạm vài giây thì vẽ nửa số khung hình cho đỡ nóng máy
  let active = performance.now(), odd = false
  for (const e of ['scroll', 'touchstart', 'pointermove']) addEventListener(e, () => (active = performance.now()), { passive: true })

  let t0 = 0, last = 0, clock = 0
  const frame = (now) => {
    requestAnimationFrame(frame)
    const resting = phone && now - active > 4000
    if (resting && (odd = !odd)) return
    const ms = now - last, dt = Math.min(0.05, ms / 1000)
    last = now
    if (!resting && scene && now - t0 > 3000) tune(ms)
    if (document.hidden || (still && !dirty)) return
    if (!t0) t0 = now
    clock += still ? 0 : dt
    const k = still || first ? 1 : 1 - Math.exp(-dt * 7)
    for (const n in cur) cur[n] += (want[n] - cur[n]) * k
    m.x += (mouse.x - m.x) * (1 - Math.exp(-dt * 4))
    m.y += (mouse.y - m.y) * (1 - Math.exp(-dt * 4))
    first = false
    copy()
    if (scene === 'food') {
      food.update({ time: clock, intro: still ? 1 : clamp((now - t0) / 1900), hero: cur.hero, build: cur.build, px: m.x, py: m.y })
      renderer.render(food.scene, food.camera)
    } else if (scene === 'street' && street) {
      street.update({ s: cur.story, time: clock, px: m.x, py: m.y })
      renderer.render(street.scene, street.camera)
    } else if (scene === 'street') renderer.clear()
    if (!document.body.classList.contains('ready')) document.body.classList.add('ready')
    dirty = false
  }
  requestAnimationFrame(frame)
  // dựng sẵn con đường khi máy rảnh để tới đoạn truyện không bị khựng
  setTimeout(() => (window.requestIdleCallback || setTimeout)(() => { if (street === null) buildStreet() }), 3500)
}
