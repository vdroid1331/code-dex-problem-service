import time

from .breaker import Breaker
from .cache import Cache
from .errors import BadAnswer, OverBudget, RateLimited, Unavailable
from .parse import find_problem, read_json

WAITS = (1, 2, 4)
DAY = 86_400


class Gateway:
    """Between an app and a model."""

    def __init__(self, model, *, fallback=None, cache_seconds=300, cache_size=1000, daily_tokens=None, sleep=time.sleep, now=time.time):
        self.model = model
        self.fallback = fallback
        self.daily_tokens = daily_tokens
        self.sleep = sleep
        self.now = now
        self.cache = Cache(cache_size, cache_seconds, now)
        self.breaker = Breaker(now)
        self.day = None
        self.spent = {}  # of today, by user

    def ask(self, prompt, user="anonymous"):
        key = " ".join(prompt.split())
        known = self.cache.get(key)
        if known is not None:
            return known
        text = self._ask_model(prompt, user)
        self.cache.put(key, text)
        return text

    def ask_json(self, prompt, schema, user="anonymous"):
        question = f"{prompt}\n\nAnswer with a JSON object that has these fields: {', '.join(f'{name} ({kind.__name__})' for name, kind in schema.items())}."
        problem = None
        for _ in range(2):
            wanted = question if problem is None else f"{question}\nYour last answer was wrong: {problem}."
            # Not from the cache: a wrong answer would come back again and again
            value = read_json(self._ask_model(wanted, user))
            problem = find_problem(value, schema)
            if problem is None:
                return value
        raise BadAnswer(problem)

    def _ask_model(self, prompt, user):
        today = int(self.now() // DAY)
        if today != self.day:
            self.day, self.spent = today, {}
        if self.daily_tokens is not None and self.spent.get(user, 0) >= self.daily_tokens:
            raise OverBudget(user)
        answer = self._find_answer(prompt)
        self.spent[user] = self.spent.get(user, 0) + answer.tokens
        return answer.text

    def _find_answer(self, prompt):
        if self.fallback is None:
            return self._try_often(self.model, prompt)
        if self.breaker.is_closed():
            try:
                answer = self._try_often(self.model, prompt)
            except (RateLimited, Unavailable):
                self.breaker.failed()
            else:
                self.breaker.worked()
                return answer
        return self._try_often(self.fallback, prompt)

    def _try_often(self, model, prompt):
        for wait in (*WAITS, None):
            try:
                return model(prompt)
            except (RateLimited, Unavailable) as error:
                if wait is None:
                    raise
                asked = getattr(error, "retry_after", None)
                self.sleep(wait if asked is None else asked)
