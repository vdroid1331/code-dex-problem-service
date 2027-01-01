QUERY = """
WITH months AS (
    SELECT country, substr(date, 1, 7) AS month, COUNT(*) AS orders, SUM(cents) AS cents
    FROM orders
    GROUP BY country, month
)
SELECT country, month, orders, cents, SUM(cents) OVER (PARTITION BY country ORDER BY month) AS total_cents
FROM months
ORDER BY country, month
"""


def report(connection):
    """What was sold in each country and month, with a running total."""
    cursor = connection.execute(QUERY)
    names = [column[0] for column in cursor.description]
    return [dict(zip(names, row)) for row in cursor]
