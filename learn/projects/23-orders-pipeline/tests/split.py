# test: Good orders stay as they are, in their order
from pipeline.split import split
orders = [order("B"), order("A", cents=0)]
equal(split(orders), (orders, []))
# test: Broken ones are rejected, and say why
from pipeline.split import split
broken = [order(None), order("B", date=None), order("C", country=None), order("D", cents=None), order("E", cents=-1)]
good, rejected = split([*broken, order("F")])
equal([o["id"] for o in good], ["F"])
equal([o["id"] for o in rejected], [None, "B", "C", "D", "E"])
assert all(isinstance(o.get("reason"), str) and o["reason"] for o in rejected), "Each rejected order needs a reason"
# test: Of several with the same id, the latest is good
from pipeline.split import split
good, rejected = split([order("A", cents=1, updated="2026-12-01T10:00:00"), order("A", cents=3, updated="2026-12-03T10:00:00"), order("A", cents=2, updated="2026-12-02T10:00:00")])
equal([o["cents"] for o in good], [3])
equal([(o["cents"], o["reason"]) for o in rejected], [(1, "duplicate"), (2, "duplicate")])
# test: A broken order doesn't win against a good one
from pipeline.split import split
good, rejected = split([order("A", cents=1), order("A", cents=-1, updated="2026-12-09T10:00:00")])
equal([o["cents"] for o in good], [1])
equal(len(rejected), 1, "Rejected orders")
# test: The orders that come in aren't changed
from pipeline.split import split
orders = [order("A", cents=-1), order("B")]
split(orders)
equal(orders, [order("A", cents=-1), order("B")])
