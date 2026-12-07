# Spendly

Personal expense tracker made for Google Cloud Programming (Project 4).

## Architecture

```
Browser (HTML/CSS/JS) → Flask API on Cloud Run (Python) → Firestore
iPhone Shortcut ──────→ Flask API
```

Login uses Firebase Authentication.

## Features

- Add, edit and delete expenses
- Monthly total, budget and daily average
- History with calendar and search
- Spending by category
- Card text message reader
- CSV export
- iPhone Shortcut quick add
- Input validation and error handling on the server

## Files

| File | Description |
| --- | --- |
| main.py | Flask routes |
| checks.py | Input validation |
| card_parser.py | Card message parser |
| store.py | Firestore functions |
| stop_billing.py | Cloud Function that turns off billing when the budget is reached |
| test_api.py | Tests |
| index.html, style.css, app.js, view.js, cloud.js | Web app |

## Run locally

```
pip install -r requirements.txt
python main.py
```

## Test

```
pip install pytest
python -m pytest
```

## Deploy

```
gcloud run deploy spendly --source . --region asia-northeast3 --allow-unauthenticated --min-instances 0 --max-instances 1 --memory 512Mi
```

Live: https://spendly-580022931060.asia-northeast3.run.app
