"""Task scheduler for the nightly batch pool.

Algorithm (LPT — Longest Processing Time first):
    1. Sort tasks by duration, longest first.
    2. Assign each task to the worker with the smallest current load.
       Ties go to the lowest worker index.
    3. Return the per-worker assignment.

LPT is the documented, reviewed strategy for this pool: it keeps the pool
balanced (minimizes makespan for the greedy family of schedulers).
"""


def schedule(tasks, num_workers):
    """Assign tasks (name, duration) to workers following LPT.

    Parameters
    ----------
    tasks : list[tuple[str, float]]
        Tasks as (name, duration) pairs.
    num_workers : int
        Number of parallel workers.

    Returns
    -------
    list[list[str]]
        One list of task names per worker.

    Examples
    --------
    >>> schedule([("a", 5), ("b", 3), ("c", 2), ("d", 2), ("e", 2)], 2)
    [['a', 'd'], ['b', 'c', 'e']]
    """
    assignment = [[] for _ in range(num_workers)]
    loads = [0.0] * num_workers

    for name, duration in sorted(tasks, key=lambda task: -task[1]):
        worker = loads.index(min(loads))
        assignment[worker].append(name)
        loads[worker] += duration

    return assignment
