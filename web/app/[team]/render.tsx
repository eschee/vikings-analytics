import { notFound } from "next/navigation";

import Guide from "@/components/Guide";
import Header from "@/components/Header";
import SeasonOver from "@/components/SeasonOver";
import {
  directory,
  loadPageData,
  teamAllowlist,
  weekToPrerender,
} from "@/lib/data";
import { parseWeek } from "@/lib/format";
import type { Mode } from "@/lib/types";

/** Look a URL segment up in the 32-team directory. Returns null for anything
 *  that is not a current team, so an unknown segment never reaches a query --
 *  the directory is one fixed query with no input. */
export async function lookup(segment: string) {
  const dir = await directory();
  const abbr = segment.toUpperCase();
  return dir.entries.find((t) => t.abbr === abbr) ?? null;
}

/** Every team's page is prerendered, in both modes. */
export async function teamStaticParams() {
  try {
    const teams = await teamAllowlist();
    return teams.map((abbr) => ({ team: abbr.toLowerCase() }));
  } catch {
    // No database at build time: prerender the one team we know rather than
    // failing the whole build. Unknown segments still hit the runtime check.
    return [{ team: "min" }];
  }
}

/** Next week's page is built ahead for every team; later weeks are rendered
 *  when first visited. Building all of them would be over a thousand pages in
 *  September, most never opened before the next refresh replaced them. */
export async function weekStaticParams() {
  try {
    const [teams, week] = await Promise.all([
      teamAllowlist(),
      weekToPrerender(),
    ]);
    if (teams.length > 0 && week !== null) {
      return teams.map((abbr) => ({
        team: abbr.toLowerCase(),
        week: String(week),
      }));
    }
  } catch {
    // No database at build time; fall through.
  }
  // Must not be empty (the build would fail). The runtime checks still apply.
  return [{ team: "min", week: "1" }];
}

/** THE ALLOWLIST. A URL segment is user input, so it is checked against the
 *  32 teams in the database before it reaches any other query, and anything
 *  else gets a real 404 rather than an empty page that looks like an answer.
 *  The check runs here, before loadPageData, so nothing reaches a query until
 *  the segment is known to be a team. loadPageData checks again, so the rule
 *  holds for any future caller.
 *
 *  If the allowlist cannot be read at all, `allowed` is empty and every team
 *  404s. Fail closed: better to serve nothing than to serve a page built from
 *  an unvalidated segment.
 *
 *  `dynamicParams = false` would have had the router reject unknown segments
 *  outright, but it is incompatible with cacheComponents, which this app uses.
 *  So this runtime check is the only gate.
 *
 *  The MODE is never read from the URL: each mode is its own route folder
 *  (app/[team]/page.tsx, app/[team]/tank/page.tsx) that passes a constant.
 *  Any other second segment, like /min/foo, matches no route and 404s.
 *
 *  A WEEK in the URL is checked twice: parseWeek accepts only plain digits,
 *  then loadPageData accepts only weeks the latest run has numbers for.
 *
 *  WHY loadPageData RETURNS A RESULT INSTEAD OF THROWING. It is a "use cache"
 *  function, and an error thrown across that boundary arrives as a different
 *  object, so `instanceof` silently fails. That turned an unknown team into a
 *  500 once already. A returned value crosses intact.
 */

function Notice({ title, message }: { title: string; message: string }) {
  return (
    <main className="mx-auto max-w-[600px] px-5 py-10">
      <h1 className="font-display text-2xl font-bold text-brand">{title}</h1>
      <p className="mt-3 text-sm text-muted">{message}</p>
    </main>
  );
}

/** Render one team's page in one mode. Shared by /[team] and /[team]/tank,
 *  so the allowlist check and the error handling cannot drift apart. */
export async function renderTeamPage(
  team: string,
  mode: Mode,
  /** The raw URL segment, or undefined on pages that show the current week. */
  weekSegment?: string,
) {
  const week = weekSegment === undefined ? null : parseWeek(weekSegment);
  if (weekSegment !== undefined && week === null) {
    notFound();
  }

  let allowed: string[];
  try {
    allowed = await teamAllowlist();
  } catch {
    allowed = [];
  }
  if (!allowed.includes(team.toUpperCase())) {
    notFound();
  }

  const result = await loadPageData(team, mode, week);
  if (!result.ok) {
    if (
      result.failure.reason === "unknown-team" ||
      result.failure.reason === "unknown-week"
    ) {
      notFound();
    }
    return (
      <Notice
        title={
          result.failure.reason === "no-database"
            ? "Not connected"
            : "No data yet"
        }
        message={result.failure.message}
      />
    );
  }

  // Both modes and every week address: none has a current guide any more.
  if (result.data.seasonEnd) {
    return <SeasonOver data={result.data} end={result.data.seasonEnd} />;
  }

  return (
    <>
      <Header data={result.data} />
      <Guide data={result.data} />
    </>
  );
}
