# ---------- input validation ----------
# Everything the app sends is checked here before it is saved.

import re
from datetime import date, timedelta

CATEGORIES = ["food", "transport", "shopping", "bills", "fun", "health", "other"]
CATEGORY_NAMES = {"food": "Food", "transport": "Transport", "shopping": "Shopping", "bills": "Bills",
                  "fun": "Fun", "health": "Health", "other": "Other"}
LANGUAGES = ["en", "ko", "id", "zh"]
CURRENCIES = ["KRW", "IDR", "CNY", "USD"]

MAX_AMOUNT = 100_000_000
MAX_EXPENSES = 5000


class InvalidInput(ValueError):
    pass


def text(value, limit, field):
    if value is None:
        return ""
    if not isinstance(value, str):
        raise InvalidInput(f"{field} must be text.")
    return value.strip()[:limit]


def whole_number(value, field, low=0, high=MAX_AMOUNT):
    if isinstance(value, bool):
        raise InvalidInput(f"{field} must be a number.")
    if isinstance(value, str):
        value = value.replace(",", "").replace("₩", "").strip()
    try:
        number = float(value)
    except (TypeError, ValueError):
        raise InvalidInput(f"{field} must be a number.")
    if number != int(number):
        raise InvalidInput(f"{field} must be a whole number.")
    number = int(number)
    if number < low or number > high:
        raise InvalidInput(f"{field} must be between {low:,} and {high:,}.")
    return number


def category(value):
    value = str(value or "").strip().lower()
    for cat_id, name in CATEGORY_NAMES.items():
        if value in (cat_id, name.lower()):
            return cat_id
    raise InvalidInput(f"Unknown category '{value}'. Use one of: {', '.join(CATEGORIES)}.")


def day(value, today):
    if not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
        raise InvalidInput("Date must look like 2026-12-08.")
    try:
        parsed = date.fromisoformat(value)
    except ValueError:
        raise InvalidInput("That date does not exist.")
    if parsed > today + timedelta(days=1):
        raise InvalidInput("Date can't be in the future.")
    if parsed.year < 2000:
        raise InvalidInput("Date is too old.")
    return value


def month(value):
    if not isinstance(value, str) or not re.fullmatch(r"\d{4}-(0[1-9]|1[0-2])", value):
        raise InvalidInput("Month must look like 2026-12.")
    return value


# ---------- one expense ----------

def expense(raw, today):
    if not isinstance(raw, dict):
        raise InvalidInput("Each expense must be an object.")
    cat = category(raw.get("cat"))
    clean = {
        "id": whole_number(raw.get("id"), "id", 1, 10**15),
        "amount": whole_number(raw.get("amount"), "Amount", 1),
        "cat": cat,
        "date": day(raw.get("date"), today),
        "note": text(raw.get("note"), 40, "Note") or CATEGORY_NAMES[cat],
        "src": raw.get("src") if raw.get("src") in ("manual", "card", "auto") else "manual",
        "via": text(raw.get("via"), 60, "via"),
    }
    for flag in ("rec", "excluded"):
        if raw.get(flag) is True:
            clean[flag] = True
    if isinstance(raw.get("ref"), str):
        clean["ref"] = raw["ref"][:40]
    if isinstance(raw.get("addedAt"), int):
        clean["addedAt"] = raw["addedAt"]
    return clean


def new_expense(raw, today):
    """An expense typed by the user (app or Shortcut): id and date can be missing."""
    raw = dict(raw or {})
    raw.setdefault("id", 1)
    raw["date"] = raw.get("date") or today.isoformat()
    return expense(raw, today)


# ---------- whole account data ----------

def account(raw, today):
    if not isinstance(raw, dict):
        raise InvalidInput("Data must be an object.")
    expenses = raw.get("expenses") or []
    if not isinstance(expenses, list) or len(expenses) > MAX_EXPENSES:
        raise InvalidInput(f"Expenses must be a list of at most {MAX_EXPENSES}.")

    clean = {
        "expenses": [expense(e, today) for e in expenses],
        "budget": whole_number(raw.get("budget", 600000), "Budget", 0, MAX_AMOUNT),
        "name": text(raw.get("name"), 24, "Name"),
        "email": text(raw.get("email"), 120, "Email").lower(),
        "lang": raw.get("lang") if raw.get("lang") in LANGUAGES else "en",
        "cur": raw.get("cur") if raw.get("cur") in CURRENCIES else "KRW",
        "alerts": raw.get("alerts") is not False,
        "installed": raw.get("installed") is True,
        "country": text(raw.get("country"), 2, "Country"),
        "birth": text(raw.get("birth"), 10, "Birth date"),
        "gender": text(raw.get("gender"), 1, "Gender"),
        "job": text(raw.get("job"), 20, "Profession"),
    }
    if clean["birth"]:
        day(clean["birth"], today)

    sc = raw.get("scDone") or {}
    clean["scDone"] = {str(k)[:20]: v is True for k, v in sc.items()} if isinstance(sc, dict) else {}

    limits = raw.get("limits") or {}
    clean["limits"] = {category(k): whole_number(v, "Category limit", 0) for k, v in limits.items()} if isinstance(limits, dict) else {}

    clean["favs"] = []
    for f in (raw.get("favs") or [])[:20]:
        clean["favs"].append({"note": text(f.get("note"), 40, "Favorite"),
                              "amount": whole_number(f.get("amount"), "Favorite amount", 1),
                              "cat": category(f.get("cat"))})

    clean["recurring"] = []
    for r in (raw.get("recurring") or [])[:30]:
        clean["recurring"].append({"id": whole_number(r.get("id"), "id", 1, 10**15),
                                   "name": text(r.get("name"), 40, "Recurring name"),
                                   "amount": whole_number(r.get("amount"), "Recurring amount", 1),
                                   "day": whole_number(r.get("day"), "Day", 1, 31),
                                   "cat": category(r.get("cat")),
                                   "on": r.get("on") is not False})

    av = raw.get("av") or {}
    if isinstance(av, dict) and av.get("k") in ("c", "e", "p"):
        clean["av"] = {"k": av["k"], "c": whole_number(av.get("c", 0), "Avatar", 0, 10)}
        if av["k"] == "e":
            clean["av"]["e"] = text(av.get("e"), 8, "Avatar")
        if av["k"] == "p":
            src = av.get("src") or ""
            if not (isinstance(src, str) and src.startswith("data:image/") and len(src) < 300_000):
                raise InvalidInput("Profile photo is too big.")
            clean["av"]["src"] = src
    return clean
