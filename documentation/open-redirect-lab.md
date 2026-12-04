# WuzzFeed Open Redirect Lab Documentation (Vulnerable Version)

> **Scope & Safety Notice:** This document covers the intentionally vulnerable Open Redirect lab under `vulnerable/`. Redirect destinations are restricted to relative local paths or dedicated, isolated loopback lab services (`3001`, `5173`, `4173`). Remediation is intentionally deferred to the next phase.

---

## 1. Current Frontend and Backend Architecture

### Overview
- **Frontend (`vulnerable/frontend/`)**: React 19 + React Router v7 + Vite 8 application:
  - Routes in `vulnerable/frontend/src/App.jsx`:
    - `/` → `Home` (`vulnerable/frontend/src/pages/Home.jsx`)
    - `/quiz` → `Quiz` (`vulnerable/frontend/src/pages/Quiz.jsx`)
    - `/results` → `Results` (`vulnerable/frontend/src/pages/Results.jsx`)
  - In `vulnerable/frontend/vite.config.js`, `server.host` and `preview.host` are set to `'localhost'`, and `server.proxy['/api']` forwards `/api/*` to `http://127.0.0.1:3001` with `xfwd: true`.
  - **Vite Preview Proxy Verification:** Tested directly on `http://localhost:4173` (`vite preview --port 4173`); Vite `preview.proxy` inherits `server.proxy` by default and proxies `/api/share`, `/api/retake`, and `/api/mock-share` cleanly to Express `127.0.0.1:3001`.
- **Backend (`vulnerable/backend/`)**: Node.js + Express server (`vulnerable/backend/index.js`) bound exclusively to `127.0.0.1:3001`.
  - Endpoints: `/`, `/api/health`, `/api/share`, `/api/retake`, `/api/mock-share`, and `/api/dummy-target`.
  - `/api/share` and `/api/retake` respond with `HTTP/1.1 302 Found` and a `Location` header for clear HTTP request/response analysis.
- **Loopback Binding Verification (`netstat -ano`):**
  - Express backend: `127.0.0.1:3001` (`LISTENING`)
  - Vite dev server: `[::1]:5173` (`LISTENING`)
  - Vite preview server: `[::1]:4173` (`LISTENING`)
  - All services are bound strictly to loopback interfaces (`127.0.0.1` or `[::1]`).

---

## 2. Relevant File Paths and Complete Redirect-Related Code

### `vulnerable/frontend/vite.config.js`
```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: 'localhost',
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        xfwd: true,
      },
    },
  },
  preview: {
    host: 'localhost',
  },
})
```

### `vulnerable/frontend/src/pages/Results.jsx`
```jsx
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { characters } from '../characters'

export default function Results() {
    const [params] = useSearchParams()
    const id = params.get('character')
    const redirectOverride = params.get('redirect')
    const character = id === null
        ? characters[0]
        : characters.find((entry) => entry.id === id)

    if (!character) {
        return (
            <main className="quiz">
                <h1>Result not found</h1>
                <Link to="/quiz">Back to Quiz</Link>
            </main>
        )
    }

    return (
        <ResultCard
            key={character.id}
            character={character}
            redirectOverride={redirectOverride}
        />
    )
}

function ResultCard({ character, redirectOverride }) {
    const [shareStatus, setShareStatus] = useState('')
    const [photoFailed, setPhotoFailed] = useState(false)

    const defaultShareTarget = `/api/mock-share?character=${encodeURIComponent(character.id)}`
    const shareTarget = redirectOverride || defaultShareTarget
    const retakeTarget = redirectOverride || '/'

    const shareHref = `/api/share?character=${encodeURIComponent(character.id)}&redirect=${encodeURIComponent(shareTarget)}`
    const retakeHref = `/api/retake?redirect=${encodeURIComponent(retakeTarget)}`

    function handleShareClick() {
        const url = new URL('/results', window.location.origin)
        url.searchParams.set('character', character.id)

        if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(url.href).catch(() => {})
            setShareStatus('Result link copied.')
        } else {
            setShareStatus('Opening share page...')
        }
    }

    return (
        <main className="results">
            <section className="result-card" aria-labelledby="result-title">
                <div className="result-content">
                    <div className="photo-frame">
                        {character.photo && !photoFailed ? (
                            <img
                                className="result-photo"
                                src={character.photo}
                                alt={character.name}
                                onError={() => setPhotoFailed(true)}
                            />
                        ) : (
                            <div className="photo-placeholder">foto</div>
                        )}
                    </div>

                    <div className="result-text">
                        <h1 id="result-title">You got {character.name}</h1>
                        <p>{character.description || 'description'}</p>
                    </div>
                </div>

                <a className="share" href={shareHref} onClick={handleShareClick}>
                    Share your Result!
                </a>
                <p className="share-status" role="status">{shareStatus}</p>
            </section>

            <a className="action retake" href={retakeHref}>
                Retake Quiz <span aria-hidden="true">»</span>
            </a>
        </main>
    )
}
```

