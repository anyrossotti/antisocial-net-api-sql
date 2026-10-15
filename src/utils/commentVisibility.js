'use strict';

const isCommentVisible = (date, expirationMonths, now = new Date()) => {
  const commentDate = new Date(date);
  if (Number.isNaN(commentDate.getTime())) {
    return false;
  }

  const oldestVisibleDate = new Date(now);
  oldestVisibleDate.setMonth(oldestVisibleDate.getMonth() - expirationMonths);
  return commentDate >= oldestVisibleDate;
};

module.exports = { isCommentVisible };
