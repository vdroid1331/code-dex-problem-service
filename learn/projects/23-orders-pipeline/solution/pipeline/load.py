TABLE = """
CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    country TEXT NOT NULL,
    cents INTEGER NOT NULL,
    updated TEXT NOT NULL
)
"""
SAVE = """
INSERT INTO orders VALUES (:id, :date, :country, :cents, :updated)
ON CONFLICT (id) DO UPDATE SET date = excluded.date, country = excluded.country, cents = excluded.cents, updated = excluded.updated
WHERE excluded.updated > orders.updated
"""


def load(connection, orders):
    """Writes the orders into the table "orders": all of them, or none."""
    with connection:
        connection.execute(TABLE)
        connection.executemany(SAVE, orders)
