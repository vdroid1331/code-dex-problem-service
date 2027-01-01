import json


def read_json(text):
    """The first JSON object in a text, or None."""
    start = text.find("{")
    while start >= 0:
        try:
            value, _ = json.JSONDecoder().raw_decode(text, start)
            return value
        except json.JSONDecodeError:
            start = text.find("{", start + 1)
    return None


def find_problem(value, schema):
    """What is wrong with an answer, or None."""
    if not isinstance(value, dict):
        return "there is no JSON object"
    for name, kind in schema.items():
        if name not in value:
            return f"{name} is missing"
        # Not isinstance: for Python, True is an int
        if type(value[name]) is not kind:
            return f"{name} has to be {kind.__name__}"
    return None
