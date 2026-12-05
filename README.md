# Spendly

A simple personal expense tracker for iPhone, made as a web app (PWA).
Google Cloud Programming – Project 4: Personal Expense Tracker.

Live: https://jasonjo5.github.io/Spendly/

## Features

- Add an expense in 3 steps: amount → category → details
- Monthly total, budget, daily allowance and pace
- History with calendar and search
- Analysis by category, category limits, last 6 months
- Recurring bills added automatically on their day
- Simple login (demo), profile with avatar, country, birth date, gender, profession
- 4 languages (English, 한국어, Indonesia, 中文) and 4 currencies
- Works offline and can be added to the iPhone Home Screen

## Files

| File | What it is |
| --- | --- |
| `index.html` | page and all screens (template) |
| `style.css` | styles and animations |
| `view.js` | small template renderer on top of Preact |
| `app.js` | app logic, storage, login |
| `sw.js` | offline cache |
| `manifest.webmanifest` | Home Screen app info |
| `preact.min.js` | Preact 10 (MIT) |

## Run locally

```
python3 -m http.server 8000
```

Open http://localhost:8000

## Deploy

GitHub Pages deploys automatically on every push to `main`.

## Note

This is a demo. Data and the login are saved only in your browser (localStorage), not on a server.
