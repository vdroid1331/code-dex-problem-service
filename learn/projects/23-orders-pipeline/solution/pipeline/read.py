import csv
from datetime import datetime
from decimal import Decimal, InvalidOperation


def to_date(text):
    for form in ("%Y-%m-%d", "%d/%m/%Y"):
        try:
            return datetime.strptime(text, form).date().isoformat()
        except ValueError:
            pass
    return None


def to_cents(text):
    """A whole number, because 0.1 + 0.2 isn't 0.3 with floats."""
    try:
        amount = Decimal(text.replace(",", ""))
    except InvalidOperation:
        return None
    return int(amount * 100) if amount.is_finite() else None


def read_orders(path):
    """All orders of a file, as dicts with id, date, country, cents and updated."""
    with open(path, newline="", encoding="utf-8") as file:
        rows = [{key: (value or "").strip() for key, value in row.items()} for row in csv.DictReader(file)]
    return [
        {
            "id": row["order_id"] or None,
            "date": to_date(row["date"]),
            "country": row["country"].upper() or None,
            "cents": to_cents(row["amount"]),
            "updated": row["updated_at"],
        }
        for row in rows
    ]
