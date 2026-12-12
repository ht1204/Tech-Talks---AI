# TICKET-102 — Loyalty discounts are wrong for two tiers

- **Type:** Bug
- **Priority:** High
- **Difficulty:** Medium
- **Reported by:** Billing team
- **Component:** Pricing module

## Description

Two customer complaints landed on the same day and both point at the loyalty
discount table.

> "I'm a platinum member and my invoice only shows a 5% discount. I signed up
> for the 15% tier." — J. Rivera, acct #88231
>
> "Silver members are getting 15% off in the store, that's more than gold.
> Someone swapped the rates." — internal billing audit

The published loyalty rates (see the marketing page and the function
docstring) are:

| Tier      | Discount |
|-----------|----------|
| silver    | 5%       |
| gold      | 10%      |
| platinum  | 15%      |
| other     | 0%       |

## Acceptance criteria

1. `apply_discount(100, "platinum") == 85.00` (15% off)
2. `apply_discount(100, "silver") == 95.00` (5% off)
3. `apply_discount(100, "gold") == 90.00` (10% off)
4. Unknown tiers get **no discount**
5. Python: prices are rounded to 2 decimals. TypeScript: the bulk thresholds
   are inclusive (`10+ → 5%`, `50+ → 10%`, `100+ → 15%`, highest wins).

## Files involved

- `python/src/pricing.py`
- `typescript/src/pricing.ts`

> The demo agent fixes **one language per run** (see the `--lang` flag).
> The Python file implements the loyalty-table bug; the TypeScript file
> implements an inclusive-threshold bug in the bulk discount.

## How to run the tests

- **Python:** `python -m pytest tests -q` (from `tasks/02-medium/python`)
- **TypeScript:** `node --import tsx --test tests/pricing.test.ts` (from `ts-agent`)

## Notes

The bug may look like a single line, but more than one branch is wrong.
Fixing only the branch you saw first will still leave failing tests —
re-run the suite after every change and let the observations guide you.
