# test: Who has no tokens left isn't served, and the model isn't asked
model = Model(tokens=60)
g = gateway(model, daily_tokens=100)
g.ask("a", "ann")
g.ask("b", "ann")
raises(OverBudget, lambda: g.ask("c", "ann"))
equal(len(model.prompts), 2, "Calls of the model")
equal(g.ask("c", "bob"), "ok", "Another user")
# test: Answers from the cache are free, even without tokens
g = gateway(Model(tokens=100), daily_tokens=100)
g.ask("a", "ann")
equal(g.ask("a", "ann"), "ok")
g.ask("a", "bob")
equal(g.ask("b", "bob"), "ok", "bob has spent nothing yet")
# test: The next day, everybody has tokens again
g = gateway(Model(tokens=100), daily_tokens=100)
clock.time += 86_000
g.ask("a", "ann")
raises(OverBudget, lambda: g.ask("b", "ann"))
clock.time += 500
equal(g.ask("b", "ann"), "ok")
# test: Without a limit, nobody is stopped
g = gateway(Model(tokens=10**9))
for i in range(5):
    equal(g.ask(f"question {i}"), "ok")
