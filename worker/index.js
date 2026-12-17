import { DurableObject } from 'cloudflare:workers'

/** Giữ số lượt ghé. Chỉ có một bản duy nhất nên hai khách vào cùng lúc vẫn đếm đúng. */
export class VisitCounter extends DurableObject {
  async read() {
    return (await this.ctx.storage.get('visits')) ?? 0
  }
  async hit() {
    const n = (await this.read()) + 1
    await this.ctx.storage.put('visits', n)
    return n
  }
}

const COOKIE = 'atai_ghe'
const WINDOW = 30 * 60 // cùng một người tải lại trang trong 30 phút chỉ tính một lượt

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname !== '/api/visits') {
      return url.pathname.startsWith('/api/') ? json({ error: 'not_found' }, 404) : env.ASSETS.fetch(request)
    }

    const counter = env.VISITS.get(env.VISITS.idFromName('landing'))
    const start = Number(env.START_COUNT) || 0

    if (request.method === 'GET') return json({ count: start + (await counter.read()) })
    if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)

    const origin = request.headers.get('Origin')
    if (origin !== url.origin) return json({ error: 'forbidden' }, 403)

    const seen = (request.headers.get('Cookie') || '').includes(`${COOKIE}=1`)
    if (seen) return json({ count: start + (await counter.read()) })

    const count = start + (await counter.hit())
    const secure = url.protocol === 'https:' ? '; Secure' : ''
    return json({ count }, 200, { 'Set-Cookie': `${COOKIE}=1; Max-Age=${WINDOW}; Path=/api; HttpOnly; SameSite=Lax${secure}` })
  }
}

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers }
  })
}
