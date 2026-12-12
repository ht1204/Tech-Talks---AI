"""Unit tests for scheduler.schedule (AAA pattern)."""

from scheduler import schedule

TASKS = [("a", 5), ("b", 3), ("c", 2), ("d", 2), ("e", 2)]


def test_two_workers_follow_lpt_assignment():
    # Arrange
    tasks = TASKS
    num_workers = 2
    expected = [["a", "d"], ["b", "c", "e"]]

    # Act
    result = schedule(tasks, num_workers)

    # Assert
    assert result == expected


def test_two_workers_finish_balanced_in_seven_units():
    # Arrange
    tasks = TASKS
    num_workers = 2
    durations = dict(TASKS)
    expected_makespan = 7  # total work is 14 -> balanced split is 7 and 7

    # Act
    result = schedule(tasks, num_workers)

    # Assert
    loads = [sum(durations[name] for name in worker) for worker in result]
    assert max(loads) == expected_makespan


def test_three_workers_keep_the_pool_balanced():
    # Arrange
    tasks = TASKS
    num_workers = 3
    durations = dict(TASKS)
    expected = [["a"], ["b", "e"], ["c", "d"]]

    # Act
    result = schedule(tasks, num_workers)

    # Assert
    assert result == expected
    loads = [sum(durations[name] for name in worker) for worker in result]
    assert max(loads) == 5  # total work is 14 -> best possible makespan is 5


def test_single_worker_receives_every_task():
    # Arrange
    tasks = TASKS
    num_workers = 1

    # Act
    result = schedule(tasks, num_workers)

    # Assert
    assert len(result) == 1
    assert sorted(result[0]) == sorted(name for name, _ in tasks)


def test_empty_input_returns_empty_workers():
    # Arrange
    tasks = []
    num_workers = 2

    # Act
    result = schedule(tasks, num_workers)

    # Assert
    assert result == [[], []]
