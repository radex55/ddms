import { randomBytes, timingSafeEqual } from 'node:crypto'
import { isDeviceId as isUuidV4 } from '../../core/helpers/device.js'

const SESSION_COOKIE = 'catalog.sid'
const CSRF_COOKIE = 'catalog.csrf'
const SESSION_TTL = 8 * 60 * 60 * 1000
const MAX_BODY = 25 * 1024 * 1024
const sessions = new Map()
const roleAllowlist = new Set(['admin', 'viewer'])

function cspHeader() {
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')
}

function securityHeaders(req, res, extra = {}) {
  res.setHeader('Content-Security-Policy', cspHeader())
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  for (const [key, value] of Object.entries(extra)) res.setHeader(key, value)
}

const routeRules = [
  [/^\/api\/kategori$/, new Set(['GET'])],
  [/^\/api\/peralatan$/, new Set(['GET', 'POST'])],
  [/^\/api\/peralatan\/\d+$/, new Set(['PUT', 'PATCH', 'DELETE'])],
  [/^\/api\/users$/, new Set(['GET', 'POST'])],
  [/^\/api\/users\/\d+$/, new Set(['PUT', 'PATCH', 'DELETE'])],
]

export function isAllowedApiRequest(method, pathname) {
  return routeRules.some(([pattern, methods]) => pattern.test(pathname) && methods.has(method))
}

function canAccessUserApi(user) {
  const roles = Array.isArray(user?.roles) ? user.roles.map((role) => String(role).toLowerCase()) : []
  return roles.length === 1 && roles[0] === 'admin'
}

function canAccessEquipmentApi(user, method, pathname) {
  const roles = Array.isArray(user?.roles) ? user.roles.map((role) => String(role).toLowerCase()) : []
  const admin = roles.includes('admin')
  const viewer = roles.includes('viewer')

  if (pathname === '/api/kategori' || pathname === '/api/peralatan') {
    if (method === 'GET') return admin || viewer
    return pathname === '/api/peralatan' && method === 'POST' && admin
  }

  if (/^\/api\/peralatan\/\d+$/.test(pathname)) {
    return admin && ['PUT', 'PATCH', 'DELETE'].includes(method)
  }

  return true
}

const genericServerMessage = 'Server sedang mengalami gangguan. Silakan coba kembali.'
const statusMessages = {
  401: 'Sesi tidak valid atau telah berakhir. Silakan masuk kembali.',
  403: 'Anda tidak memiliki izin untuk melakukan tindakan ini.',
  404: 'Data atau halaman yang diminta tidak ditemukan.',
  429: 'Terlalu banyak permintaan. Silakan coba kembali nanti.',
}
const sensitive = /(sqlstate|stack trace|\/srv\/|\/var\/www|\\vendor\\|password\s*=|tenant[_ -]?token|access[_ -]?token|bearer\s|authorization:)/i

export function safePublicError(status, payload = {}) {
  const defaultMessage = statusMessages[status] ?? (status >= 500 ? genericServerMessage : 'Permintaan tidak dapat diproses.')
  let message = typeof payload?.message === 'string' && !sensitive.test(payload.message)
    ? payload.message
    : defaultMessage
  if (status === 403 && (!payload?.message || sensitive.test(payload.message))) message = statusMessages[403]
  if (status === 404 && (!payload?.message || sensitive.test(payload.message))) message = statusMessages[404]
  if (status === 429 && (!payload?.message || sensitive.test(payload.message))) message = statusMessages[429]
  if (status >= 500) message = genericServerMessage

  const errors = {}
  if (status === 422 && payload?.errors && typeof payload.errors === 'object') {
    for (const [field, messages] of Object.entries(payload.errors)) {
      if (!/^(?:[\w.-]{1,120}|\w+\[\d+\])$/.test(field)) continue
      const values = Array.isArray(messages) ? messages : [messages]
      const safeValues = values.filter((item) => typeof item === 'string' && !sensitive.test(item))
      if (safeValues.length) errors[field] = safeValues
    }
  }
  return { message, errors }
}

