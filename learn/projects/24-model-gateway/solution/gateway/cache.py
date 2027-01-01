class Cache:
    """Forgets what is too old, and then what wasn't used for the longest time."""

    def __init__(self, size, seconds, now):
        self.size, self.seconds, self.now = size, seconds, now
        self.entries = {}  # the last one was used last

    def get(self, key):
        entry = self.entries.pop(key, None)
        if entry is None or self.now() >= entry[1]:
            return None
        self.entries[key] = entry
        return entry[0]

    def put(self, key, value):
        self.entries.pop(key, None)
        self.entries[key] = (value, self.now() + self.seconds)
        if len(self.entries) > self.size:
            del self.entries[next(iter(self.entries))]
