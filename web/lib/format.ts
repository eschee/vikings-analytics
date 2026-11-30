/** Small display helpers. All return plain strings. */

/** A team page's address. Every link to one is built here, so switching team,
 *  mode or week cannot accidentally drop one of the other two. A null week
 *  means the current one, which has no week in its address: /min always
 *  follows the season, while /min/week/13 stays on week 13. */
export function teamPath(
  team: string,
  mode: "contend" | "tank",
  week: number | null = null,
): string {
  const base = `/${team.toLowerCase()}${mode === "tank" ? "/tank" : ""}`;
  return week === null ? base : `${base}/week/${week}`;
}

/** Read a week from the URL. Accepts only plain digits with no leading zero,
 *  so each week has one address ("013" and "1e1" are rejected). Null means
 *  invalid. This checks the shape; loadPageData checks the week exists. */
export function parseWeek(segment: string): number | null {
  return /^[1-9][0-9]?$/.test(segment) ? Number(segment) : null;
}

export function pct(value: number, digits = 0): string {
  return `${value.toFixed(digits)}%`;
}

/** Impact is already in percentage points (or draft picks). One decimal reads
 *  honestly without implying more precision than 20,000 simulations support. */
export function points(value: number): string {
  return `${value.toFixed(1)} pts`;
}

export function signedPoints(value: number): string {
  return `+${value.toFixed(1)}`;
}

/** "Mon 9:00 AM CT" from an ISO timestamp, formatted on the server so the
 *  string never shifts with the reader's own timezone. */
export function updatedLabel(iso: string): string {
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/Chicago",
  }).format(d);
  return `${date} CT`;
}

/** A chance for a headline: whole percent, but "<1%" rather than a
 *  misleading "0%" when it is small yet possible. */
export function chance(value: number): string {
  if (value > 0 && value < 1) return "<1%";
  return `${Math.round(value)}%`;
}

/** An average pick, e.g. "#12". Whole picks in the headline: the decimal
 *  is noise to a fan reading "where will we pick?". */
export function pickLabel(avg: number): string {
  return `#${Math.round(avg)}`;
}
