/** How a team's season ended, worked out from real games only.
 *
 *  WHY NOT THE MODEL. Once the last regular-season game is played the refresh
 *  job has nothing left to simulate, so it saves no new run. The newest odds
 *  were made BEFORE the final games and must not be shown as the outcome.
 *
 *  WHY NOT THE TIEBREAKERS. They live in Python (analysis/tiebreakers.py),
 *  checked against real brackets. A second copy here could drift from them.
 *  The bracket already contains the answer, so this reads it instead:
 *    - seeds 2-4 are division winners and host the Wild Card round;
 *    - seeds 5-7 are wild cards and travel;
 *    - the #1 seed rests, so it is the winner of the one division in its
 *      conference with no Wild Card host.
 *  If that division's lead is tied, the tiebreakers decide who won it. Rather
 *  than guess, the tied teams stay "unknown" until the Divisional round is
 *  listed and names the #1 seed.
 *
 *  Pure functions with no database access, so they can be run against past
 *  seasons. */

export interface SeasonGame {
  gameType: string;
  home: string;
  away: string;
  homeScore: number | null;
  awayScore: number | null;
  /** Display string, or null when the time is not set. */
  kickoff: string | null;
}

export interface SeasonTeam {
  abbr: string;
  nick: string;
  conference: string;
  division: string;
}

export type SeasonStatus =
  | "top_seed"
  | "division"
  | "wild_card"
  | "missed"
  | "unknown";

export interface PlayoffGame {
  round: string;
  opponentNick: string;
  /** Null until the game has been played. */
  won: boolean | null;
  /** This team's score first. Null until played. */
  score: string | null;
  kickoff: string | null;
}

export interface SeasonEnd {
  status: SeasonStatus;
  headline: string;
  detail: string;
  playoffGames: PlayoffGame[];
  /** Best record first, with the division winner on top once known. */
  division: {
    abbr: string;
    nick: string;
    record: string;
    wonDivision: boolean;
  }[];
}

const ROUNDS = ["WC", "DIV", "CON", "SB"];
const ROUND_NAMES: Record<string, string> = {
  WC: "Wild Card round",
  DIV: "Divisional round",
  CON: "Conference Championship",
  SB: "Super Bowl",
};
const WILD_CARD_GAMES = 6;

function played(g: SeasonGame): boolean {
  return g.homeScore !== null && g.awayScore !== null;
}

/** True once every regular-season game has a score, the same test the
 *  refresh job uses to decide there is nothing left to simulate. No games at
 *  all means missing data, not a finished season. */
export function regularSeasonOver(games: SeasonGame[]): boolean {
  const regular = games.filter((g) => g.gameType === "REG");
  return regular.length > 0 && regular.every(played);
}

function recordOf(abbr: string, games: SeasonGame[]) {
  let wins = 0;
  let losses = 0;
  let ties = 0;
  for (const g of games) {
    if (g.gameType !== "REG" || !played(g)) continue;
    if (g.home !== abbr && g.away !== abbr) continue;
    const margin =
      (g.homeScore! - g.awayScore!) * (g.home === abbr ? 1 : -1);
    if (margin > 0) wins += 1;
    else if (margin < 0) losses += 1;
    else ties += 1;
  }
  const total = wins + losses + ties;
  return {
    text: `${wins}-${losses}${ties ? `-${ties}` : ""}`,
    // A tie counts as half a win, as in the NFL standings.
    pct: total === 0 ? 0 : (wins + ties / 2) / total,
  };
}

/** Every team's status. All "unknown" until the whole Wild Card round is
 *  listed: with part of it, "not listed" would not mean "missed". */
