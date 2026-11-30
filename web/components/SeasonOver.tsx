import Link from "next/link";

import { bannerStyle } from "./Header";
import ShareButton from "./ShareButton";
import TeamPicker from "./TeamPicker";
import { seasonShareText } from "@/lib/share";
import type { PageData } from "@/lib/types";
import type { SeasonEnd } from "@/lib/seasonEnd";

/** A team's page once the regular season is over: how it ended, in place of
 *  the guide.
 *
 *  It shows only real results. There are no odds, no picks, no week or mode
 *  switch and no "Updated" stamp, because all of those come from the last
 *  simulation, which ran before the final games. */
export default function SeasonOver({
  data,
  end,
}: {
  data: PageData;
  end: SeasonEnd;
}) {
  const divisionKnown = end.division.some((t) => t.wonDivision);
  return (
    <>
      <header
        style={bannerStyle(data.theme)}
        className="bg-(--team-bg) pt-5 pb-7 text-(--team-fg) lg:pt-6 lg:pb-9"
      >
        <div className="relative mx-auto max-w-[600px] px-5">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/"
              className="font-display text-xl font-bold tracking-tight"
            >
              WhoToRoot
              <span className="sr-only"> — choose a different team</span>
            </Link>
            <TeamPicker
              current={data.teamAbbr}
              currentNick={data.teamNick}
              teams={data.directory}
              mode={data.mode}
            />
          </div>
          <p className="mt-5 text-sm text-(--team-muted)">
            {data.season} season · {data.teamNick} {data.recordText}
          </p>
          <h1 className="font-display mt-3 text-[34px] leading-[1.12] font-bold">
            {end.headline}
          </h1>
          <p className="mt-3 text-sm text-(--team-muted)">{end.detail}</p>
        </div>
      </header>

      <main className="mx-auto max-w-[600px] space-y-6 px-5 py-6">
        {data.mode === "tank" ? (
          <p className="rounded-2xl border border-line bg-card px-5 py-4 text-sm leading-relaxed text-muted">
            <span className="font-semibold text-brand">
              Tank mode is done for the season.
            </span>{" "}
            Our last draft projection was made before the final games, so it
            isn&apos;t shown. We don&apos;t list the final draft order.
          </p>
        ) : null}

        {end.playoffGames.length > 0 ? (
          <section className="rounded-2xl border border-line bg-card p-5">
            <h2 className="font-display text-xl font-bold text-brand">
              Playoffs
            </h2>
            <ul className="mt-2 divide-y divide-line">
              {end.playoffGames.map((g) => (
                <li
                  key={g.round}
                  className="flex items-baseline justify-between gap-4 py-3 text-sm"
                >
                  <span>
                    <span className="block font-semibold text-brand">
                      {g.round}
                    </span>
                    <span className="text-muted">vs. {g.opponentNick}</span>
                  </span>
                  <span className="text-right font-semibold text-brand tabular-nums">
                    {g.won === null
                      ? (g.kickoff ?? "Time not set")
                      : `${g.won ? "Won" : "Lost"} ${g.score}`}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="rounded-2xl border border-line bg-card p-5">
          <h2 className="font-display text-xl font-bold text-brand">
            Final {data.division} records
          </h2>
          <ul className="mt-2 divide-y divide-line">
            {end.division.map((t) => (
              <li
                key={t.abbr}
                className={`flex items-baseline justify-between gap-4 py-3 text-sm text-brand ${
                  t.abbr === data.teamAbbr ? "font-bold" : ""
                }`}
              >
                <span>
                  {t.nick}
                  {t.wonDivision ? (
                    <span className="font-normal text-muted">
                      {" "}
                      · Division winner
                    </span>
                  ) : null}
                </span>
                <span className="tabular-nums">{t.record}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">
            {divisionKnown
              ? "Below the division winner, teams with the same record are in alphabetical order, not tiebreaker order."
              : "The division winner isn't confirmed yet. Teams with the same record are in alphabetical order, not tiebreaker order."}
          </p>
        </section>

        <ShareButton
          title={`${data.teamNick} ${data.season} season — WhoToRoot`}
          text={seasonShareText(data, end)}
          label="Share how it ended"
        />
        <footer className="pb-4 text-center">
          <a
            href="/how-it-works"
            className="inline-block text-sm font-medium text-brand underline underline-offset-4"
          >
            How this works
          </a>
        </footer>
      </main>
    </>
  );
}
