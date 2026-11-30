import { shareImage } from "@/lib/shareImage";

/** The link-preview card for one chosen week. Without its own file this route
 *  would inherit the current week's card, and a link to a later week would
 *  preview the wrong picks. */

export const alt = "Who to root for — WhoToRoot";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ team: string; week: string }>;
}) {
  const { team, week } = await params;
  return shareImage(team, "contend", week);
}
