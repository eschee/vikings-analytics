import type { Metadata } from "next";

import { parseWeek } from "@/lib/format";
import { lookup, renderTeamPage, weekStaticParams } from "../../../render";

/** One chosen week in tank mode, like /min/tank/week/13. The checks on both URL
 *  segments, and the page itself, are shared: see ../../../render.tsx. */

type Params = Promise<{ team: string; week: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { team, week } = await params;
  const number = parseWeek(week);
  const found = await lookup(team).catch(() => null);
  if (!found || number === null) return {};
  return {
    title: `${found.nick} tank mode, week ${number} — WhoToRoot`,
    description: `Tanking? Which week ${number} NFL results move the ${found.nick} up the draft order.`,
  };
}

/** Finish a page that was not built ahead before sending anything. Otherwise
 *  Next.js sends an empty shell with status 200 before the allowlist check
 *  runs, so the first visit to a bad address is not a real 404. */
export const ensureStatic = "navigation";

export async function generateStaticParams() {
  return weekStaticParams();
}

export default async function TankWeekPage({ params }: { params: Params }) {
  const { team, week } = await params;
  return renderTeamPage(team, "tank", week);
}
