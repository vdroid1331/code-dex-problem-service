# test: Orders are in the table
from pipeline.load import load
db = database()
load(db, [order("A"), order("B", cents=5)])
equal(rows(db), [("A", "2026-12-01", "IN", 100, "2026-12-01T10:00:00"), ("B", "2026-12-01", "IN", 5, "2026-12-01T10:00:00")])
# test: Loading the same again changes nothing
from pipeline.load import load
db = database()
for _ in range(2):
    load(db, [order("A"), order("B")])
equal(len(rows(db)), 2, "Rows")
# test: A newer version replaces the old one, and an older one doesn't
from pipeline.load import load
db = database()
load(db, [order("A", cents=1, updated="2026-12-02T10:00:00")])
load(db, [order("A", cents=2, updated="2026-12-03T10:00:00")])
equal(rows(db)[0][3], 2, "After a newer one")
load(db, [order("A", cents=3, updated="2026-12-01T10:00:00")])
equal(rows(db)[0][3], 2, "After an older one")
# test: If one order fails, none of them is there
from pipeline.load import load
db = database()
load(db, [order("A")])
try:
    load(db, [order("B"), order("C", cents=object())])
except Exception:
    pass
else:
    raise AssertionError("An order that can't be saved has to be an error")
equal([row[0] for row in rows(db)], ["A"])
# test: It is saved for others, too
from pipeline.load import load
db = sqlite3.connect("test.db")
load(db, [order("A")])
equal(len(rows(sqlite3.connect("test.db"))), 1, "Rows that another connection sees")