function parseCookies(header = '') {
  return Object.fromEntries(header.split(';').map((part) => {
    const index = part.indexOf('=')
    return index < 0 ? ['', ''] : [part.slice(0, index).trim(), decodeURIComponent(part.slice(index + 1).trim())]
  }).filter(([key]) => key))
}

function forwardedHeader(req, name) {
  const value = req.headers[name]
  return typeof value === 'string' ? value.split(',')[0].trim() : ''
}

function trustedProxy() {
  return process.env.TRUST_PROXY === '1'
}

function secureRequest(req) {
  return req.socket?.encrypted === true || (trustedProxy() && forwardedHeader(req, 'x-forwarded-proto').toLowerCase() === 'https')
}

function cookie(name, value, req, { httpOnly = true, maxAge = 0 } = {}) {
  return `${name}=${encodeURIComponent(value)}; Path=/; SameSite=Lax; Max-Age=${maxAge}${httpOnly ? '; HttpOnly' : ''}${secureRequest(req) ? '; Secure' : ''}`
}

function json(res, status, body, headers = {}) {
  const content = JSON.stringify(body)
  res.statusCode = status
  securityHeaders(null, res, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers,
  })
  res.end(content)
}

function readBody(req, limit = MAX_BODY) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > limit) {
        if (size - chunk.length <= limit) reject(Object.assign(new Error('Request terlalu besar.'), { status: 413 }))
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

function requestHost(req) {
  return trustedProxy() ? forwardedHeader(req, 'x-forwarded-host') || req.headers.host : req.headers.host
}

function configuredPublicOrigins() {
  const value = process.env.PUBLIC_ORIGINS?.trim() || process.env.PUBLIC_ORIGIN?.trim()
  if (!value) return []
  return [...new Set(value.split(',').map((origin) => {
    try {
      const parsed = new URL(origin.trim())
      if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) return ''
      return parsed.origin
    } catch {
      return ''
    }
  }).filter(Boolean))]
}

function expectedOrigins(req) {
  const configured = configuredPublicOrigins()
  return configured.length ? configured : [`${secureRequest(req) ? 'https:' : 'http:'}//${requestHost(req)}`]
}

function originValue(value) {
  try { return new URL(value).origin } catch { return '' }
}

function requestOrigin(req) {
  const expected = expectedOrigins(req)
  const suppliedOrigin = originValue(req.headers.origin || req.headers.referer)
  return expected.find((origin) => origin === suppliedOrigin) || expected[0]
}

function sameOrigin(req) {
  const supplied = req.headers.origin || req.headers.referer
  if (!supplied) return false
  return expectedOrigins(req).includes(originValue(supplied))
}

function safeUser(user) {
  const roles = Array.isArray(user?.roles) ? user.roles : []
  return {
    id: user?.id,
    nama: user?.nama,
    username: user?.username,
    email: user?.email,
    roles: roles.filter((role) => typeof role === 'string' && roleAllowlist.has(role.toLowerCase())),
  }
}

function getSession(req) {
  const sid = parseCookies(req.headers.cookie)[SESSION_COOKIE]
  const session = sid && sessions.get(sid)
  if (session && session.expiresAt > Date.now()) return { sid, session }
  if (sid) sessions.delete(sid)
  return null
}

function isCsrfToken(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value)
}

function csrfValid(req, session, cookies) {
  const supplied = req.headers['x-csrf-token']
  const cookieToken = cookies[CSRF_COOKIE]
  if (!isCsrfToken(supplied) || !isCsrfToken(cookieToken) || !session || supplied !== cookieToken || supplied !== session.csrf) return false
  const a = Buffer.from(String(supplied))
  const b = Buffer.from(String(session.csrf))
  return a.length === b.length && timingSafeEqual(a, b)
}

