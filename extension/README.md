# JobBoost AI Browser Extension

Chrome extension (Manifest V3) that lets you extract and analyze job descriptions from any job listing page.

## Features
- One-click extraction of job data from the current tab
- Manual paste fallback for copy-protected pages
- Extracts: job title, company, location, and normalized job description
- Persists your API URL and auth token in Chrome storage

## Setup

1. Open Chrome → `chrome://extensions/` → Enable Developer Mode
2. Click "Load unpacked" → select this `extension/` folder
3. Click the extension icon, enter your JobBoost AI API URL (`http://localhost:8001` in Docker dev) and credentials

## Development (production API)

Update the `host_permissions` in `manifest.json` to include your deployed API URL.
