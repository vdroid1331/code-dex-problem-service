import time


class Gateway:
    """Between an app and a model."""

    def __init__(self, model, *, fallback=None, cache_seconds=300, cache_size=1000, daily_tokens=None, sleep=time.sleep, now=time.time):
        self.model = model

    def ask(self, prompt, user="anonymous"):
        return self.model(prompt).text
