import { test } from "node:test";
import assert from "node:assert/strict";
import { retryWithBackoff, RetryExhaustedError } from "../src/retry.ts";

function flakyFn(failures: number, result: string) {
  let calls = 0;
  return async () => {
    calls += 1;
    if (calls <= failures) throw new Error(`attempt ${calls} failed`);
    return result;
  };
}

test("succeeds after transient failures and returns the value", async () => {
  // Arrange
  const delays: number[] = [];
  const sleep = async (ms: number) => {
    delays.push(ms);
  };
  const fn = flakyFn(2, "delivered");

  // Act
  const result = await retryWithBackoff(fn, { sleep });

  // Assert
  assert.equal(result, "delivered");
  assert.deepEqual(delays, [100, 200]);
});

test("backoff is exponential: 100, 200, 400", async () => {
  // Arrange
  const delays: number[] = [];
  const sleep = async (ms: number) => {
    delays.push(ms);
  };
  const fn = flakyFn(3, "ok"); // fails 3 times, succeeds on retry #3

  // Act
  await retryWithBackoff(fn, { retries: 3, sleep });

  // Assert
  assert.deepEqual(delays, [100, 200, 400]);
});

test("first-try success never sleeps", async () => {
  // Arrange
  const delays: number[] = [];
  const sleep = async (ms: number) => {
    delays.push(ms);
  };
  const fn = flakyFn(0, "ok");

  // Act
  const result = await retryWithBackoff(fn, { sleep });

  // Assert
  assert.equal(result, "ok");
  assert.equal(delays.length, 0);
});

test("exhausted retries throw RetryExhaustedError with attempts and lastError", async () => {
  // Arrange
  const sleep = async (_ms: number) => {};
  const marker = new Error("connection reset");
  let calls = 0;
  const fn = async () => {
    calls += 1;
    throw marker;
  };

  // Act + Assert
  await assert.rejects(
    () => retryWithBackoff(fn, { retries: 3, sleep }),
    (error: unknown) => {
      assert.ok(error instanceof RetryExhaustedError);
      assert.equal(error.attempts, 4); // 1 initial + 3 retries
      assert.equal(error.lastError, marker);
      return true;
    },
  );
  assert.equal(calls, 4);
});

test("retries = 0 means a single attempt and no sleeping", async () => {
  // Arrange
  const delays: number[] = [];
  const sleep = async (ms: number) => {
    delays.push(ms);
  };
  const marker = new Error("always fails");
  const fn = async () => {
    throw marker;
  };

  // Act + Assert
  await assert.rejects(
    () => retryWithBackoff(fn, { retries: 0, sleep }),
    (error: unknown) => {
      assert.ok(error instanceof RetryExhaustedError);
      assert.equal(error.attempts, 1);
      assert.equal(error.lastError, marker);
      return true;
    },
  );
  assert.equal(delays.length, 0);
});
