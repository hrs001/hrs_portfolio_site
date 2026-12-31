/** Row count for the mobile multi-row chip grid. Caps at 3 so the filter stays compact. */
export function getMobileFilterChipRowCount(itemCount: number): number {
  if (itemCount <= 3) return 1;
  if (itemCount <= 8) return 2;
  return 3;
}

export function getMobileFilterChipColumnCount(itemCount: number, rowCount: number): number {
  if (itemCount <= 0) return 1;
  const rows = Math.max(1, rowCount);
  return Math.max(1, Math.ceil(itemCount / rows));
}
