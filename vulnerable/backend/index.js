import express from 'express'

const app = express()
const port = 3001

const VALID_CHARACTERS = new Map([
  ['finn', 'Finn'],
  ['raya', 'Raya'],
  ['nirmala', 'Nirmala'],
  ['joanna', 'Joanna'],
  ['thalita', 'Thalita'],
  ['kallita', 'Kallita'],
])

const ALLOWED_LAB_ORIGINS = new Set([
  'http://127.0.0.1:3001',
  'http://localhost:3001',
  'http://[::1]:3001',
  'http://127.0.0.1:5173',
  'http://localhost:5173',
  'http://[::1]:5173',
  'http://127.0.0.1:4173',
  'http://localhost:4173',
  'http://[::1]:4173',
])

const FRONTEND_FALLBACK_ORIGIN = 'http://localhost:5173'
const BACKEND_HOSTS = new Set(['127.0.0.1:3001', 'localhost:3001', '[::1]:3001'])

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function resolveCharacterId(rawCharacter) {
  if (rawCharacter === undefined || rawCharacter === null || String(rawCharacter).trim() === '') {
    return { valid: true, id: 'finn' }
  }

  const id = String(rawCharacter).trim()
  if (!VALID_CHARACTERS.has(id)) {
    return { valid: false, id }
  }

  return { valid: true, id }
}

function resolveFrontendOrigin(request) {
  const forwardedHost = (request.get('x-forwarded-host') || '').toLowerCase()
  if (forwardedHost) {
    return ''
  }

  const requestHost = (request.get('host') || '').toLowerCase()
  if (!BACKEND_HOSTS.has(requestHost)) {
    return ''
  }

  return FRONTEND_FALLBACK_ORIGIN
}

// Lab safety guard: restrict redirects to isolated loopback services only.
// WARNING: Intentionally omits route allowlisting so Open Redirect remains testable.
function resolveLocalRedirect(rawTarget, fallbackPath) {
  if (typeof rawTarget !== 'string' || rawTarget.trim() === '') {
    return { allowed: true, target: fallbackPath }
  }

  const candidate = rawTarget.trim()

  if (/[\r\n\0]/.test(candidate)) {
    return { allowed: false, reason: 'Invalid control characters in redirect target.' }
  }

  if (candidate.split(/[?#]/)[0].includes('\\')) {
    return {
      allowed: false,
      reason: 'Blocked by lab safety guard: backslashes in redirect path/authority are not allowed.',
    }
  }

  if (/^\/{3,}/.test(candidate)) {
    return { allowed: false, reason: 'Malformed redirect path.' }
  }

  const isSingleSlashRelative = candidate.startsWith('/') && !candidate.startsWith('//')
  let parsed

  try {
    parsed = new URL(candidate, 'http://127.0.0.1:3001')
  } catch {
    return { allowed: false, reason: 'Malformed redirect URL.' }
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { allowed: false, reason: 'Only HTTP local service URLs or relative local paths are allowed.' }
  }

  if (parsed.username || parsed.password) {
    return { allowed: false, reason: 'Credentials in redirect URLs are not permitted.' }
  }

  if (!ALLOWED_LAB_ORIGINS.has(parsed.origin)) {
    return {
      allowed: false,
      reason: 'Blocked by lab safety guard: destination must target an isolated lab service.',
    }
  }

  if (isSingleSlashRelative) {
    const safeRelative = `${parsed.pathname}${parsed.search}${parsed.hash}`
    if (!safeRelative.startsWith('/') || safeRelative.startsWith('//')) {
      return { allowed: false, reason: 'Malformed relative redirect path.' }
    }
    return { allowed: true, target: safeRelative }
  }

  return { allowed: true, target: parsed.href }
}

function handleOpenRedirect(request, response, fallbackPath) {
  const result = resolveLocalRedirect(request.query.redirect, fallbackPath)

  if (!result.allowed) {
    response.status(400).json({
      error: result.reason,
      received: request.query.redirect ?? '',
    })
    return
  }

  response.redirect(302, result.target)
}

app.get('/', (_request, response) => {
  response.redirect(302, `${FRONTEND_FALLBACK_ORIGIN}/`)
})

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' })
})

