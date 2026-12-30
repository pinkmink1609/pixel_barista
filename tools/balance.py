"""Try every cup against every customer of every night and print the balance tables
(docs/02, section 9).

Exits with an error when winning cups stop dropping from one customer to the next, or in total
from one night to the next, when a single cup wins a whole night, or when an order has no
winning cup.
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
PEOPLE = {person["id"]: person for person in load("customers.json")}
NIGHTS = load("nights.json")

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
    return all(NOTE_CHECKS[note](tags_in(cup)) for note in customer["notes"])


def cups_without(out_of_stock):
    stock = [item for item in INGREDIENTS if item["id"] not in out_of_stock]
    for size in range(1, RULES["cupSize"] + 1):
        for cup in combinations_with_replacement(stock, size):
            if any("ice" not in item["tags"] for item in cup):
                yield cup


def drops(numbers):
    return all(later < earlier for earlier, later in zip(numbers, numbers[1:]))


def check_night(night):
    """Print one night's table. Returns its column of the summary table and what is wrong with it."""
    customers = [PEOPLE[visit["who"]] | visit for visit in night["customers"]]
    cups = list(cups_without(night["outOfStock"]))
    winners = []
    traps = []
    for customer in customers:
        real = {i for i, cup in enumerate(cups) if wins(cup, customer, customer["body"])}
        forecast = {i for i, cup in enumerate(cups) if wins(cup, customer, "average")}
        winners.append(real)
        traps.append(len(forecast - real))

    print(f"Night {night['id']}: {night['name']}")
    print(f"Cups tried: {len(cups):,}")
    print()
    print(f"{'Customer':<10}{'Winning cups':>14}{'Share':>8}{'Average-forecast traps':>25}")
    for number, (customer, won, trapped) in enumerate(zip(customers, winners, traps), start=1):
        name = f"{number} {customer['name']}"
        print(f"{name:<10}{len(won):>14}{len(won) / len(cups):>8.1%}{trapped:>25}")
    print()

    counts = [len(won) for won in winners]
    win_all = len(set.intersection(*winners))
    errors = []
    if not drops(counts):
        errors.append("winning cups do not go down from the first customer to the last")
    if win_all:
        errors.append("at least one cup wins every customer")
    for customer, won in zip(customers, winners):
        if not won:
            errors.append(f"no cup wins {customer['name']}")

    column = {
        "Winning cups, all customers": sum(counts),
        "Smallest winning cup": ", ".join(
            str(min((len(cups[i]) for i in won), default="none")) for won in winners
        ),
        "Average-forecast traps": sum(traps),
        "Cups that win every customer": win_all,
    }
    return column, [f"night {night['id']}: {error}" for error in errors]


def main():
    columns = []
    errors = []
    for night in NIGHTS:
        column, night_errors = check_night(night)
        columns.append(column)
        errors += night_errors

    print(f"{'All nights':<30}" + "".join(f"{'Night ' + str(night['id']):>20}" for night in NIGHTS))
    for label in columns[0]:
        print(f"{label:<30}" + "".join(f"{column[label]:>20}" for column in columns))

    if not drops([column["Winning cups, all customers"] for column in columns]):
        errors.append("the total of winning cups does not go down from night to night")
    for error in errors:
        print(f"ERROR: {error}", file=sys.stderr)
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
