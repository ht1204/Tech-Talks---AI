/**
 * Text utilities for the marketing site.
 */

/**
 * Convert a title into a URL-friendly slug.
 *
 * Rules (from the site spec):
 *   - lowercase everything
 *   - collapse any run of non-alphanumeric characters into a single hyphen
 *   - no leading or trailing hyphens
 *
 * Examples:
 *   slugify("Hello World!")             -> "hello-world"
 *   slugify("  Top 10: Tips & Tricks  ") -> "top-10-tips-tricks"
 */
export function slugify(text: string): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  return slug.split(/\s+/).filter(Boolean).join("-");
}
