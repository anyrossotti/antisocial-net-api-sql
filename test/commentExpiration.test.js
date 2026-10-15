'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const {
  getCommentExpirationMonths,
  parseCommentExpirationMonths
} = require('../src/config/commentExpiration');

test('comment expiration configuration accepts only non-negative safe integers', () => {
  assert.equal(parseCommentExpirationMonths(undefined), 3);
  assert.equal(parseCommentExpirationMonths('0'), 0);
  assert.equal(parseCommentExpirationMonths('12'), 12);

  for (const value of ['', '-1', '1.5', 'abc', '9007199254740992']) {
    assert.throws(
      () => parseCommentExpirationMonths(value),
      /COMMENT_EXPIRATION_MONTHS debe ser/
    );
  }
});

test('getCommentExpirationMonths reads the environment value on each call', () => {
  const originalValue = process.env.COMMENT_EXPIRATION_MONTHS;
  try {
    process.env.COMMENT_EXPIRATION_MONTHS = '2';
    assert.equal(getCommentExpirationMonths(), 2);
    process.env.COMMENT_EXPIRATION_MONTHS = '0';
    assert.equal(getCommentExpirationMonths(), 0);
  } finally {
    if (originalValue === undefined) {
      delete process.env.COMMENT_EXPIRATION_MONTHS;
    } else {
      process.env.COMMENT_EXPIRATION_MONTHS = originalValue;
    }
  }
});
