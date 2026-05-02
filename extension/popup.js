// ── State ──────────────────────────────────────────────────────────────────────
let apiUrl = 'http://localhost:8000'
let token = null
let userEmail = null

// ── DOM ────────────────────────────────────────────────────────────────────────
const loginSection = document.getElementById('login-section')
const mainSection = document.getElementById('main-section')
const loginError = document.getElementById('login-error')
const mainError = document.getElementById('main-error')
const loading = document.getElementById('loading')
const results = document.getElementById('results')
const manualInput = document.getElementById('manual-input')

// ── Init ───────────────────────────────────────────────────────────────────────
chrome.storage.local.get(['token', 'email', 'apiUrl'], (data) => {
  if (data.apiUrl) {
    apiUrl = data.apiUrl
    document.getElementById('api-url').value = apiUrl
  }
  if (data.token) {
    token = data.token
    userEmail = data.email || ''
    showMain()
  } else {
    showLogin()
  }
})

// ── Auth ───────────────────────────────────────────────────────────────────────
document.getElementById('login-btn').addEventListener('click', async () => {
  const btn = document.getElementById('login-btn')
  const email = document.getElementById('login-email').value.trim()
  const password = document.getElementById('login-password').value
  apiUrl = document.getElementById('api-url').value.trim().replace(/\/$/, '')

  if (!email || !password) {
    showError(loginError, 'Please enter email and password.')
    return
  }

  btn.disabled = true
  btn.textContent = 'Signing in…'
  clearError(loginError)

  try {
    const res = await fetch(`${apiUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.detail || 'Login failed')

    token = data.access_token
    userEmail = email
    chrome.storage.local.set({ token, email, apiUrl })
    showMain()
  } catch (e) {
    showError(loginError, e.message)
  } finally {
    btn.disabled = false
    btn.textContent = 'Sign In'
  }
})

// ── Sign out ───────────────────────────────────────────────────────────────────
document.getElementById('signout-btn').addEventListener('click', () => {
  chrome.storage.local.remove(['token', 'email'])
  token = null
  userEmail = null
  results.style.display = 'none'
  results.innerHTML = ''
  showLogin()
})

// ── Extract from page ──────────────────────────────────────────────────────────
document.getElementById('extract-btn').addEventListener('click', async () => {
  clearError(mainError)
  results.style.display = 'none'
  results.innerHTML = ''

  let pageText = ''
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    const injected = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => document.body.innerText,
    })
    pageText = injected[0]?.result || ''
  } catch {
    showError(mainError, 'Cannot read this page. Try pasting the job description manually.')
    return
  }

  if (!pageText.trim()) {
    showError(mainError, 'Page has no readable text. Try the manual paste option.')
    return
  }

  await analyzeText(pageText.slice(0, 12000))
})

// ── Manual paste ───────────────────────────────────────────────────────────────
document.getElementById('toggle-manual-btn').addEventListener('click', () => {
  const isVisible = manualInput.style.display !== 'none'
  manualInput.style.display = isVisible ? 'none' : 'block'
  document.getElementById('toggle-manual-btn').textContent = isVisible
    ? 'Paste job description manually'
    : 'Hide manual input'
})

document.getElementById('analyze-manual-btn').addEventListener('click', async () => {
  const text = document.getElementById('manual-text').value.trim()
  if (!text) {
    showError(mainError, 'Please paste a job description first.')
    return
  }
  clearError(mainError)
  await analyzeText(text)
})

// ── API call ───────────────────────────────────────────────────────────────────
async function analyzeText(text) {
  loading.style.display = 'block'
  results.style.display = 'none'
  results.innerHTML = ''

  try {
    const res = await fetch(`${apiUrl}/api/v1/analyses/extract-job`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ raw_text: text }),
    })

    if (res.status === 401) {
      chrome.storage.local.remove(['token', 'email'])
      token = null
      showLogin()
      return
    }

    const data = await res.json()
    if (!res.ok) throw new Error(data.detail || 'Analysis failed')

    renderResults(data.result)
  } catch (e) {
    showError(mainError, e.message)
  } finally {
    loading.style.display = 'none'
  }
}

// ── Render results ─────────────────────────────────────────────────────────────
function renderResults(result) {
  results.innerHTML = ''

  const fields = [
    { key: 'title', label: 'Job Title' },
    { key: 'company', label: 'Company' },
    { key: 'location', label: 'Location' },
    { key: 'salary_range', label: 'Salary Range' },
    { key: 'experience_required', label: 'Experience Required' },
    { key: 'employment_type', label: 'Employment Type' },
  ]

  for (const { key, label } of fields) {
    if (result[key]) {
      results.innerHTML += `
        <div class="result-card">
          <div class="result-title">${label}</div>
          <div class="result-value">${escHtml(result[key])}</div>
        </div>`
    }
  }

  if (result.required_skills?.length) {
    const chips = result.required_skills.map((s) => `<span class="chip">${escHtml(s)}</span>`).join('')
    results.innerHTML += `
      <div class="result-card">
        <div class="result-title">Required Skills</div>
        <div class="chip-list">${chips}</div>
      </div>`
  }

  if (result.summary) {
    results.innerHTML += `
      <div class="result-card">
        <div class="result-title">Summary</div>
        <div class="result-value">${escHtml(result.summary)}</div>
      </div>`
  }

  results.style.display = 'block'
}

// ── Helpers ────────────────────────────────────────────────────────────────────
function showLogin() {
  loginSection.style.display = 'block'
  mainSection.style.display = 'none'
}

function showMain() {
  loginSection.style.display = 'none'
  mainSection.style.display = 'block'
  document.getElementById('user-email').textContent = userEmail || ''
}

function showError(el, msg) {
  el.innerHTML = `<div class="error-msg">${escHtml(msg)}</div>`
}

function clearError(el) {
  el.innerHTML = ''
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
