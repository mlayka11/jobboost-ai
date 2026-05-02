# JobBoost AI Browser Extension

Chrome extension (Manifest V3) that lets you extract and analyze job descriptions from any job listing page.

## Features
- One-click extraction of job data from the current tab
- Manual paste fallback for copy-protected pages
- Extracts: title, company, location, salary, experience, skills, summary
- Persists your API URL and auth token in Chrome storage

## Setup

1. Add PNG icons to `icons/` named `icon16.png`, `icon48.png`, `icon128.png`
2. Open Chrome → `chrome://extensions/` → Enable Developer Mode
3. Click "Load unpacked" → select this `extension/` folder
4. Click the extension icon, enter your JobBoost AI API URL and credentials

## Development (production API)

Update the `host_permissions` in `manifest.json` to include your deployed API URL.
