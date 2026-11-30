import type { Metadata } from "next";

import { lookup, renderTeamPage, teamStaticParams } from "../render";

/** Tank mode: which results help a team's DRAFT position. Same page as
 *  contend mode, ranked by the draft goals instead (see ../render.tsx). */

export async function generateMetadata({
  params,
}: {
  params: Promise<{ team: string }>;
}): Promise<Metadata> {
  const { team } = await params;
  const found = await lookup(team).catch(() => null);
  if (!found) return {};
  const nick = found.nick;
  return {
    title: `${nick} tank mode — WhoToRoot`,
    description: `Tanking? Which NFL results move the ${nick} up the draft order, and their chance at the #1 pick.`,
  };
}

/** Finish a page that was not built ahead before sending anything. Otherwise
 *  Next.js sends an empty shell with status 200 before the allowlist check
 *  runs, so the first visit to a bad address is not a real 404. */
export const ensureStatic = "navigation";

export async function generateStaticParams() {
  return teamStaticParams();
}

export default async function TankPage({
  params,
}: {
  params: Promise<{ team: string }>;
}) {
  const { team } = await params;
  return renderTeamPage(team, "tank");
}
