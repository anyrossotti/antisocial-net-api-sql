'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { isCommentVisible } = require('../src/utils/commentVisibility');

test('comment visibility uses a calendar-month cutoff and clamps month-end dates', async t => {
  await t.test('keeps the cutoff instant visible and hides anything before it', () => {
    const now = new Date(2024, 4, 31, 12, 30, 15, 500);
    const cutoff = new Date(2024, 1, 29, 12, 30, 15, 500);

    assert.equal(isCommentVisible(cutoff, 3, now), true);
    assert.equal(isCommentVisible(new Date(cutoff.getTime() - 1), 3, now), false);
  });

  await t.test('clamps a non-leap-year February cutoff to its last day', () => {
    const now = new Date(2023, 4, 31, 9);
    const cutoff = new Date(2023, 1, 28, 9);

    assert.equal(isCommentVisible(cutoff, 3, now), true);
    assert.equal(isCommentVisible(new Date(2023, 1, 27, 23, 59, 59, 999), 3, now), false);
  });

  await t.test('clamps to the last day of shorter months', () => {
    assert.equal(
      isCommentVisible(new Date(2024, 8, 30, 8), 3, new Date(2024, 11, 31, 8)),
      true
    );
    assert.equal(
      isCommentVisible(new Date(2024, 11, 31, 8), 1, new Date(2025, 0, 31, 8)),
      true
    );
  });

  await t.test('zero expiration months keeps only comments from now onward', () => {
    const now = new Date(2025, 5, 10, 10);

    assert.equal(isCommentVisible(now, 0, now), true);
    assert.equal(isCommentVisible(new Date(now.getTime() - 1), 0, now), false);
  });

  await t.test('returns false for invalid comment dates', () => {
    assert.equal(isCommentVisible('not-a-date', 3, new Date()), false);
  });
});
