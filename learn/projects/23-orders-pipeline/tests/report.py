# test: Orders and amounts by country and month
from pipeline.load import load
from pipeline.report import report
db = database()
load(db, [order("A", "2026-11-30", cents=1), order("B", "2026-12-01", cents=2), order("C", "2026-12-31", cents=3), order("D", "2026-12-01", "DE", 10)])
equal([(r["country"], r["month"], r["orders"], r["cents"]) for r in report(db)], [("DE", "2026-12", 1, 10), ("IN", "2026-11", 1, 1), ("IN", "2026-12", 2, 5)])
# test: The total grows from month to month, and begins again in each country
from pipeline.load import load
from pipeline.report import report
db = database()
load(db, [order("A", "2025-12-01", cents=1), order("B", "2026-01-01", cents=2), order("C", "2026-03-01", cents=3), order("D", "2026-02-01", "US", 10)])
equal([(r["country"], r["month"], r["total_cents"]) for r in report(db)], [("IN", "2025-12", 1), ("IN", "2026-01", 3), ("IN", "2026-03", 6), ("US", "2026-02", 10)])
# test: All steps together, with the file of the shops
from pipeline.load import load
from pipeline.read import read_orders
from pipeline.report import report
from pipeline.split import split
orders = read_orders("data/orders.csv")
good, rejected = split(orders)
equal((len(orders), len(good), len(rejected)), (11, 6, 5), "All, good and rejected orders")
db = database()
load(db, good)
equal([list(r.values()) for r in report(db)], [["DE", "2026-12", 2, 34510, 34510], ["IN", "2026-11", 2, 133050, 133050], ["IN", "2026-12", 1, 2499, 135549], ["US", "2026-12", 1, 200000, 200000]])
