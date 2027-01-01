"""Runs all steps. "Run" shows what this prints."""
import sqlite3

from pipeline.load import load
from pipeline.read import read_orders
from pipeline.report import report
from pipeline.split import split

good, rejected = split(read_orders("data/orders.csv"))
for order in rejected:
    print(f"Left out {order['id']}: {order['reason']}")

connection = sqlite3.connect("orders.db")
load(connection, good)
for row in report(connection):
    print(f"{row['country']} {row['month']} {row['orders']:>3} orders {row['cents'] / 100:>10.2f} {row['total_cents'] / 100:>10.2f}")
