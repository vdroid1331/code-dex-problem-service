# A Gateway for Language Models
track: AI engineering
level: hard
hours: 16
skills: retries, caching, budgets, structured output
environment: python
run: python3 main.py
The layer between an app and the model it pays for: it waits and tries again, remembers answers, watches the budget, and checks what comes back.
---
A call to a model is slow, costs money, and fails more often than a database does. And it can answer with something that isn't what you asked for. Each team that uses models ends up with a layer that handles all this. You build it, and test it with a model that is only a function.

**Your files:** `Gateway` in `gateway/core.py`. Its `model` is a function: `model(prompt)` returns an `Answer` with `text` and `tokens`, or raises one of the errors in `gateway/errors.py`. The tests bring their own models and their own clock, so never call `time.sleep` or `time.time` yourself: use `sleep` and `now`, which the gateway gets.

**In an interview, you can talk about** which errors are worth a second try, why waiting times double, and what happens when the model is down for an hour.
## retry: Try again, but not forever
read: queues-and-failure
`ask(prompt)` returns the text. After `RateLimited` or `Unavailable`, it tries again, up to three more times. It waits 1, 2 and 4 seconds, or as long as `retry_after` says, if there is one. `BadRequest` will never get better, so it is raised at once. After the last try, the last error is raised.
> hint: Real gateways add a bit of chance to the waiting time, so that not all apps come back in the same second. The tests here want exact numbers.
## cache: Don't pay twice
read: caching
solve: remember-it-for-a-while
The same prompt within `cache_seconds` gets the same answer without the model. Prompts that only differ in spaces or line breaks are the same. Errors aren't kept. At most `cache_size` answers are, and the one that wasn't used for the longest time goes first.
> hint: A `dict` keeps its order. Taking an entry out and putting it back makes it the newest.
## budget: Who spends what
read: apis-that-last
With `daily_tokens`, each user can spend that many tokens a day, in UTC. `ask(prompt, user)` raises `OverBudget` before the model is called, if the user has none left. Answers from the cache are free, and the last answer may go over the limit, since nobody knows its length before.
> hint: The key is the user and the day. A day is `int(now() // 86400)`.
## json: Answers a program can use
read: agents-and-tools
solve: find-the-json-in-the-answer
`ask_json(prompt, schema)` returns a dict. `schema` has a type for each field, such as `{"name": str, "age": int}`. Models like to put text or a code block around their JSON, so look for it. If a field is missing or has the wrong type, ask once more, with what was wrong in the prompt. If that fails, too, raise `BadAnswer`.
> hint: `json.JSONDecoder().raw_decode(text, start)` reads JSON from a place on, and ignores what comes after it.
> hint: In Python, `isinstance(True, int)` is true.
## fallback: When the model is down
read: queues-and-failure
With `fallback`, a second model is asked when the first one is still not there after all tries. After three questions in a row that failed like this, the first one isn't even tried for the next 60 seconds. Then one question may try it again: if that works, all is well, and if not, it's another 60 seconds.
> hint: This is called a circuit breaker. All it needs is a count, and the time until which it is open.
