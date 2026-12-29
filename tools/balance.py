"""Try every cup against every customer and print the balance table (docs/02, section 9).

Exits with an error when winning cups stop dropping from one customer to the next,
or when a single cup wins every customer.
"""

import json
import math
import sys
from functools import lru_cache
from itertools import combinations_with_replacement
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"


def load(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))


RULES = load("rules.json")
INGREDIENTS = load("ingredients.json")
CUSTOMERS = load("customers.json")

TICKS_PER_HOUR = 60 / RULES["tickMinutes"]
LAST_TICK = int(RULES["hours"] * TICKS_PER_HOUR)

NOTE_CHECKS = {
    "ICED": lambda tags: "ice" in tags,
    "HOT": lambda tags: "cold" not in tags,
    "NO COFFEE": lambda tags: "coffee" not in tags,
}


def tags_in(cup):
    return {tag for item in cup for tag in item["tags"]}


@lru_cache(maxsize=None)
def hill(mg, speed, body):
    """One ingredient's caffeine at every tick, not rounded."""
    ka = RULES["ka"][speed]
    ke = 0.693 / RULES["halfLifeHours"][body]
    hours = [tick / TICKS_PER_HOUR for tick in range(LAST_TICK + 1)]
    return [mg * ka / (ka - ke) * (math.exp(-ke * t) - math.exp(-ka * t)) for t in hours]


def curve(cup, body):
    has_milk = "milk" in tags_in(cup)
    hills = [
        hill(item["mg"], RULES["withMilk"][item["speed"]] if has_milk else item["speed"], body)
        for item in cup
        if item["speed"] is not None
    ]
    # Python's round() sends halves to the even number. The game rounds them up.
    return [math.floor(sum(h[tick] for h in hills) + 0.5) for tick in range(LAST_TICK + 1)]


def wins(cup, customer, body):
    amounts = curve(cup, body)
    if max(amounts) > customer.get("jitterMg", RULES["jitterMg"]):
        return False
    if customer["sharp"]:
        start = int(customer["sharp"]["from"] * TICKS_PER_HOUR)
        end = int(customer["sharp"]["to"] * TICKS_PER_HOUR)
        if min(amounts[start:end + 1]) < RULES["sharpMg"]:
            return False
    if customer["asleepBy"] is not None:
        bedtime = int(customer["asleepBy"] * TICKS_PER_HOUR)
        if max(amounts[bedtime:]) > RULES["sleepMg"]:
            return False
    return customer["note"] is None or NOTE_CHECKS[customer["note"]](tags_in(cup))


def all_cups():
    for size in range(1, RULES["cupSize"] + 1):
        for cup in combinations_with_replacement(INGREDIENTS, size):
            if any("ice" not in item["tags"] for item in cup):
                yield cup


def main():
    cups = list(all_cups())
    winners = []
    traps = []
    for customer in CUSTOMERS:
        real = {i for i, cup in enumerate(cups) if wins(cup, customer, customer["body"])}
        forecast = {i for i, cup in enumerate(cups) if wins(cup, customer, "average")}
        winners.append(real)
        traps.append(len(forecast - real))

    print(f"Cups tried: {len(cups):,}")
    print()
    print(f"{'Customer':<10}{'Winning cups':>14}{'Share':>8}{'Average-forecast traps':>25}")
    for number, (customer, won, trapped) in enumerate(zip(CUSTOMERS, winners, traps), start=1):
        name = f"{number} {customer['name']}"
        print(f"{name:<10}{len(won):>14}{len(won) / len(cups):>8.1%}{trapped:>25}")

    win_all = len(set.intersection(*winners))
    print()
    print(f"Cups that win all {len(CUSTOMERS)}: {win_all}")

    errors = []
    counts = [len(won) for won in winners]
    if any(later >= earlier for earlier, later in zip(counts, counts[1:])):
        errors.append("winning cups do not go down from the first customer to the last")
    if win_all:
        errors.append("at least one cup wins every customer")
    for error in errors:
        print(f"ERROR: {error}", file=sys.stderr)
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