function logBff(event, details) {
  console.error(`[BFF] ${event} ${JSON.stringify(details)}`)
}

async function upstream(path, { method = 'GET', token, body, contentType, tenant = true, frontendOrigin } = {}) {
  const base = process.env.REST_API
  const tenantToken = process.env.TOKEN_TENANT || process.env.TENANT_TOKEN
  const missing = []
  if (!base) missing.push('REST_API')
  if (tenant && !tenantToken) missing.push('TOKEN_TENANT')
  if (missing.length) {
    logBff('configuration_missing', { missing })
    throw Object.assign(new Error(`Konfigurasi BFF belum lengkap: ${missing.join(', ')}. Atur variabel ini pada frontend/.env atau environment service frontend.`), { status: 503 })
  }

  let baseUrl
  try {
    baseUrl = new URL(base)
    if (!['http:', 'https:'].includes(baseUrl.protocol) || baseUrl.username || baseUrl.password || baseUrl.search || baseUrl.hash) throw new Error('invalid REST_API URL')
  } catch {
    logBff('invalid_rest_api', { variable: 'REST_API' })
    throw Object.assign(new Error('REST_API harus berupa URL HTTP/HTTPS yang valid.'), { status: 503 })
  }

  const url = new URL(path, `${baseUrl.origin}/`)
  if (frontendOrigin && baseUrl.origin === new URL(frontendOrigin).origin) {
    logBff('rest_api_points_to_frontend', { method, path: url.pathname })
    throw Object.assign(new Error('REST_API menunjuk kembali ke host frontend BFF. Arahkan REST_API ke host Laravel, misalnya http://nginx pada Docker Compose.'), { status: 503 })
  }

  const headers = { Accept: 'application/json' }
  if (tenant && tenantToken) headers['X-Tenant-Token'] = tenantToken
  if (token) headers.Authorization = `Bearer ${token}`
  if (contentType) headers['Content-Type'] = contentType
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20000)
  try {
    const response = await fetch(url, { method, headers, body, signal: controller.signal, redirect: 'manual' })
    if (!response.ok) logBff('upstream_http_error', { method, path: url.pathname, status: response.status })
    return response
  } catch (error) {
    logBff('upstream_unreachable', { method, path: url.pathname, code: error.cause?.code || error.name })
    throw Object.assign(new Error('Server API tidak dapat dijangkau. Periksa REST_API dan koneksi service.'), { status: 503 })
  } finally {
    clearTimeout(timer)
  }
}

async function responsePayload(response) {
  const type = response.headers.get('content-type') || ''
  if (!type.includes('json')) return {}
  try { return await response.json() } catch { return {} }
}

function clearSession(res, req) {
  res.setHeader('Set-Cookie', [cookie(SESSION_COOKIE, '', req), cookie(CSRF_COOKIE, '', req, { httpOnly: false })])
}

function expireSession(sid, res, req) {
  if (sid) sessions.delete(sid)
  clearSession(res, req)
}