### `vulnerable/backend/index.js`
```js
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
```

---

## 3. How Share Result, Retake Quiz, and Quiz Reset Work

1. **Share Result (`Share your Result!` in `Results.jsx`)**:
   - Rendered as `<a className="share" href={shareHref} onClick={handleShareClick}>`.
   - `handleShareClick()` performs a non-blocking clipboard copy (`navigator.clipboard.writeText`) of `/results?character=<id>` and sets `shareStatus`, while allowing the browser to follow `href`:
     `/api/share?character=<id>&redirect=%2Fapi%2Fmock-share%3Fcharacter%3D<id>`.
   - Express validates `character` against the 6 existing characters (`finn`, `raya`, `nirmala`, `joanna`, `thalita`, `kallita`) and responds with `302 Found` (`Location: /api/mock-share?character=<id>`).
   - `/api/mock-share` renders the character's display name, share link, and working **Back to Result** and **Back to Home** links.
2. **Retake Quiz (`Retake Quiz »` in `Results.jsx`) & Quiz State Reset**:
   - Rendered as `<a className="action retake" href={retakeHref}>` pointing to `/api/retake?redirect=%2F`.
   - Express responds with `302 Found` (`Location: /`), performing a full navigation back to the WuzzFeed homepage.
   - In `Quiz.jsx`, `answers` is stored in local component state (`useState({})`), cleared on submission (`setAnswers({})`), and re-initialized empty whenever `/quiz` mounts. Retaking via `/api/retake` reloads the SPA at `/`, resetting all quiz answers and scores.
3. **Optional `redirect` Parameter Forwarding on `/results`**:
   - If `/results?character=finn&redirect=<target>` is opened, `redirectOverride` populates the `redirect` parameter in both `shareHref` and `retakeHref`.

---

## 4. Current Redirect Validation and Safety Restrictions

`resolveLocalRedirect(rawTarget, fallbackPath)` applies these ordered checks:

1. **Empty Fallback:** Empty/missing `redirect` uses `fallbackPath` (`/api/mock-share?character=<id>` or `/`).
2. **Control Character & Backslash Rejection:** Rejects `\r`, `\n`, `\0`, and any `\` before `?`/`#` (`400 Bad Request`) without silent normalization.
3. **Ambiguous Leading Slashes:** Rejects 3+ leading slashes (`///...`, `400 Bad Request`).
4. **URL Parsing:** Parses with `new URL(candidate, 'http://127.0.0.1:3001')`; malformed inputs return `400`.
5. **Scheme & Userinfo Checks:** Allows `http:`/`https:` schemes only and rejects `username`/`password` (`400`).
6. **Dedicated Isolated Lab Service Check (`ALLOWED_LAB_ORIGINS`):** Allows only `http://` origins on ports `3001`, `5173`, and `4173` for `127.0.0.1`, `localhost`, and `[::1]` (`parsed.origin`). Non-lab local ports (e.g., `8080`), HTTPS on localhost, and external domains all return `400`.
7. **Consistent `Location` Emission:**
   - Single-slash relative inputs emit `${parsed.pathname}${parsed.search}${parsed.hash}` (re-verified to start with single `/`).
   - Absolute/protocol-relative lab URLs emit `parsed.href`.

---

## 5. Actual HTTP Requests, Responses, Status Codes, and `Location` Headers

