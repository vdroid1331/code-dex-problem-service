class Breaker:
    """Gives a model that is down some rest."""

    def __init__(self, now, limit=3, seconds=60):
        self.now, self.limit, self.seconds = now, limit, seconds
        self.failures = 0
        self.open_until = 0

    def is_closed(self):
        return self.now() >= self.open_until

    def worked(self):
        self.failures = 0

    def failed(self):
        # After the rest, the count is still there, so that one more failure is enough
        self.failures += 1
        if self.failures >= self.limit:
            self.open_until = self.now() + self.seconds
