def problem_of(order):
    for key in ("id", "date", "country", "cents"):
        if order[key] is None:
            return f"no {key}"
    return "negative amount" if order["cents"] < 0 else None


def split(orders):
    """The good orders, and the rejected ones with a reason."""
    latest = {}
    for order in orders:
        if problem_of(order) is None and (order["id"] not in latest or order["updated"] > latest[order["id"]]["updated"]):
            latest[order["id"]] = order
    good, rejected = [], []
    for order in orders:
        reason = problem_of(order) or (None if latest[order["id"]] is order else "duplicate")
        if reason:
            rejected.append({**order, "reason": reason})
        else:
            good.append(order)
    return good, rejected
