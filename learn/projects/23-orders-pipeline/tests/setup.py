import sqlite3


def equal(actual, expected, what=""):
    assert actual == expected, f"{what + ': ' if what else ''}expected {expected!r}, but got {actual!r}"


def read(*lines):
    from pipeline.read import read_orders
    with open("test.csv", "w", encoding="utf-8") as file:
        file.write("\n".join(["order_id,date,country,amount,updated_at", *lines]) + "\n")
    return read_orders("test.csv")


def order(id="A", date="2026-12-01", country="IN", cents=100, updated="2026-12-01T10:00:00"):
    return {"id": id, "date": date, "country": country, "cents": cents, "updated": updated}


def database():
    return sqlite3.connect(":memory:")


def rows(connection):
    return connection.execute("SELECT id, date, country, cents, updated FROM orders ORDER BY id").fetchall()