export function createBffHandler() {
  return async function bff(req, res) {
    const url = new URL(req.url, 'http://frontend.local')
    const path = url.pathname
    const method = req.method || 'GET'
    if (!path.startsWith('/api/')) return false

    const cookies = parseCookies(req.headers.cookie)
    const current = getSession(req)
    if (method !== 'GET' && !sameOrigin(req)) {
      logBff('origin_rejected', {
        method,
        path,
        receivedOrigin: originValue(req.headers.origin || req.headers.referer),
        expectedOrigin: requestOrigin(req),
        expectedOrigins: expectedOrigins(req),
        requestHost: req.headers.host || '',
        proxyTrusted: trustedProxy(),
        proxyHost: trustedProxy() ? forwardedHeader(req, 'x-forwarded-host') : '',
        proxyProto: trustedProxy() ? forwardedHeader(req, 'x-forwarded-proto') : '',
      })
      json(res, 403, { message: 'Permintaan lintas situs ditolak.', errors: {} })
      return true
    }

    const deviceId = req.headers['x-device-id']
    if (path !== '/api/session' && !isUuidV4(deviceId)) {
      json(res, 400, { message: 'Identitas perangkat tidak tersedia atau formatnya tidak valid.', errors: {} })
      return true
    }

    if (path === '/api/session' && method === 'GET') {
      const existing = getSession(req)
      const csrf = existing?.session.csrf || (isCsrfToken(cookies[CSRF_COOKIE]) ? cookies[CSRF_COOKIE] : randomBytes(32).toString('base64url'))
      if (existing) {
        existing.session.expiresAt = Date.now() + SESSION_TTL
        existing.session.csrf = csrf
      }
      json(res, 200, { authenticated: Boolean(existing), user: existing?.session.user ?? null, csrf }, {
        'Set-Cookie': cookie(CSRF_COOKIE, csrf, req, { httpOnly: false, maxAge: 8 * 60 * 60 }),
      })
      return true
    }

    if (path === '/api/auth/login' && method === 'POST') {
      let payload
      try { payload = JSON.parse((await readBody(req, 16 * 1024)).toString('utf8')) } catch {
        json(res, 400, { message: 'Format login tidak valid.', errors: {} }); return true
      }
      const deviceId = req.headers['x-device-id']
      if (!isUuidV4(deviceId) || payload?.device_id !== deviceId) {
        json(res, 400, { message: 'Identitas perangkat tidak valid.', errors: {} }); return true
      }
      const csrf = req.headers['x-csrf-token']
      if (!isCsrfToken(csrf) || csrf !== cookies[CSRF_COOKIE]) {
        json(res, 403, { message: 'Sesi keamanan tidak valid. Muat ulang halaman lalu coba kembali.', errors: {} }); return true
      }
      let response
      try {
        response = await upstream('/api/login', { method: 'POST', body: JSON.stringify(payload), contentType: 'application/json', frontendOrigin: requestOrigin(req) })
      } catch (error) {
        json(res, error.status || 503, { message: error.message, errors: {} }); return true
      }
      const data = await responsePayload(response)
      if (!response.ok) {
        json(res, response.status, safePublicError(response.status, data), response.status === 429 && response.headers.has('retry-after') ? { 'Retry-After': response.headers.get('retry-after') } : {})
        return true
      }
      const token = data?.data?.access_token
      const user = data?.data?.user
      const roles = Array.isArray(user?.roles) ? user.roles : []
      if (typeof token !== 'string' || !token || roles.length !== 1 || !roleAllowlist.has(String(roles[0]).toLowerCase())) {
        json(res, 403, { message: 'Akun ini tidak diizinkan menggunakan Frontend katalog.', errors: {} }); return true
      }
      const sid = randomBytes(32).toString('base64url')
      const csrfNew = randomBytes(32).toString('base64url')
      sessions.set(sid, { token, user: safeUser(user), csrf: csrfNew, expiresAt: Date.now() + SESSION_TTL })
      json(res, 200, { message: data.message || 'Login berhasil.', user: safeUser(user), csrf: csrfNew }, {
        'Set-Cookie': [cookie(SESSION_COOKIE, sid, req, { maxAge: SESSION_TTL / 1000 }), cookie(CSRF_COOKIE, csrfNew, req, { httpOnly: false, maxAge: SESSION_TTL / 1000 })],
      })
      return true
    }

    if (path === '/api/auth/logout' && method === 'POST') {
      if (!current) {
        json(res, 401, safePublicError(401), { 'Set-Cookie': [cookie(SESSION_COOKIE, '', req), cookie(CSRF_COOKIE, '', req, { httpOnly: false })] })
        return true
      }
      if (!csrfValid(req, current.session, cookies)) {
        json(res, 403, { message: 'Sesi keamanan tidak valid. Muat ulang halaman lalu coba kembali.', errors: {} })
        return true
      }
      try { await upstream('/api/logout', { method: 'POST', token: current.session.token, frontendOrigin: requestOrigin(req) }) } catch { /* locally invalidate even when API is offline */ }
      sessions.delete(current.sid)
      const csrf = randomBytes(32).toString('base64url')
      json(res, 200, { message: 'Logout berhasil.', csrf }, {
        'Set-Cookie': [cookie(SESSION_COOKIE, '', req), cookie(CSRF_COOKIE, csrf, req, { httpOnly: false, maxAge: SESSION_TTL / 1000 })],
      })
      return true
    }

    if (path === '/api/auth/me' && method === 'GET') {
      if (!current) {
        json(res, 401, safePublicError(401), { 'Set-Cookie': [cookie(SESSION_COOKIE, '', req), cookie(CSRF_COOKIE, '', req, { httpOnly: false })] })
        return true
      }
      try {
        const response = await upstream('/api/me', { token: current.session.token, frontendOrigin: requestOrigin(req) })
        const data = await responsePayload(response)
        if (response.status === 401) {
          expireSession(current.sid, res, req)
          json(res, 401, { ...safePublicError(401, data), sessionExpired: true }); return true
        }
        if (!response.ok) { json(res, response.status, safePublicError(response.status, data)); return true }
        const user = safeUser(data?.data)
        if (!user.roles.length) { expireSession(current.sid, res, req); json(res, 403, { message: 'Akun ini tidak diizinkan menggunakan Frontend katalog.', errors: {} }); return true }
        current.session.user = user
        json(res, 200, { message: data.message, user })
      } catch (error) { json(res, error.status || 503, { message: error.message, errors: {} }) }
      return true
    }

    if (!isAllowedApiRequest(method, path)) {
      json(res, 404, { message: 'Endpoint tidak tersedia.', errors: {} })
      return true
    }
    if (!current) {
      json(res, 401, safePublicError(401), { 'Set-Cookie': [cookie(SESSION_COOKIE, '', req), cookie(CSRF_COOKIE, '', req, { httpOnly: false })] })
      return true
    }
    if (path.startsWith('/api/users')) {
      if (!canAccessUserApi(current.session.user)) {
        json(res, 403, { message: 'Hanya Admin yang dapat mengelola pengguna.', errors: {} })
        return true
      }
    } else if (!canAccessEquipmentApi(current.session.user, method, path)) {
      json(res, 403, { message: 'Anda tidak memiliki izin untuk mengakses katalog peralatan.', errors: {} })
      return true
    }
    if (method !== 'GET' && !csrfValid(req, current.session, cookies)) {
      json(res, 403, { message: 'Sesi keamanan tidak valid. Muat ulang halaman lalu coba kembali.', errors: {} })
      return true
    }

    let body
    try { if (method !== 'GET') body = await readBody(req) } catch (error) {
      json(res, error.status || 400, { message: error.message || 'Request tidak dapat dibaca.', errors: {} }); return true
    }
    try {
      const apiPath = `${path}${url.search}`
      const response = await upstream(apiPath, { method, token: current.session.token, body, contentType: req.headers['content-type'], frontendOrigin: requestOrigin(req) })
      if (response.status === 401) {
        expireSession(current.sid, res, req)
        const payload = await responsePayload(response)
        json(res, 401, { ...safePublicError(401, payload), sessionExpired: true }); return true
      }
      const payload = await responsePayload(response)
      if (!response.ok) {
        const headers = response.status === 429 && response.headers.has('retry-after') ? { 'Retry-After': response.headers.get('retry-after') } : {}
        json(res, response.status, safePublicError(response.status, payload), headers)
      } else {
        json(res, response.status, payload)
      }
    } catch (error) {
      json(res, error.status || 503, { message: error.message || 'Server API tidak dapat dijangkau.', errors: {} })
    }
    return true
  }
}

export function resetSessionsForTest() { sessions.clear() }
export const sessionCookieName = SESSION_COOKIE
