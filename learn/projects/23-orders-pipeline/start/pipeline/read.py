import csv


def read_orders(path):
    """All orders of a file, as dicts with id, date, country, cents and updated."""
    with open(path, newline="", encoding="utf-8") as file:
        return list(csv.DictReader(file))