Executed locally via `curl.exe -s -i` against live Express (`127.0.0.1:3001`), Vite Dev (`localhost:5173`), and Vite Preview (`localhost:4173`):

- **R1 (`GET http://127.0.0.1:3001/`)** → `HTTP/1.1 302 Found`, `Location: http://localhost:5173/`
- **R2 (`GET http://127.0.0.1:3001/api/mock-share?character=thalita`)** → `HTTP/1.1 200 OK`; links: `http://localhost:5173/results?character=thalita` and `http://localhost:5173/`
- **R3 (`GET http://localhost:5173/api/mock-share?character=thalita`)** → `HTTP/1.1 200 OK`; links: `/results?character=thalita` and `/` (relative via Vite `xfwd: true`)
- **R4 (`GET http://localhost:4173/api/mock-share?character=thalita`)** → `HTTP/1.1 200 OK`; links: `/results?character=thalita` and `/`
- **R5 (`GET http://127.0.0.1:3001/api/dummy-target?probe=1`)** → `HTTP/1.1 200 OK`; link: `http://localhost:5173/`
- **R6 (`GET http://localhost:4173/api/share?character=raya`)** → `HTTP/1.1 302 Found`, `location: /api/mock-share?character=raya`
- **R7 (`GET http://localhost:4173/api/retake`)** → `HTTP/1.1 302 Found`, `location: /`
- **R8 (`GET http://localhost:5173/api/share?character=finn&redirect=http%3A%2F%2F127.0.0.1%3A3001%2Fapi%2Fdummy-target`)** → `HTTP/1.1 302 Found`, `location: http://127.0.0.1:3001/api/dummy-target`
- **R9 (`GET http://127.0.0.1:3001/api/retake?redirect=http://localhost:3001/api/dummy-target`)** → `HTTP/1.1 302 Found`, `Location: http://localhost:3001/api/dummy-target`
- **R10 (`GET http://127.0.0.1:3001/api/retake?redirect=http://127.0.0.1:8080/admin`)** → `HTTP/1.1 400 Bad Request`, `{"error":"Blocked by lab safety guard: destination must target an isolated lab service.","received":"http://127.0.0.1:8080/admin"}`
- **R11 (`GET http://127.0.0.1:3001/api/share?redirect=https://example.com`)** → `HTTP/1.1 400 Bad Request`, `{"error":"Blocked by lab safety guard: destination must target an isolated lab service.","received":"https://example.com"}`
- **R12 (`GET http://127.0.0.1:3001/api/retake?redirect=/\example.com`)** → `HTTP/1.1 400 Bad Request`, `{"error":"Blocked by lab safety guard: backslashes in redirect path/authority are not allowed.","received":"/\\example.com"}`
- **R13 (`GET http://127.0.0.1:3001/api/retake?redirect=///example.com`)** → `HTTP/1.1 400 Bad Request`, `{"error":"Malformed redirect path.","received":"///example.com"}`
- **R14 (`GET http://127.0.0.1:3001/api/retake?redirect=javascript:alert(1)`)** → `HTTP/1.1 400 Bad Request`, `{"error":"Only HTTP local service URLs or relative local paths are allowed.","received":"javascript:alert(1)"}`
- **R15 (`GET http://127.0.0.1:3001/api/share?character=unknown`)** → `HTTP/1.1 400 Bad Request`, `{"error":"Invalid character ID.","validCharacters":["finn","raya","nirmala","joanna","thalita","kallita"]}`
- **R16 (`GET http://127.0.0.1:3001/api/mock-share?character=unknown`)** → `HTTP/1.1 404 Not Found` HTML `"Result not found"` with link `http://localhost:5173/`

---

## 6. Expected vs. Actual Test Results

