"""Runs all steps. "Run" shows what this prints."""
from pipeline.read import read_orders

orders = read_orders("data/orders.csv")
print(f"{len(orders)} orders")
for order in orders:
    print(order)
