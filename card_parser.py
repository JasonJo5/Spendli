# ---------- card message parser ----------
# Reads a Korean card approval text message, e.g.
#   [Web발신] 현대카드 승인 12,500원 일시불 12/03 12:41 GS25 우송대점

import re
from datetime import date

CATEGORY_RULES = [
    (r"GS25|CU|세븐일레븐|이마트24|편의점|스타벅스|STARBUCKS|이디야|메가커피|투썸|커피|배달의민족|배민|쿠팡이츠|요기요|맥도날드|버거킹|식당|김밥|치킨|lunch|dinner|coffee|점심|저녁", "food"),
    (r"카카오T|티머니|T-?MONEY|코레일|KTX|SRT|택시|버스|지하철|bus|taxi", "transport"),
    (r"쿠팡|COUPANG|다이소|DAISO|무신사|올리브영|11번가|G마켓", "shopping"),
    (r"CGV|롯데시네마|메가박스|노래|PC방|넷플릭스|movie", "fun"),
    (r"약국|병원|의원|치과|pharmacy", "health"),
    (r"SKT|LG ?U\+|유플러스|한국전력|도시가스|관리비|통신", "bills"),
]

KNOWN_SHOPS = r"GS25|CU|세븐일레븐|이마트24|스타벅스|이디야|메가커피|투썸플레이스|배달의민족|쿠팡이츠|카카오T|티머니|코레일|쿠팡|다이소|무신사|올리브영|CGV|롯데시네마|메가박스|맥도날드|버거킹"


class ParseError(ValueError):
    pass


def guess_category(text):
    for pattern, cat in CATEGORY_RULES:
        if re.search(pattern, text, re.IGNORECASE):
            return cat
    return "other"


def parse_message(text, today=None):
    today = today or date.today()
    text = (text or "").strip()
    if not text:
        raise ParseError("The message is empty.")
    if "취소" in text:
        raise ParseError("This looks like a cancelled payment (취소), so nothing was added.")

    lines = [line.strip() for line in text.splitlines() if line.strip()]

    # amount: first "12,500원", skipping running totals and limits
    amount = None
    for line in lines:
        if re.search(r"누적|잔액|한도", line):
            continue
        m = (re.search(r"([\d,]+)\s*원", line)
             or re.search(r"KRW\s*([\d,]+)", line, re.IGNORECASE)
             or re.search(r"₩\s*([\d,]+)", line))
        if m:
            amount = int(m.group(1).replace(",", ""))
            break
    if not amount:
        raise ParseError("No amount found. The message should contain something like 12,500원.")

    # date and time, e.g. 12/03 12:41
    day = today
    dm = re.search(r"(\d{1,2})/(\d{1,2})", text)
    if dm:
        try:
            day = date(today.year, int(dm.group(1)), int(dm.group(2)))
            if day > today:
                day = day.replace(year=today.year - 1)
        except ValueError:
            day = today
    tm = re.search(r"(\d{1,2}):(\d{2})", text)

    # shop: the line after the date/time line, or a known shop name
    shop = ""
    last = -1
    for i, line in enumerate(lines):
        if re.search(r"\d{1,2}/\d{1,2}|\d{1,2}:\d{2}", line):
            last = i
    if 0 <= last < len(lines) - 1 and not re.search(r"누적|잔액", lines[last + 1]):
        shop = lines[last + 1]
    if not shop:
        known = re.search(KNOWN_SHOPS, text, re.IGNORECASE)
        shop = known.group(0) if known else ""
    shop = re.sub(r"\s+", " ", shop or "Card payment")[:40]

    card = re.search(r"([가-힣A-Z]+카드)", text)

    return {
        "amount": amount,
        "date": day.isoformat(),
        "time": f"{tm.group(1)}:{tm.group(2)}" if tm else "",
        "merchant": shop,
        "cat": guess_category(text),
        "card": card.group(1) if card else "Card",
    }
