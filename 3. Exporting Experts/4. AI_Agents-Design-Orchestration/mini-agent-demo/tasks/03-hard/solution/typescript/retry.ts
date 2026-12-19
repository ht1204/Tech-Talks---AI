/**
 * Webhook delivery client with retry + exponential backoff.
 */

export interface RetryOptions {
  /** Max retries after the first attempt. Default: 3. */
  retries?: number;
  /** Delay before retry #1. Doubles on every retry. Default: 100 ms. */
  baseDelayMs?: number;
  /** Injectable sleep for testing. Default: real setTimeout. */
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Error thrown when every retry attempt has failed.
 *
 * - `lastError`: the error thrown by the final attempt.
 * - `attempts`: total attempts made, including the first one.
 */
export class RetryExhaustedError extends Error {
  constructor(
    public readonly lastError: unknown,
    public readonly attempts: number,
  ) {
    super(`All ${attempts} attempts failed`);
    this.name = "RetryExhaustedError";
  }
}

/**
 * Run `fn`, retrying with exponential backoff.
 *
 * Backoff spec: before retry `n` (1-based) wait `baseDelayMs * 2^(n-1)`.
 * With baseDelayMs = 100 and retries = 3 the delays are 100, 200, 400 ms.
 *
 * When every attempt fails, throws a `RetryExhaustedError`.
 *
 * Examples:
 *   retryWithBackoff(() => fetch(url), { retries: 3 })        // 100, 200, 400
 *   retryWithBackoff(fn, { retries: 0 })                       // single attempt
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const { retries = 3, baseDelayMs = 100, sleep = defaultSleep } = options;
  let attempt = 0;

  while (true) {
    try {
      return await fn();
    } catch (error) {
      if (attempt >= retries) {
        throw new RetryExhaustedError(error, attempt + 1);
      }
      const delay = baseDelayMs * 2 ** attempt;
      await sleep(delay);
      attempt += 1;
    }
  }
}
