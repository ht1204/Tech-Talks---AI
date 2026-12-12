import { test } from "node:test";
import assert from "node:assert/strict";
import { slugify } from "../src/text-utils.ts";

test("basic title uses hyphens", () => {
  // Arrange
  const title = "Hello World!";

  // Act
  const result = slugify(title);

  // Assert
  assert.equal(result, "hello-world");
});

test("punctuation is collapsed into a single hyphen", () => {
  // Arrange
  const title = "Top 10: Tips & Tricks";

  // Act
  const result = slugify(title);

  // Assert
  assert.equal(result, "top-10-tips-tricks");
});

test("slug has no leading or trailing hyphen", () => {
  // Arrange
  const title = "  shipping the release  ";

  // Act
  const result = slugify(title);

  // Assert
  assert.equal(result, "shipping-the-release");
});

test("slug is lowercase", () => {
  // Arrange
  const title = "AI Agents Are Here";

  // Act
  const result = slugify(title);

  // Assert
  assert.equal(result, "ai-agents-are-here");
});
