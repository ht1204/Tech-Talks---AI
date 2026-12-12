import { test } from "node:test";
import assert from "node:assert/strict";
import { bulkDiscount } from "../src/pricing.ts";

test("fewer than 10 units gets no discount", () => {
  // Arrange
  const units = 9;
  const expected = 0;

  // Act
  const result = bulkDiscount(units);

  // Assert
  assert.equal(result, expected);
});

test("exactly 10 units qualifies for the 5% tier", () => {
  // Arrange
  const units = 10;
  const expected = 0.05;

  // Act
  const result = bulkDiscount(units);

  // Assert
  assert.equal(result, expected);
});

test("49 units stays in the 5% tier", () => {
  // Arrange
  const units = 49;
  const expected = 0.05;

  // Act
  const result = bulkDiscount(units);

  // Assert
  assert.equal(result, expected);
});

test("exactly 50 units qualifies for the 10% tier", () => {
  // Arrange
  const units = 50;
  const expected = 0.1;

  // Act
  const result = bulkDiscount(units);

  // Assert
  assert.equal(result, expected);
});

test("99 units stays in the 10% tier", () => {
  // Arrange
  const units = 99;
  const expected = 0.1;

  // Act
  const result = bulkDiscount(units);

  // Assert
  assert.equal(result, expected);
});

test("exactly 100 units qualifies for the 15% tier", () => {
  // Arrange
  const units = 100;
  const expected = 0.15;

  // Act
  const result = bulkDiscount(units);

  // Assert
  assert.equal(result, expected);
});
