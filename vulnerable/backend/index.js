import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const port = 3001

const VALID_CHARACTERS = new Map([
  ['finn', { name: 'Finn', photo: 'finn.jpeg', message: 'Chill energy, low-effort survival instincts, and always down to sleep it off.' }],
  ['raya', { name: 'Raya', photo: 'raya.jpeg', message: 'Chaotic aux picks, bold footwear, and zero patience for boring situations.' }],
  ['nirmala', { name: 'Nirmala', photo: 'nirmala.jpeg', message: 'Quietly observant, secretly competitive, and always carrying weirdly specific lore.' }],
  ['joanna', { name: 'Joanna', photo: 'joanna.jpeg', message: 'Reliable leader energy, good listener, and somehow keeps the whole group together.' }],
  ['thalita', { name: 'Thalita', photo: 'thalira.jpeg', message: 'Unapologetically dramatic, iconic taste, and definitely running on main-character energy.' }],
  ['kallita', { name: 'Kallita', photo: 'kallita.jpeg', message: 'Cozy vibes, endless binge-watch queues, and always hopping from one thought to the next.' }],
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

app.use(
  '/api/lab-assets/fonts',
  express.static(path.resolve(__dirname, '../node_modules/@fontsource/poppins/files'))
)
app.use(
  '/api/lab-assets/media',
  express.static(path.resolve(__dirname, '../frontend/src/assets'))
)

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
    <title>Result Not Found - WuzzFeed</title>
    <style>
      @font-face {
        font-family: 'Poppins';
        font-style: normal;
        font-weight: 400;
        src: url('/api/lab-assets/fonts/poppins-latin-400-normal.woff2') format('woff2');
      }
      @font-face {
        font-family: 'Poppins';
        font-style: normal;
        font-weight: 700;
        src: url('/api/lab-assets/fonts/poppins-latin-700-normal.woff2') format('woff2');
      }
      * { box-sizing: border-box; }
      body { margin: 0; font-family: Poppins, sans-serif; color: #080808; background: #fdfdfd; }
      .brand { display: grid; min-height: clamp(5rem, 11vw, 9.875rem); place-items: center; border: 1px solid #111; }
      .brand img { display: block; width: min(600px, 75vw); height: auto; }
      .wrap { width: min(90%, 860px); margin: 3rem auto; }
      .action { display: inline-flex; justify-content: center; align-items: center; padding: .45em 1em; background: #ef2c1c; color: #fff; font-weight: 700; text-decoration: none; }
      .action:hover { background: #d02115; }
    </style>
  </head>
  <body>
    <header class="brand">
      <a href="${escapeHtml(homeUrl)}"><img src="/api/lab-assets/media/WuzzFeed.svg" alt="WuzzFeed - Home" /></a>
    </header>
    <main class="wrap">
      <h1>Result not found</h1>
      <p>Unknown character ID: <code>${escapeHtml(character.id)}</code>.</p>
      <a class="action" href="${escapeHtml(homeUrl)}">Take the Quiz Again</a>
    </main>
  </body>
</html>`)
    return
  }

  const characterInfo = VALID_CHARACTERS.get(character.id)
  const resultUrl = `${frontendOrigin}/results?character=${encodeURIComponent(character.id)}`
  const shareDisplayUrl = `${frontendOrigin || FRONTEND_FALLBACK_ORIGIN}/results?character=${encodeURIComponent(character.id)}`
  const photoUrl = `/api/lab-assets/media/${encodeURIComponent(characterInfo.photo)}`

  response.type('html').send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Share Your Result - WuzzFeed</title>
    <style>
      @font-face {
        font-family: 'Poppins';
        font-style: normal;
        font-weight: 400;
        src: url('/api/lab-assets/fonts/poppins-latin-400-normal.woff2') format('woff2');
      }
      @font-face {
        font-family: 'Poppins';
        font-style: normal;
        font-weight: 700;
        src: url('/api/lab-assets/fonts/poppins-latin-700-normal.woff2') format('woff2');
      }
      :root {
        font-family: Poppins, sans-serif;
        color: #080808;
        background: #fdfdfd;
        --red: #ef2c1c;
      }
      * { box-sizing: border-box; }
      body { margin: 0; }
      button { font: inherit; cursor: pointer; }
      :focus-visible { outline: 3px solid #241066; outline-offset: 4px; }
      .brand {
        display: grid;
        min-height: clamp(5rem, 11vw, 9.875rem);
        place-items: center;
        border: 1px solid #111;
      }
      .brand img {
        display: block;
        width: min(600px, 75vw);
        height: auto;
      }
      .share-page {
        width: min(92%, 1040px);
        margin: clamp(1.5rem, 3.5vw, 3.125rem) auto 4rem;
        text-align: center;
      }
      .share-card {
        background: #ffe04b;
        padding: clamp(1.25rem, 4.5vw, 3.5rem) clamp(1.25rem, 5vw, 4rem);
      }
      .share-content {
        display: grid;
        grid-template-columns: minmax(0, 290px) minmax(0, 1fr);
        gap: clamp(1.25rem, 4vw, 3.25rem);
        text-align: left;
        align-items: center;
      }
      .photo-frame {
        padding: 4.3% 8.1% 21%;
        background: #fdfdfd;
      }
      .result-photo {
        display: block;
        width: 100%;
        aspect-ratio: 271 / 307;
        object-fit: cover;
      }
      .share-eyebrow {
        margin: 0 0 0.35rem;
        font-size: clamp(0.875rem, 1.3vw, 1.05rem);
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #241066;
      }
      .share-text h1 {
        margin: 0;
        font-size: clamp(1.9rem, 4.4vw, 3.6rem);
        line-height: 1.13;
      }
      .share-message {
        margin: 0.75rem 0 0;
        font-size: clamp(1rem, 1.8vw, 1.35rem);
        line-height: 1.5;
      }
      .share-box {
        display: flex;
        flex-wrap: wrap;
        gap: 0.75rem;
        margin-top: clamp(1.25rem, 3vw, 2rem);
      }
      .share-input {
        flex: 1 1 240px;
        min-height: 3.1rem;
        padding: 0.5rem 0.9rem;
        border: 2px solid #080808;
        background: #fdfdfd;
        font: inherit;
        font-size: 0.98rem;
        color: #080808;
      }
      .copy-btn {
        min-height: 3.1rem;
        padding: 0.5rem 1.4rem;
        border: 0;
        background: #fff0a3;
        color: #080808;
        font-weight: 700;
        font-size: 1.05rem;
      }
      .copy-btn:hover { background: #fff6cc; }
      .copy-status {
        min-height: 1.4em;
        margin: 0.6rem 0 0;
        font-size: 0.95rem;
        font-weight: 700;
        text-align: left;
      }
      .share-actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 1rem;
        margin-top: clamp(1.5rem, 3.5vw, 2.75rem);
      }
      .btn-link {
        display: inline-flex;
        justify-content: center;
        align-items: center;
        gap: 0.45em;
        min-height: 2.3em;
        padding: 0.35em 1.25em;
        font-size: clamp(1.05rem, 2.2vw, 1.75rem);
        font-weight: 700;
        text-decoration: none;
      }
      .btn-secondary {
        background: #fff0a3;
        color: #080808;
      }
      .btn-secondary:hover { background: #fff6cc; }
      .btn-primary {
        background: var(--red);
        color: #ffffff;
      }
      .btn-primary:hover { background: #d02115; }
      @media (max-width: 700px) {
        .share-content {
          grid-template-columns: 1fr;
          text-align: center;
        }
        .photo-frame {
          width: min(65%, 230px);
          justify-self: center;
          padding: .65rem .8rem 2.25rem;
        }
        .copy-status { text-align: center; }
      }
    </style>
  </head>
  <body>
    <header class="brand">
      <a href="${escapeHtml(homeUrl)}">
        <img src="/api/lab-assets/media/WuzzFeed.svg" alt="WuzzFeed - Home" />
      </a>
    </header>

    <main class="share-page">
      <section class="share-card" aria-labelledby="share-title">
        <div class="share-content">
          <div class="photo-frame">
            <img class="result-photo" src="${escapeHtml(photoUrl)}" alt="${escapeHtml(characterInfo.name)}" />
          </div>

          <div class="share-text">
            <p class="share-eyebrow">WuzzFeed "Yaudah" Personality Quiz</p>
            <h1 id="share-title">I got ${escapeHtml(characterInfo.name)}!</h1>
            <p class="share-message">${escapeHtml(characterInfo.message)}</p>

            <div class="share-box">
              <input
                id="share-url-input"
                class="share-input"
                type="text"
                readonly
                value="${escapeHtml(shareDisplayUrl)}"
                aria-label="Shareable result URL"
              />
              <button id="copy-link-btn" type="button" class="copy-btn">
                Copy Link
              </button>
            </div>
            <p id="copy-status" class="copy-status" role="status" aria-live="polite"></p>
          </div>
        </div>
      </section>

      <div class="share-actions">
        <a class="btn-link btn-secondary" href="${escapeHtml(resultUrl)}">Back to My Result</a>
        <a class="btn-link btn-primary" href="${escapeHtml(homeUrl)}">Take the Quiz Again <span aria-hidden="true">»</span></a>
      </div>
    </main>

    <script>
      const copyBtn = document.getElementById('copy-link-btn')
      const shareInput = document.getElementById('share-url-input')
      const copyStatus = document.getElementById('copy-status')
      const resolvedUrl = new URL('/results?character=${encodeURIComponent(character.id)}', window.location.port === '3001' ? '${FRONTEND_FALLBACK_ORIGIN}' : window.location.origin).href
      shareInput.value = resolvedUrl

      copyBtn.addEventListener('click', async () => {
        if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
          shareInput.focus()
          shareInput.select()
          copyStatus.textContent = 'Clipboard unavailable. Please copy the selected link manually.'
          return
        }

        try {
          await navigator.clipboard.writeText(shareInput.value)
          copyStatus.textContent = 'Result link copied to clipboard!'
        } catch {
          shareInput.focus()
          shareInput.select()
          copyStatus.textContent = 'Failed to copy automatically. Please copy the selected link manually.'
        }
      })
    </script>
  </body>
</html>`)
})

app.get('/api/dummy-target', (request, response) => {
  const frontendOrigin = resolveFrontendOrigin(request)
  const homeUrl = `${frontendOrigin}/`

  response.type('html').send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>LMAO DEK</title>
    <style>
      * { box-sizing: border-box; }
      body {
        margin: 0;
        min-height: 100vh;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2rem;
        padding: 2rem 1rem;
        overflow-x: hidden;
        font-family: "Comic Sans MS", "Comic Sans", cursive, sans-serif;
        text-align: center;
        background: linear-gradient(125deg, #ff3cac, #ffea00, #39ff14, #00e5ff, #9d4edd, #ff6d00);
        background-size: 400% 400%;
        animation: bgDrift 10s ease-in-out infinite;
      }
      .meme-stage {
        padding: 1.5rem;
      }
      .lmao-text {
        margin: 0;
        font-family: "Comic Sans MS", "Comic Sans", cursive, sans-serif;
        font-size: clamp(3.5rem, 13vw, 9.5rem);
        font-weight: 900;
        line-height: 1.05;
        -webkit-text-stroke: 3px #111;
        text-shadow: 6px 6px 0 #111, -3px -3px 0 #fff;
        animation:
          rainbowCycle 4.5s linear infinite,
          chaoticBounce 2.8s ease-in-out infinite;
      }
      .back-btn {
        display: inline-block;
        padding: 0.9rem 1.8rem;
        background: #ffea00;
        color: #1d007d;
        border: 5px ridge #ff007f;
        font-family: "Comic Sans MS", "Comic Sans", cursive, sans-serif;
        font-size: 1.25rem;
        font-weight: 700;
        text-decoration: none;
        box-shadow: 6px 6px 0 #111;
      }
      .back-btn:hover {
        background: #39ff14;
      }
      @keyframes bgDrift {
        0% { background-position: 0% 50%; }
        50% { background-position: 100% 50%; }
        100% { background-position: 0% 50%; }
      }
      @keyframes rainbowCycle {
        0% { color: #ff0040; }
        17% { color: #ff8c00; }
        33% { color: #ffe600; }
        50% { color: #00ff66; }
        67% { color: #00d4ff; }
        83% { color: #b833ff; }
        100% { color: #ff0040; }
      }
      @keyframes chaoticBounce {
        0% { transform: scale(0.86) rotate(-8deg); }
        25% { transform: scale(1.16) rotate(7deg); }
        50% { transform: scale(0.92) rotate(-5deg); }
        75% { transform: scale(1.2) rotate(9deg); }
        100% { transform: scale(0.86) rotate(-8deg); }
      }
      @media (prefers-reduced-motion: reduce) {
        body {
          animation: none;
          background-position: 50% 50%;
        }
        .lmao-text {
          animation: none;
          color: #ffea00;
          transform: none;
        }
      }
    </style>
  </head>
  <body>
    <main class="meme-stage">
      <h1 class="lmao-text">LMAO DEK</h1>
    </main>
    <a class="back-btn" href="${escapeHtml(homeUrl)}">Back to WuzzFeed</a>
  </body>
</html>`)
})

app.listen(port, '127.0.0.1', () => {
  console.log(`WuzzFeed API running on http://127.0.0.1:${port}`)
})
