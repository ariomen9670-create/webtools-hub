# WebTools Hub

[![Visit Live Site](https://img.shields.io/badge/Live%20Site-GitHub%20Pages-2ea44f?style=flat-square&logo=github)](https://ariomen9670-create.github.io/webtools-hub/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](./LICENSE)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6%20Modules-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20%20(tests)-339933?style=flat-square&logo=node.js&logoColor=white)

A fast, privacy-first, all-in-one online utility platform built with **HTML5, CSS3, and vanilla JavaScript (ES6 modules)**. No installation, no account, no backend, and zero runtime CDN requests. Every input and file is processed locally in your browser and never uploaded.

**Visit Site:** [https://ariomen9670-create.github.io/webtools-hub/](https://ariomen9670-create.github.io/webtools-hub/)

## Table of Contents

- [Features](#features)
- [Tools Included](#tools-included)
- [Quick Start](#quick-start)
- [Running Tests](#running-tests)
- [Architecture & Adding a New Tool](#architecture--adding-a-new-tool)
- [Key Design Decisions](#key-design-decisions)
- [Contributing](#contributing)
- [Licenses](#licenses)
- [Author](#author)

## Features

- **15 browser-based utility tools** across 5 categories, each lazy-loaded as its own ES6 module
- **Live search** (`/` keyboard shortcut to focus) across tool names, descriptions, categories, and keywords
- **Category filters** (`All`, `Favourites`, `Text`, `Developer`, `Security`, `Image`, `Everyday`) synced to the URL hash
- **Favourites** persisted locally via `localStorage` (`webtools-hub:favorites`)
- **Light & dark themes** respecting `prefers-color-scheme` with pre-paint initialization (no flash of wrong theme) and `localStorage` persistence
- **Copy & download controls** with accessible live-region toast notifications and safe Blob URL cleanup
- **Clear error states** using `role="alert"` inline feedback banners on empty or invalid inputs
- **404 handling** via both a standalone `404.html` page for static hosts and an in-app route view for unknown hash routes
- **Accessibility**: semantic landmarks, skip link, keyboard navigation, explicit `<label>` associations, visible `:focus-visible` outlines, WCAG-checked contrast, and `prefers-reduced-motion` support

## Tools Included

### Text (2)
- **Word Counter** — words, characters (with/without spaces), sentences, paragraphs, lines, reading & speaking time, top keyword frequencies, and `.txt` report export
- **Case Converter** — live conversion across 12 formats (`UPPERCASE`, `lowercase`, `Title Case`, `Sentence case`, `camelCase`, `PascalCase`, `snake_case`, `kebab-case`, `CONSTANT_CASE`, `dot.case`, `aLtErNaTiNg`, `iNVERSE cASE`)

### Developer (6)
- **JSON Formatter & Validator** — format (2 spaces / 4 spaces / tab), minify, recursive key sorting, structural stats, local `.json` upload, and line/column error reporting
- **Base64 Encode / Decode** — UTF-8 safe (`TextEncoder`/`TextDecoder`) standard and URL-safe variants with swap control
- **URL Encode / Decode** — component and full URI modes, `+` as space toggle, and parsed query parameter table
- **UUID Generator** — bulk RFC 4122 UUID v4 generation (1–100) via `crypto.randomUUID()` / `crypto.getRandomValues()` with uppercase, hyphen, brace, and URN options
- **SHA-256 Hash** — Web Crypto API (`crypto.subtle.digest`) digests for text or local files (hex lowercase, hex uppercase, Base64) plus checksum verification
- **Timestamp Converter** — live pausable Unix clock, seconds/milliseconds auto-detect, and conversion between Unix, ISO 8601, UTC, local time, and relative time

### Security (1)
- **Password Generator** — cryptographically secure generation strictly using `crypto.getRandomValues()` with rejection sampling (eliminates modulo bias), Fisher-Yates shuffle, guaranteed character-class inclusion, ambiguous-character exclusion, entropy meter, and batch generation (1–20)

### Image (2)
- **Image Compressor** — client-side HTML5 Canvas compression for PNG, JPEG, and WebP with quality control, optional max-width cap, side-by-side preview, exact byte savings, and object URL revocation
- **Image Resizer** — exact pixel resizing, aspect-ratio lock, percentage/dimension presets (`25%`, `50%`, `75%`, `1920×1080`, `1200×630`, `512×512`), and 10,000 px dimension guard

### Everyday (4)
- **QR Code Generator** — offline QR codes via vendored MIT `qrcode-generator` with UTF-8 support, L/M/Q/H error correction, custom size/quiet zone/colors, scanner contrast warning, and SVG/PNG download
- **Unit Converter** — bidirectional conversion across 8 categories (Length, Weight/Mass, Temperature, Data Storage SI + IEC, Area, Volume, Speed, Time), precision selector, and full reference table
- **Age Calculator** — exact years/months/days, totals (months/weeks/days/hours), birth weekday, next birthday countdown, and leap-year handling (Feb 29)
- **Color Converter** — native picker plus HEX/RGB/HSL/CMYK parsing, HSV/CMYK/HSL/RGB/HEX outputs, WCAG 2.1 contrast ratios against `#FFFFFF` and `#0F172A`, and `.css` token export

## Quick Start

Because WebTools Hub uses ES6 modules (`type="module"`), serve the directory over HTTP rather than opening `index.html` via `file://`.

```bash
# Option 1: Python 3 (built in)
python3 -m http.server 8080 --bind 127.0.0.1

# Option 2: npm script (runs the same Python static server)
npm start

# Option 3: Any static file server
npx serve .
```

Then open `http://127.0.0.1:8080` in your browser.

No build step or `npm install` is required to run the site.

## Running Tests

Unit tests use Node.js built-in test runner (`node >= 20`) with zero installed dev dependencies:

```bash
# Unit tests
npm test

# Unit tests with coverage report (excludes vendored qrcode-generator)
npm run test:coverage
```

End-to-end verification uses Python Playwright + Chromium:

```bash
npm run test:e2e
```

The E2E suite spins up a temporary loopback server, exercises all 15 tools (valid, empty, and invalid inputs), checks dark/light theme persistence, search, category filters, favourites persistence, `404.html` and unknown hash routes, mobile/desktop widths (320px, 768px, 1024px, 1440px), zero console errors, zero page errors, zero failed requests, and zero external network requests.

## Architecture & Adding a New Tool

```text
index.html                 SPA shell with strict CSP meta policy
404.html                   Standalone static 404 fallback page
styles/                    Design tokens, base reset, layout, reusable components
vendor/                    Vendored qrcode-generator@2.0.4 ES modules (MIT)
lib/                       Pure domain logic (zero DOM deps, unit-tested in Node)
src/
  theme-init.js            External pre-paint theme loader (strict CSP safe)
  main.js                  App shell, keyboard shortcuts, router wiring
  registry.js              Single source of truth for categories & lazy tool loaders
  core/                    DOM builder, icons, router, storage, clipboard, toast
  views/                   Home, Tool Shell, and in-app 404 views
  tools/<category>/        One isolated ES module per tool
tests/
  unit/                    Node --test unit suites
  e2e/                     Playwright E2E suite
```

To add a new tool:
1. Add pure calculation/validation helpers in `lib/<category>.js` and cover them with tests in `tests/unit/`.
2. Create `src/tools/<category>/<tool-id>.js` exporting `mount(container)` (optionally returning a cleanup function).
3. Add one metadata entry with a lazy `load: () => import(...)` function in `src/registry.js`.

## Key Design Decisions

- **Hash routing (`#/tool/<id>`) + standalone `404.html`**: works cleanly on any static host (including GitHub Pages) without server rewrite rules.
- **Zero `innerHTML` usage**: DOM nodes and icons are constructed via `document.createElement` / `document.createElementNS` (and `DOMParser` for QR SVG preview) to eliminate XSS risk.
- **Strict Content Security Policy**: `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self';` — external theme script avoids inline `<script>`. When deploying behind a web server or CDN, also set HTTP response headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and `frame-ancestors 'none'` in the CSP header).
- **Local system typography stack**: crisp sans and monospace system fonts eliminate external font requests, prevent FOIT/CLS, and keep the app functional offline.
- **Single accent color**: Cobalt blue (`#1D4ED8` light / `#60A5FA` dark) on neutral slate surfaces; semantic colors appear only for status feedback (valid, warning, error).
- **Browser safety limits**: Image files capped at 50 MB and 10,000 px dimensions; JSON uploads capped at 5 MB; SHA-256 file hashing capped at 200 MB to prevent tab memory exhaustion.
- **SHA-256 context note**: `crypto.subtle` requires a secure context (`https://`, `http://localhost`, or `http://127.0.0.1`). If unavailable, the tool shows a clear error message.

## Licenses

- **WebTools Hub**: [MIT License](./LICENSE)
- **Third-party open-source components**: see [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)
  - `qrcode-generator` v2.0.4 by Kazuhiko Arase — MIT License (`vendor/qrcode.mjs`, `vendor/qrcode_UTF8.mjs`)
  - Lucide icon SVG path definitions — ISC License (`src/core/icons.js`)

## Contributing

1. Fork the repository and create a feature branch (`git checkout -b feature/new-tool`).
2. Place pure logic in `lib/<category>.js` with unit tests under `tests/unit/`, and mount UI via `src/tools/<category>/<tool-id>.js` without `innerHTML` or external runtime requests.
3. Register the tool in `src/registry.js` and run `npm test` (and `npm run test:e2e` if Playwright is installed) before opening a pull request.

## Author

**Lalit Kumar** — [@ariomen9670-create](https://github.com/ariomen9670-create)