| ID | Test Case | Expected Result | Actual Result | Status |
| --- | --- | --- | --- | --- |
| R1 | Direct Express root `127.0.0.1:3001/` | Redirects to `http://localhost:5173/` | `302 Found`, `Location: http://localhost:5173/` | **PASS** |
| R2 | Mock Share direct on `:3001` | `200 OK` with `http://localhost:5173/...` links | `200 OK`, links to `http://localhost:5173/results?character=thalita` & `http://localhost:5173/` | **PASS** |
| R3 | Mock Share via Vite Dev `:5173` | `200 OK` with relative links | `200 OK`, links `/results?character=thalita` & `/` | **PASS** |
| R4 | Mock Share via Vite Preview `:4173` | `200 OK` with relative links | `200 OK`, links `/results?character=thalita` & `/` | **PASS** |
| R5 | Dummy Target direct on `:3001` | `200 OK` with `http://localhost:5173/` link | `200 OK`, link `http://localhost:5173/` | **PASS** |
| R6 | Normal `/api/share` via Vite Preview `:4173` | `302 Found` to `/api/mock-share?character=raya` | `302 Found`, `location: /api/mock-share?character=raya` | **PASS** |
| R7 | Normal `/api/retake` via Vite Preview `:4173` | `302 Found` to `/` | `302 Found`, `location: /` | **PASS** |
| R8 | Exploit `/api/share` to `:3001/api/dummy-target` via `:5173` | `302 Found` to `http://127.0.0.1:3001/api/dummy-target` | `302 Found`, `location: http://127.0.0.1:3001/api/dummy-target` | **PASS** |
| R9 | Exploit `/api/retake` to `localhost:3001/api/dummy-target` | `302 Found` to `http://localhost:3001/api/dummy-target` | `302 Found`, `Location: http://localhost:3001/api/dummy-target` | **PASS** |
| R10 | Block non-lab local port (`127.0.0.1:8080`) | `400 Bad Request` | `400 Bad Request` | **PASS** |
| R11 | Block external `https://example.com` | `400 Bad Request` | `400 Bad Request` | **PASS** |
| R12 | Block backslash authority `/\example.com` | `400 Bad Request` | `400 Bad Request` | **PASS** |
| R13 | Block triple slash `///example.com` | `400 Bad Request` | `400 Bad Request` | **PASS** |
| R14 | Block `javascript:alert(1)` | `400 Bad Request` | `400 Bad Request` | **PASS** |
| R15 | Invalid `character` on `/api/share` | `400 Bad Request` JSON | `400 Bad Request` JSON | **PASS** |
| R16 | Invalid `character` on `/api/mock-share` | `404 Not Found` HTML | `404 Not Found` HTML with `Back to Home` link | **PASS** |
| Sockets | Loopback-only binding check | All listeners on `127.0.0.1` or `[::1]` | `127.0.0.1:3001`, `[::1]:4173`, `[::1]:5173` | **PASS** |
| Build | `oxlint` and `vite build` | 0 warnings/errors, clean bundle | `oxlint`: 0 warnings, 0 errors; `vite build`: 67 modules built | **PASS** |
| B1 | Browser E2E: Home → Quiz (9 questions) → Result Page | All 9 questions selectable, score computed, Result Page renders photo | Chrome remote debugging unavailable (`DevToolsActivePort` not found) | **UNVERIFIED** |
| B2 | Browser E2E: Click **Share your Result!** → Mock Share Page | `302` via `/api/share` opens `/api/mock-share?character=...` | Chrome remote debugging unavailable; HTTP `302` & HTML verified via `curl.exe` (`R3`, `HTTP2`, `HTTP6`) | **UNVERIFIED** (UI) / **PASS** (HTTP) |
| B3 | Browser E2E: Clipboard contains result URL | `navigator.clipboard.writeText` copies `/results?character=<id>` | Chrome remote debugging unavailable; async clipboard write may race with `<a href>` navigation | **UNVERIFIED** |
| B4 | Browser E2E: **Back to Result** & **Back to Home** in browser | Navigates back to `/results?character=...` and `/` | Chrome remote debugging unavailable; link HTML verified in `R2`, `R3`, `R4`, `R5`, `HTTP6`, `HTTP7` | **UNVERIFIED** (UI) / **PASS** (HTML) |
| B5 | Browser E2E: **Retake Quiz** resets previous answers & scores | `302` via `/api/retake` reloads `/`; next `/quiz` has empty answers | Chrome remote debugging unavailable; `302 Location: /` verified (`R7`, `HTTP3`), reset verified by code inspection | **UNVERIFIED** (UI) / **PASS** (HTTP) |

---

