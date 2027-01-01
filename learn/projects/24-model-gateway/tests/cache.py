# test: The same question is only asked once
model = Model("one", "two")
g = gateway(model)
equal([g.ask("What is  a\n tree?"), g.ask(" What is a tree? "), g.ask("What is a heap?")], ["one", "one", "two"])
# test: After some time, it's asked again
model = Model("one", "two")
g = gateway(model, cache_seconds=60)
g.ask("hi")
clock.time += 59
equal(g.ask("hi"), "one", "After 59 seconds")
clock.time += 2
equal(g.ask("hi"), "two", "After 61 seconds")
# test: Errors aren't kept
model = Model(BadRequest(), "fine")
g = gateway(model)
raises(BadRequest, lambda: g.ask("hi"))
equal(g.ask("hi"), "fine")
# test: The one that wasn't used for the longest time goes first
model = Model()
g = gateway(model, cache_size=2)
for prompt in ["a", "b", "a", "c", "a", "b"]:
    g.ask(prompt)
equal(model.prompts, ["a", "b", "c", "b"], "What the model was asked")
