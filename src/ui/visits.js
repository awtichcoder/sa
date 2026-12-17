/* Đếm khách. Số thật nằm ở worker/index.js, trang này chỉ báo "có khách" và hiện số. */

const boxes = document.querySelectorAll('[data-visits]')

function show(count) {
  const text = count.toLocaleString('vi-VN')
  boxes.forEach((box) => {
    const d = box.querySelector('.digits')
    const fresh = d.childElementCount !== text.length
    if (fresh) {
      d.replaceChildren(...[...text].map((ch) => {
        const s = document.createElement('span')
        if (/\d/.test(ch)) {
          const roll = document.createElement('i')
          roll.innerHTML = '0123456789'.split('').join('<br>')
          s.append(roll)
        } else {
          s.className = 'dot'
          s.textContent = ch
        }
        return s
      }))
    }
    box.hidden = false
    d.setAttribute('role', 'img')
    d.setAttribute('aria-label', text)
    void d.offsetWidth
    ;[...text].forEach((ch, i) => {
      const roll = d.children[i].querySelector('i')
      if (roll) roll.style.transform = `translateY(-${Number(ch) * 10}%)`
    })
  })
}

async function ask(method) {
  const res = await fetch('/api/visits', { method })
  if (!res.ok) throw new Error(res.status)
  const { count } = await res.json()
  if (Number.isFinite(count)) show(count)
}

export async function initVisits() {
  try {
    await ask('POST')
  } catch {
    return // không có máy chủ đếm thì ẩn số, không bịa số
  }
  setInterval(() => { if (!document.hidden) ask('GET').catch(() => {}) }, 60000)
}
