# TICKET-101 — Blog URLs are broken after the migration

- **Type:** Bug
- **Priority:** High
- **Difficulty:** Easy
- **Reported by:** Content team
- **Component:** Text utilities (URL slug generation)

## Description

After the CMS migration, every blog title is published with underscores in the
URL instead of hyphens.

> "Our SEO team says the sitemap is full of `how_to_ship_ai_agents` style URLs.
> The spec for the marketing site clearly states slugs must use hyphens."

## Acceptance criteria

1. `slugify("Hello World!")` returns `"hello-world"`
2. Punctuation and symbols are collapsed into a **single hyphen**
3. Slugs never start or end with a hyphen
4. Slugs are lowercase

## Files involved

- `python/src/text_utils.py`
- `typescript/src/text-utils.ts`

> The demo agent fixes **one language per run** (see the `--lang` flag).
> Both implementations contain the same bug.

## How to run the tests

- **Python:** `python -m pytest tests -q` (from `tasks/01-easy/python`)
- **TypeScript:** `node --import tsx --test tests/text-utils.test.ts` (from `ts-agent`)

## Notes

Unit tests follow the **Arrange / Act / Assert (AAA)** pattern — each test
block is labeled so you can see what a good test looks like while you fix the code.