app.get('/api/share', (request, response) => {
  const character = resolveCharacterId(request.query.character)
  if (!character.valid) {
    response.status(400).json({
      error: 'Invalid character ID.',
      validCharacters: [...VALID_CHARACTERS.keys()],
    })
    return
  }

  const defaultSharePath = `/api/mock-share?character=${encodeURIComponent(character.id)}`
  handleOpenRedirect(request, response, defaultSharePath)
})

app.get('/api/retake', (request, response) => {
  handleOpenRedirect(request, response, '/')
})

app.get('/api/mock-share', (request, response) => {
  const character = resolveCharacterId(request.query.character)
  const frontendOrigin = resolveFrontendOrigin(request)
  const homeUrl = `${frontendOrigin}/`

  if (!character.valid) {
    response.status(404).type('html').send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>WuzzFeed — Result Not Found</title>
    <style>
      body { font-family: sans-serif; margin: 3rem auto; max-width: 640px; padding: 0 1rem; color: #111; }
      .card { background: #fff0a3; padding: 1.5rem; border: 1px solid #111; }
      a { color: #1d007d; font-weight: 700; }
    </style>
  </head>
  <body>
    <main class="card">
      <h1>Result not found</h1>
      <p>Unknown character ID: <code>${escapeHtml(character.id)}</code>.</p>
      <p><a href="${escapeHtml(homeUrl)}">Back to Home</a></p>
    </main>
  </body>
</html>`)
    return
  }

  const characterName = VALID_CHARACTERS.get(character.id)
  const resultUrl = `${frontendOrigin}/results?character=${encodeURIComponent(character.id)}`

  response.type('html').send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>WuzzFeed — Mock Share Page</title>
    <style>
      body { font-family: sans-serif; margin: 3rem auto; max-width: 640px; padding: 0 1rem; color: #111; }
      .card { background: #fff0a3; padding: 1.5rem; border: 1px solid #111; }
      a { color: #1d007d; font-weight: 700; }
      code { background: #fdfdfd; padding: 0.15rem 0.35rem; }
    </style>
  </head>
  <body>
    <main class="card">
      <h1>Mock Share Page</h1>
      <p>Ready to share your WuzzFeed result: <strong>${escapeHtml(characterName)}</strong> (<code>${escapeHtml(character.id)}</code>).</p>
      <p>Share link: <code>${escapeHtml(resultUrl)}</code></p>
      <p><a href="${escapeHtml(resultUrl)}">Back to Result</a> | <a href="${escapeHtml(homeUrl)}">Back to Home</a></p>
    </main>
  </body>
</html>`)
})

app.get('/api/dummy-target', (request, response) => {
  const ref = request.get('referer') || 'None'
  const queryText = Object.keys(request.query).length
    ? JSON.stringify(request.query)
    : 'None'
  const frontendOrigin = resolveFrontendOrigin(request)
  const homeUrl = `${frontendOrigin}/`

  response.type('html').send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Local Dummy Destination</title>
    <style>
      body { font-family: sans-serif; margin: 3rem auto; max-width: 640px; padding: 0 1rem; color: #111; }
      .box { background: #f4f4f6; padding: 1.5rem; border: 2px solid #ef2c1c; }
      code { background: #fff; padding: 0.15rem 0.35rem; }
    </style>
  </head>
  <body>
    <main class="box">
      <h1>Local Dummy Destination</h1>
      <p>This isolated localhost page simulates an untrusted redirect target for Open Redirect testing.</p>
      <p>Referer: <code>${escapeHtml(ref)}</code></p>
      <p>Query params: <code>${escapeHtml(queryText)}</code></p>
      <p><a href="${escapeHtml(homeUrl)}">Back to Home</a></p>
    </main>
  </body>
</html>`)
})

app.listen(port, '127.0.0.1', () => {
  console.log(`WuzzFeed API running on http://127.0.0.1:${port}`)
})
