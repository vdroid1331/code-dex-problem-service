# test: After two failures, the third try counts
model = Model(Unavailable(), RateLimited(), "hello")
equal(gateway(model).ask("hi"), "hello")
equal(clock.waits, [1, 2], "The waits")
# test: It waits as long as the model says
model = Model(RateLimited(retry_after=7), Unavailable(), "hello")
equal(gateway(model).ask("hi"), "hello")
equal(clock.waits, [7, 2], "The waits")
# test: After four tries, it gives up with the last error
model = Model(Unavailable("1"), Unavailable("2"), Unavailable("3"), RateLimited())
raises(RateLimited, lambda: gateway(model).ask("hi"))
equal((len(model.prompts), clock.waits), (4, [1, 2, 4]), "Tries and waits")
# test: A wrong question isn't asked again
model = Model(BadRequest("too long"), "hello")
raises(BadRequest, lambda: gateway(model).ask("hi"))
equal((len(model.prompts), clock.waits), (1, []), "Tries and waits")
# test: A mistake in our own code isn't hidden by trying again
model = Model(KeyError("oops"))
raises(KeyError, lambda: gateway(model).ask("hi"))
equal(len(model.prompts), 1, "Tries")
