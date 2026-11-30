import Link from "next/link";

import { teamPath } from "@/lib/format";
import type { PageData } from "@/lib/types";

/** Step through the weeks: "‹ Week 13 ›", plus a way back to the current one.
 *
 *  Links, not buttons, for the same reasons as ModeSwitch: each week has its
 *  own address, so the back button works and a week can be shared. The
 *  current week always links to the plain team address (/min), which keeps
 *  following the season, rather than to /min/week/12.
 *
 *  The arrows step through the weeks that have numbers, not week +/- 1, so
 *  they can never point at a page that does not exist. At either end the
 *  arrow is an empty space of the same size, so the label does not jump.
 *  Like everything in the banner, it draws only with the --team-* colours. */

function Arrow({
  href,
  label,
  symbol,
}: {
  href: string | null;
  label: string;
  symbol: string;
}) {
  // 44px square: a comfortable thumb target.
  const box = "flex h-11 w-11 items-center justify-center text-xl";
  if (href === null) return <span aria-hidden="true" className={box} />;
  return (
    <Link
      href={href}
      aria-label={label}
      className={`${box} rounded-full text-(--team-fg) hover:bg-(--team-soft)`}
    >
      <span aria-hidden="true">{symbol}</span>
    </Link>
  );
}

export default function WeekSwitcher({ data }: { data: PageData }) {
  const { teamAbbr, mode, week, currentWeek, weeks } = data;
  const index = weeks.indexOf(week);
  const prev = index > 0 ? weeks[index - 1] : null;
  const next =
    index >= 0 && index < weeks.length - 1 ? weeks[index + 1] : null;
  const href = (w: number) =>
    teamPath(teamAbbr, mode, w === currentWeek ? null : w);

  return (
    <nav aria-label="Week" className="flex flex-wrap items-center gap-x-3">
      <div className="inline-flex items-center rounded-full border border-(--team-line)">
        <Arrow
          href={prev === null ? null : href(prev)}
          label={`Previous: week ${prev}`}
          symbol="‹"
        />
        <span className="min-w-16 text-center text-sm font-semibold">
          Week {week}
        </span>
        <Arrow
          href={next === null ? null : href(next)}
          label={`Next: week ${next}`}
          symbol="›"
        />
      </div>
      {week !== currentWeek ? (
        <Link
          href={href(currentWeek)}
          className="py-3 text-sm font-semibold text-(--team-fg) underline underline-offset-2"
        >
          Current week
        </Link>
      ) : null}
    </nav>
  );
}
