from dataclasses import dataclass


@dataclass
class Answer:
    """What a model returns."""

    text: str
    tokens: int


class ModelError(Exception):
    """Something between us and the model."""


class RateLimited(ModelError):
    """Too many questions. `retry_after` has the seconds to wait, if the model says so."""

    def __init__(self, retry_after=None):
        super().__init__("too many questions")
        self.retry_after = retry_after


class Unavailable(ModelError):
    """The model is down, or too slow."""


class BadRequest(ModelError):
    """The question itself is wrong."""


class OverBudget(Exception):
    """The user has no tokens left today."""


class BadAnswer(Exception):
    """The model didn't answer in the form we need."""
