const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

function parseIsoDate(iso: string): { year: number; month: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;
  return { year, month };
}

export function formatMonthYear(iso: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return iso;
  return `${MONTH_LABELS[parsed.month - 1]} ${parsed.year}`;
}

export function formatYearRange(startIso: string, endIso: string | null, isPresent?: boolean): string {
  const start = parseIsoDate(startIso);
  const end = endIso ? parseIsoDate(endIso) : null;
  const startLabel = start ? String(start.year) : startIso;
  if (isPresent || !endIso) return `${startLabel} – Present`;
  const endLabel = end ? String(end.year) : endIso;
  return `${startLabel} – ${endLabel}`;
}

/** e.g. Jan 2025 – Present */
export function formatRoleDuration(
  startIso: string,
  endIso: string | null,
  isPresent?: boolean,
): string {
  const start = formatMonthYear(startIso);
  if (isPresent || !endIso) return `${start} – Present`;
  return `${start} – ${formatMonthYear(endIso)}`;
}