/* Phiếu đặt món: gom món, chép nội dung vào bộ nhớ tạm rồi mở Zalo. */

const money = (k) => (k * 1000).toLocaleString('vi-VN') + 'đ'

export function initOrder() {
  const form = document.getElementById('order')
  const list = form.querySelector('.lines'), filled = form.querySelector('.filled'), empty = form.querySelector('.empty')
  const total = form.querySelector('.total strong'), status = form.querySelector('.status'), note = form.querySelector('#note')
  const bursts = [...document.querySelectorAll('.burst')]
  const cart = new Map(bursts.map((b) => [b, 0]))
  bursts.forEach((b) => b.setAttribute('aria-label', `Thêm ${b.dataset.item} ${b.dataset.price} nghìn`))

  const change = (b, d) => {
    cart.set(b, Math.min(99, Math.max(0, cart.get(b) + d)))
    render()
  }
  const button = (label, text, fn) => {
    const x = document.createElement('button')
    x.type = 'button'
    x.textContent = text
    x.setAttribute('aria-label', label)
    x.addEventListener('click', fn)
    return x
  }

  function render() {
    const focused = document.activeElement?.getAttribute?.('aria-label')
    let sum = 0
    list.replaceChildren()
    for (const [b, n] of cart) {
      b.querySelector('i')?.remove()
      if (!n) continue
      const { item, price } = b.dataset
      sum += n * price
      const badge = document.createElement('i')
      badge.textContent = n
      b.append(badge)
      const li = document.createElement('li'), name = document.createElement('span'), qty = document.createElement('div'), num = document.createElement('span'), cost = document.createElement('span')
      name.textContent = `${item} ${price}k`
      num.textContent = n
      qty.className = 'qty'
      qty.append(button(`Bớt ${item} ${price}k`, '−', () => change(b, -1)), num, button(`Thêm ${item} ${price}k`, '+', () => change(b, 1)))
      cost.className = 'sum'
      cost.textContent = money(n * price)
      li.append(name, qty, cost)
      list.append(li)
    }
    empty.hidden = sum > 0
    filled.hidden = sum === 0
    total.textContent = money(sum)
    status.textContent = ''
    if (focused) [...list.querySelectorAll('button')].find((x) => x.getAttribute('aria-label') === focused)?.focus()
  }

  const message = () => {
    const lines = ['Chào A Tài, cho mình đặt:']
    let sum = 0
    for (const [b, n] of cart) if (n) {
      lines.push(`- ${n} ${b.dataset.item} ${b.dataset.price}k`)
      sum += n * b.dataset.price
    }
    lines.push(`Tổng: ${money(sum)}`)
    if (note.value.trim()) lines.push(`Dặn thêm: ${note.value.trim()}`)
    return lines.join('\n')
  }

  bursts.forEach((b) => b.addEventListener('click', () => change(b, 1)))
  form.addEventListener('submit', (e) => e.preventDefault())
  form.querySelector('#send').addEventListener('click', () => {
    // Zalo không nhận sẵn nội dung qua link, nên chép đơn để khách dán vào khung chat
    navigator.clipboard?.writeText(message()).then(
      () => (status.textContent = 'Đã chép đơn. Dán vào khung chat Zalo rồi gửi.'),
      () => (status.textContent = 'Máy không cho chép. Bạn gõ món vào khung chat Zalo giúp A Tài.')
    )
  })
}
