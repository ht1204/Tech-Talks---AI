"""Pricing rules for the storefront.

Loyalty tiers (published on the marketing page):
    silver    -> 5%
    gold      -> 10%
    platinum  -> 15%
    any other -> 0%
"""


def apply_discount(price: float, tier: str) -> float:
    """Apply the loyalty discount for the given tier.

    The result is rounded to 2 decimals (money).

    Examples:
      >>> apply_discount(100.0, "silver")
      95.0
      >>> apply_discount(100.0, "gold")
      90.0
      >>> apply_discount(100.0, "platinum")
      85.0
    """
    if tier == "platinum":
        rate = 0.15
    elif tier == "gold":
        rate = 0.10
    elif tier == "silver":
        rate = 0.05
    else:
        rate = 0.0
    return round(price * (1 - rate), 2)
