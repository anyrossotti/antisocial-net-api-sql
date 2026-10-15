'use strict';

const isCommentVisible = (date, expirationMonths, now = new Date()) => {
  const commentDate = new Date(date);
  if (Number.isNaN(commentDate.getTime())) {
    return false;
  }

  const oldestVisibleDate = new Date(now);
  const dayOfMonth = oldestVisibleDate.getDate();
  oldestVisibleDate.setDate(1);
  oldestVisibleDate.setMonth(oldestVisibleDate.getMonth() - expirationMonths);
  const lastDayOfMonth = new Date(
    oldestVisibleDate.getFullYear(),
    oldestVisibleDate.getMonth() + 1,
    0
  ).getDate();
  oldestVisibleDate.setDate(Math.min(dayOfMonth, lastDayOfMonth));

  return commentDate >= oldestVisibleDate;
};

module.exports = { isCommentVisible };