## 7. Security Weaknesses, Root Causes, and Vulnerability Status

- **Intended Vulnerability Status:** **Present (Confirmed in R8 & R9).**
  - `/api/share` and `/api/retake` still accept an arbitrary `redirect` parameter and emit `302 Found` to untrusted paths or cross-port origins within the isolated lab (`127.0.0.1:3001/api/dummy-target`, `localhost:3001/api/dummy-target`).
  - `Results.jsx` still forwards `?redirect=` from the Result Page query string into the **Share your Result!** and **Retake Quiz »** `href` targets.
- **Root Cause & Potential Impact:**
  - Server-side handlers validate only the **lab safety boundary** (loopback lab origins/HTTP/no backslashes/no userinfo) instead of enforcing application route allowlists (`/` for retake, `/api/mock-share` for share) and same-origin relative path constraints. In an unguarded environment, this CWE-601 flaw would allow attackers to redirect victims from trusted WuzzFeed links to external phishing sites.
- **Unintended Vulnerabilities / Edge Notes:**
  - None observed in tested inputs: `escapeHtml()` neutralizes HTML injection on `/api/mock-share` and `/api/dummy-target`, character IDs are validated against the 6 characters, and safety guard checks (`R10`–`R14`) showed no bypasses.

---

## 8. Remaining Limitations

1. **Direct `:3001` Fallback Origin Assumes Port `5173`:** When `/api/mock-share` or `/api/dummy-target` is opened directly on port `3001` (not via Vite `:5173` or `:4173`), `FRONTEND_FALLBACK_ORIGIN` points to `http://localhost:5173`. If only `vite preview` (`4173`) is running and `5173` is stopped, direct `:3001` fallback links still target `:5173` (whereas requests arriving through `:4173` keep relative links on `:4173`).
2. **Loopback Interface Difference on Windows (`[::1]` vs `127.0.0.1`):** With `host: 'localhost'`, Vite binds `[::1]:5173` / `[::1]:4173` on this machine, so `http://localhost:5173/` succeeds (`200 OK`) while `http://127.0.0.1:5173/` refuses connection (`localhost` should be used for frontend URLs).
3. **Live Chrome UI Click-Through Unavailable (`B1`–`B5` Marked `UNVERIFIED`):** Browser DevTools testing could not connect to Chrome in this environment because `C:\Users\septi\AppData\Local\Google\Chrome\User Data\DevToolsActivePort` was absent (remote debugging disabled). Interactive DOM navigation, Retake Quiz state reset in-browser, and `navigator.clipboard.writeText()` completion before `<a href={shareHref}>` full-page unload remain unverified in a live browser.
4. **Potential Clipboard Race on Navigation:** Because `Share your Result!` is an `<a href={shareHref}>` with a non-blocking `onClick` clipboard write, fast full-page navigation to `/api/share` could preempt the asynchronous `navigator.clipboard.writeText()` promise depending on browser timing/permissions (unverified without live Chrome).

---

## 9. Recommended Remediation for the Next Phase (Not Implemented Yet)

1. Remove arbitrary `redirect` URL acceptance from `/api/share` and `/api/retake` (or enforce an explicit internal route allowlist: `/api/mock-share` for share and `/` for retake).
2. Reject all absolute URLs, protocol-relative URLs (`//`), and cross-port redirects in the `remediated/` backend.
3. Remove `redirectOverride` (`params.get('redirect')`) from `remediated/` `Results.jsx`.

---

## 10. Verified Findings vs. Assumptions

- **Verified:** All code snippets, `netstat -ano` loopback bindings (`127.0.0.1:3001`, `[::1]:4173`, `[::1]:5173`), `curl.exe -s -i` HTTP `302`/`400`/`404`/`200` responses (`R1`–`R16`), `vite preview` proxy inheritance (`R4`, `R6`, `R7`), `oxlint`, and `vite build`.
- **Unverified at Runtime:** Interactive Chrome click execution of `handleShareClick()` (`navigator.clipboard.writeText` before full-page navigation) and `Quiz.jsx` browser-back reset; `Quiz.jsx` reset behavior is verified by code inspection (`useState({})` on mount and `setAnswers({})` on submit).
