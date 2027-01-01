# test: If the first model is down, the second one answers
main, second = Model(Unavailable()), Model("from the second")
equal(gateway(main, fallback=second).ask("hi"), "from the second")
equal((len(main.prompts), len(second.prompts)), (4, 1), "Calls of both models")
# test: A wrong question doesn't go to the second one
second = Model()
raises(BadRequest, lambda: gateway(Model(BadRequest()), fallback=second).ask("hi"))
equal(len(second.prompts), 0, "Calls of the second model")
# test: After three failures in a row, the first one gets a rest
main = Model(Unavailable())
g = gateway(main, fallback=Model("second"))
for i in range(3):
    g.ask(f"question {i}")
calls, waits = len(main.prompts), len(clock.waits)
equal(g.ask("another"), "second")
equal((len(main.prompts), len(clock.waits)), (calls, waits), "Calls of the first model, and waits")
# test: After a minute, the first one is tried again
main = Model(*[Unavailable() for _ in range(12)], "first")
g = gateway(main, fallback=Model("second"))
for i in range(3):
    g.ask(f"question {i}")
clock.time += 61
equal([g.ask("x"), g.ask("y")], ["first", "first"])
# test: One answer in between starts the count again
down = [Unavailable() for _ in range(4)]
main = Model(*down, *down, "first", *down, "first again")
g = gateway(main, fallback=Model("second"))
equal([g.ask(str(i)) for i in range(5)], ["second", "second", "first", "second", "first again"])
