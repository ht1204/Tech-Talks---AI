Prompt Engineering Examples
---

## The running use case: write one small function

> **Task:** Write a Python function `second_largest(nums)` that returns the second largest number in a list.

Simple enough that nobody's lost — but it has just enough edge cases (empty list, one element, duplicates) to make the advanced techniques *earn their place*.

---

### 1 · Zero-shot
**What it is:** Ask directly, no examples.
```
Write a Python function second_largest(nums) that returns the second largest number.
```
**Result:** You get working code fast — but it may crash on `[5]` or return the wrong thing on `[3, 3, 2]`.

---

### 2 · One-shot
**What it is:** Show **one** example to anchor the style you want.
```
Style example:
def is_even(n: int) -> bool:
    """Return True if n is even."""
    return n % 2 == 0

Now write second_largest(nums) in the same style (type hints + docstring).
```
**Why it levels up:** Output now matches your house style automatically.

---

### 3 · Few-shot
**What it is:** A few input→output examples that **include the edge cases.**
```
Match this behavior:
second_largest([3,1,2]) -> 2
second_largest([5])     -> None     # too few elements
second_largest([4,4,1]) -> 1        # ignore duplicates
Write the function.
```
**Why it levels up:** The model now handles the edges you care about — because you showed them.

---

### 4 · Metaprompting
**What it is:** Use the model to **write the prompt (and tests) for you.**
```
You're a senior engineer. Write the ideal prompt plus 5 test cases to generate
a robust second_largest function. Include edge cases I might forget.
```
**Why it levels up:** The model designs the spec — you reuse it for the whole team.

---

### 5 · Chain-of-Thought (CoT)
**What it is:** Ask it to **reason before coding.**
```
First list the edge cases (empty, one element, duplicates, negatives).
Then write second_largest handling all of them.
```
**Why it levels up:** Thinking first = fewer bugs, and you can see the logic.

---

### 6 · Self-Consistency
**What it is:** Generate **several implementations**, keep the one that passes.
```
Analyze quicksort algorithm logic. Produce 3 independent implementations. Run each against the test cases.
Keep the one that passes all; if they differ, take the majority behavior.
```
Write is_palindrome(s) that returns True if the text reads the same backwards, ignoring case and spaces.
So is_palindrome("Race car") should be True.

**Why it levels up:** Filters out a single unlucky, buggy attempt.

---

### 7 · Tree-of-Thoughts (ToT)
**What it is:** Explore **multiple approaches**, compare, pick the best.
```
Propose 3 approaches: (a) sort, (b) single pass, (c) heap.
Compare time complexity and readability, then implement the best one.
```
**Why it levels up:** You get the *best* approach, not just the first one that came to mind.

---

## The one takeaway slide

| Technique | Effort | Reach for it when… |
|-----------|--------|--------------------|
| Zero-shot | ▪ | Quick, throwaway code |
| One-shot | ▪ | You need a consistent style |
| Few-shot | ▪▪ | Edge cases must be handled your way |
| Metaprompting | ▪▪ | Building a prompt/spec you'll reuse |
| Chain-of-Thought | ▪▪▪ | Logic-heavy code where bugs hide |
| Self-Consistency | ▪▪▪▪ | Correctness really matters |
| Tree-of-Thoughts | ▪▪▪▪▪ | Several valid approaches, want the best |

**Message for your colleagues:** *start with the simplest technique that works — escalate only when the code gets trickier.* One function, seven levels of control.
