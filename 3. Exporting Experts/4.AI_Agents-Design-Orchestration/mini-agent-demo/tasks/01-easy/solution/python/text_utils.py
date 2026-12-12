"""Text utilities for the marketing site."""


def slugify(text: str) -> str:
    """Convert a title into a URL-friendly slug.

    Rules (from the site spec):
      - lowercase everything
      - collapse any run of non-alphanumeric characters into a single hyphen
      - no leading or trailing hyphens

    Examples:
      >>> slugify("Hello World!")
      'hello-world'
      >>> slugify("  Top 10: Tips & Tricks  ")
      'top-10-tips-tricks'
    """
    slug = text.lower()
    slug = "".join(ch if ch.isalnum() else " " for ch in slug)
    return "-".join(slug.split())
