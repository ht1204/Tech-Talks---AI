"""Unit tests for text_utils.slugify (AAA pattern)."""

from text_utils import slugify


def test_basic_title_uses_hyphens():
    # Arrange
    title = "Hello World!"

    # Act
    result = slugify(title)

    # Assert
    assert result == "hello-world"


def test_punctuation_is_collapsed_into_single_hyphen():
    # Arrange
    title = "Top 10: Tips & Tricks"

    # Act
    result = slugify(title)

    # Assert
    assert result == "top-10-tips-tricks"


def test_slug_has_no_leading_or_trailing_hyphen():
    # Arrange
    title = "  shipping the release  "

    # Act
    result = slugify(title)

    # Assert
    assert result == "shipping-the-release"


def test_slug_is_lowercase():
    # Arrange
    title = "AI Agents Are Here"

    # Act
    result = slugify(title)

    # Assert
    assert result == "ai-agents-are-here"