export function seasonStatuses(
  games: SeasonGame[],
  teams: SeasonTeam[],
): Record<string, SeasonStatus> {
  const out: Record<string, SeasonStatus> = Object.fromEntries(
    teams.map((t) => [t.abbr, "unknown" as const]),
  );
  const byAbbr = new Map(teams.map((t) => [t.abbr, t]));
  const wildCard = games.filter(
    (g) => g.gameType === "WC" && byAbbr.has(g.home) && byAbbr.has(g.away),
  );
  const inWildCard = new Set(wildCard.flatMap((g) => [g.home, g.away]));
  if (
    wildCard.length !== WILD_CARD_GAMES ||
    inWildCard.size !== WILD_CARD_GAMES * 2
  ) {
    return out;
  }

  for (const t of teams) if (!inWildCard.has(t.abbr)) out[t.abbr] = "missed";
  for (const g of wildCard) {
    out[g.home] = "division";
    out[g.away] = "wild_card";
  }

  const inDivisional = new Set(
    games
      .filter((g) => g.gameType === "DIV")
      .flatMap((g) => [g.home, g.away]),
  );
  const hostDivisions = new Set(
    wildCard.map((g) => {
      const t = byAbbr.get(g.home)!;
      return `${t.conference} ${t.division}`;
    }),
  );

  for (const conf of new Set(teams.map((t) => t.conference))) {
    // Teams that could hold the bye: not playing in the Wild Card round, from
    // a division that has no Wild Card host.
    const resting = teams.filter(
      (t) =>
        t.conference === conf &&
        !inWildCard.has(t.abbr) &&
        !hostDivisions.has(`${t.conference} ${t.division}`),
    );
    const confirmed = resting.filter((t) => inDivisional.has(t.abbr));
    if (confirmed.length === 1) {
      out[confirmed[0].abbr] = "top_seed";
      continue;
    }
    const best = Math.max(...resting.map((t) => recordOf(t.abbr, games).pct));
    const leaders = resting.filter(
      (t) => recordOf(t.abbr, games).pct === best,
    );
    for (const t of leaders) {
      out[t.abbr] = leaders.length === 1 ? "top_seed" : "unknown";
    }
  }
  return out;
}

function playoffGamesOf(
  abbr: string,
  games: SeasonGame[],
  nickOf: (abbr: string) => string,
): PlayoffGame[] {
  return games
    .filter(
      (g) =>
        ROUNDS.includes(g.gameType) && (g.home === abbr || g.away === abbr),
    )
    .sort((a, b) => ROUNDS.indexOf(a.gameType) - ROUNDS.indexOf(b.gameType))
    .map((g) => {
      const home = g.home === abbr;
      const us = home ? g.homeScore : g.awayScore;
      const them = home ? g.awayScore : g.homeScore;
      const done = us !== null && them !== null && us !== them;
      return {
        round: ROUND_NAMES[g.gameType],
        opponentNick: nickOf(home ? g.away : g.home),
        won: done ? us > them : null,
        score: done ? `${us}–${them}` : null,
        kickoff: g.kickoff,
      };
    });
}

export function buildSeasonEnd(
  abbr: string,
  games: SeasonGame[],
  teams: SeasonTeam[],
): SeasonEnd | null {
  const team = teams.find((t) => t.abbr === abbr);
  if (!team || !regularSeasonOver(games)) return null;

  const statuses = seasonStatuses(games, teams);
  const status = statuses[abbr];
  const nicks = new Map(teams.map((t) => [t.abbr, t.nick]));
  const playoffGames = playoffGamesOf(
    abbr,
    games,
    (a) => nicks.get(a) ?? a,
  );
  const divisionName = `${team.conference} ${team.division}`;

  const entry: Record<SeasonStatus, string> = {
    top_seed: `They won the ${divisionName} and the ${team.conference}'s #1 seed.`,
    division: `They won the ${divisionName}.`,
    wild_card: "They made the playoffs as a wild card.",
    missed: "Their season ended with the regular season.",
    unknown:
      "Their playoff result isn't confirmed in our data yet. It will appear after an update that includes it.",
  };

  const lost = playoffGames.find((g) => g.won === false);
  const wonTitle = playoffGames.some(
    (g) => g.round === ROUND_NAMES.SB && g.won === true,
  );
  let headline: string;
  if (wonTitle) headline = `The ${team.nick} won the Super Bowl`;
  else if (lost) {
    headline =
      lost.round === ROUND_NAMES.SB
        ? `The ${team.nick} lost in the Super Bowl`
        : `The ${team.nick} were knocked out in the ${lost.round}`;
  } else if (status === "missed") {
    headline = `The ${team.nick} missed the playoffs`;
  } else if (status === "unknown") {
    headline = "The regular season is over";
  } else headline = `The ${team.nick} made the playoffs`;

  const division = teams
    .filter(
      (t) =>
        t.conference === team.conference && t.division === team.division,
    )
    .map((t) => {
      const record = recordOf(t.abbr, games);
      return {
        abbr: t.abbr,
        nick: t.nick,
        record: record.text,
        pct: record.pct,
        wonDivision:
          statuses[t.abbr] === "division" || statuses[t.abbr] === "top_seed",
      };
    })
    .sort(
      (a, b) =>
        Number(b.wonDivision) - Number(a.wonDivision) ||
        b.pct - a.pct ||
        a.nick.localeCompare(b.nick),
    )
    .map(({ abbr, nick, record, wonDivision }) => ({
      abbr, nick, record, wonDivision,
    }));

  return { status, headline, detail: entry[status], playoffGames, division };
}
