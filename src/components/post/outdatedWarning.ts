export function getElapsedDays(date: number) {
  return Math.max(0, Math.floor((Date.now() - date) / 86_400_000));
}

/** 文章是否已经超过时效性阈值；未来日期（草稿、占位日期）不算过时。 */
export function isPostOutdated(lastUpdatedAt: Date, thresholdDays: number) {
  const normalizedThresholdDays = Math.max(1, Math.floor(thresholdDays));

  return getElapsedDays(lastUpdatedAt.getTime()) >= normalizedThresholdDays;
}
