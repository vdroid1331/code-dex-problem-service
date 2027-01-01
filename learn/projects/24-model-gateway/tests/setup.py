from gateway.core import Gateway
from gateway.errors import Answer, BadAnswer, BadRequest, OverBudget, RateLimited, Unavailable


def equal(actual, expected, what=""):
    assert actual == expected, f"{what + ': ' if what else ''}expected {expected!r}, but got {actual!r}"


def raises(error, action):
    try:
        value = action()
    except error as found:
        return found
    raise AssertionError(f"It has to raise {error.__name__}, but returned {value!r}")


class Model:
    """Answers with what it's given, one after the other, and then always with the last one."""

    def __init__(self, *answers, tokens=10):
        self.answers, self.tokens, self.prompts = list(answers) or ["ok"], tokens, []

    def __call__(self, prompt):
        self.prompts.append(prompt)
        answer = self.answers.pop(0) if len(self.answers) > 1 else self.answers[0]
        if isinstance(answer, Exception):
            raise answer
        return Answer(text=answer, tokens=self.tokens)


class Clock:
    """Waiting takes no time here."""

    def __init__(self):
        self.time, self.waits = 1_767_225_600.0, []

    def now(self):
        return self.time

    def sleep(self, seconds):
        self.waits.append(seconds)
        self.time += seconds


clock = Clock()


def gateway(model, **options):
    return Gateway(model, sleep=clock.sleep, now=clock.now, **options)

