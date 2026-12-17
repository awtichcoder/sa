/* Giờ bán, tính theo giờ Việt Nam dù khách mở trang ở đâu. Sửa giờ ở đây. */
const SHIFTS = [[6, 10], [16, 21]]

export function initHours() {
  const els = document.querySelectorAll('[data-open]')
  const tick = () => {
    const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date())
    const get = (t) => Number(p.find((x) => x.type === t).value)
    const now = get('hour') + get('minute') / 60
    const cur = SHIFTS.find(([a, b]) => now >= a && now < b)
    const next = SHIFTS.find(([a]) => now < a)
    const text = cur ? `Đang bán, tới ${cur[1]} giờ` : next ? `Đang nghỉ, ${next[0]} giờ bán lại` : `Hết giờ bán, ${SHIFTS[0][0]} giờ sáng mai mở`
    els.forEach((e) => {
      e.textContent = text
      e.classList.toggle('yes', !!cur)
    })
  }
  tick()
  setInterval(tick, 60000)
}
