'use strict';

const DEFAULT_COMMENT_EXPIRATION_MONTHS = 3;

const parseCommentExpirationMonths = value => {
  if (value === undefined) {
    return DEFAULT_COMMENT_EXPIRATION_MONTHS;
  }

  if (!/^\d+$/.test(value)) {
    throw new Error('COMMENT_EXPIRATION_MONTHS debe ser un entero mayor o igual a 0');
  }

  const months = Number(value);
  if (!Number.isSafeInteger(months)) {
    throw new Error('COMMENT_EXPIRATION_MONTHS debe ser un entero seguro mayor o igual a 0');
  }

  return months;
};

const getCommentExpirationMonths = () => (
  parseCommentExpirationMonths(process.env.COMMENT_EXPIRATION_MONTHS)
);

module.exports = { getCommentExpirationMonths, parseCommentExpirationMonths };
