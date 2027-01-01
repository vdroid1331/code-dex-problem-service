# test: An order has the right keys and types
equal(read("A-1,2026-11-03,IN,80.50,2026-11-03T10:00:00"), [order("A-1", "2026-11-03", "IN", 8050, "2026-11-03T10:00:00")])
# test: Spaces go, countries are capital letters, and 31/12/2026 has the day first
found = read(" A-1 , 31/12/2026 , in ,1,2026-12-31T10:00:00", "A-2,02/03/2026,De,1,2026-03-02T10:00:00")
equal([(o["id"], o["date"], o["country"]) for o in found], [("A-1", "2026-12-31", "IN"), ("A-2", "2026-03-02", "DE")])
# test: Amounts with commas are right, to the cent
found = read('A,2026-12-01,IN,"1,234.50",x', "B,2026-12-01,IN,1.15,x", "C,2026-12-01,IN,300,x", "D,2026-12-01,IN,-5.10,x", "E,2026-12-01,IN,8.2,x")
equal([o["cents"] for o in found], [123450, 115, 30000, -510, 820])
assert all(type(o["cents"]) is int for o in found), "cents has to be an int"
# test: What can't be read is None, and no order is left out
found = read(",2026-02-30,,free,x", "B,tomorrow,IN,NaN,x", "C,2026-12-01,IN,,x")
equal([(o["id"], o["date"], o["country"], o["cents"]) for o in found], [(None, None, None, None), ("B", None, "IN", None), ("C", "2026-12-01", "IN", None)])
