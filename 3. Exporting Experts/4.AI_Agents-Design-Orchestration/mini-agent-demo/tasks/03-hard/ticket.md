# TICKET-103 — Nightly batch runs unbalanced and webhook retries fire too fast

- **Type:** Bug
- **Priority:** Critical
- **Difficulty:** Hard
- **Reported by:** Ops on-call
- **Component:** Job scheduler / webhook delivery client

## Description

Two related incidents from last night's deploy:

> "The 2-worker batch pool finished in 9 minutes when it should take 7. Some
> workers sat idle while one got every job. Check the scheduler's LPT logic —
> the algorithm is documented in the docstring and it is not being followed."
> — ops on-call

> "The webhook client hammered a rate-limited endpoint: retries went out with
> almost no delay and then the raw connection error surfaced in our dashboards
> instead of our retry-exhausted error. The delivery spec is in the ticket
> below." — platform team

### Webhook delivery spec (TypeScript)

- Waits **exponential backoff** before retry `n` (1-based): `baseDelayMs * 2^(n-1)`
  → with `baseDelayMs = 100` and 3 retries: 100 ms, 200 ms, 400 ms.
- When all attempts are exhausted it must throw **`RetryExhaustedError`**
  carrying `.lastError` and `.attempts` (total attempts made, including the first).

### Scheduler spec (Python)

- Follow the documented **LPT** algorithm exactly (see docstring in
  `python/src/scheduler.py`): longest task first, each task goes to the
  least-loaded worker, ties go to the lowest worker index.

## Acceptance criteria

1. `schedule([("a",5),("b",3),("c",2),("d",2),("e",2)], 2)` returns
   `[["a", "d"], ["b", "c", "e"]]` and both workers finish in 7 units (balanced).
2. A single worker receives every task; empty input returns empty workers.
3. TS: a function failing 3 times then succeeding records sleep delays
   `[100, 200, 400]`.
4. TS: after exhausting retries (1 initial + 3 retries = 4 attempts) the client
   throws `RetryExhaustedError` with `.attempts === 4` and the original error
   in `.lastError`.

## Files involved

- `python/src/scheduler.py`
- `typescript/src/retry.ts`

> The demo agent fixes **one language per run** (see the `--lang` flag).

## How to run the tests

- **Python:** `python -m pytest tests -q` (from `tasks/03-hard/python`)
- **TypeScript:** `node --import tsx --test tests/retry.test.ts` (from `ts-agent`)

## Notes

There is more than one bug per file, and they interact: fixing only the one you
spot first will leave failing tests. Use the failing assertions (they name the
exact expectation) and re-run after every change. This is the ticket where the
agent's observe-and-correct loop really earns its keep.
