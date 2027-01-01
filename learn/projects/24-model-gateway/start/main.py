"""Asks a model that is only a function. "Run" shows what this prints."""
from gateway.core import Gateway
from gateway.errors import Answer


def parrot(prompt):
    return Answer(text=f"You said: {prompt}", tokens=len(prompt.split()))


print(Gateway(parrot).ask("Hello there"))
