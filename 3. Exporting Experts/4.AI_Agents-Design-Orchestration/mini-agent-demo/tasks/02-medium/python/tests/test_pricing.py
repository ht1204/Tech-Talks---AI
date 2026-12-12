"""Unit tests for pricing.apply_discount (AAA pattern)."""

from pricing import apply_discount


def test_platinum_gets_15_percent():
    # Arrange
    price = 100.0
    tier = "platinum"
    expected = 85.0

    # Act
    result = apply_discount(price, tier)

    # Assert
    assert result == expected


def test_silver_gets_5_percent():
    # Arrange
    price = 100.0
    tier = "silver"
    expected = 95.0

    # Act
    result = apply_discount(price, tier)

    # Assert
    assert result == expected


def test_gold_gets_10_percent():
    # Arrange
    price = 100.0
    tier = "gold"
    expected = 90.0

    # Act
    result = apply_discount(price, tier)

    # Assert
    assert result == expected


def test_unknown_tier_gets_no_discount():
    # Arrange
    price = 59.99
    tier = "bronze"
    expected = 59.99

    # Act
    result = apply_discount(price, tier)

    # Assert
    assert result == expected


def test_result_is_rounded_to_two_decimals():
    # Arrange
    price = 19.99
    tier = "gold"  # 10% off -> 17.991 -> 17.99
    expected = 17.99

    # Act
    result = apply_discount(price, tier)

    # Assert
    assert result == expected
