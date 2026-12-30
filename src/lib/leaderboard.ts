import "server-only";
import { query } from "./db";
import { getKid, getParent, todayEastern } from "./family";
import { computeStats, seasonFor, type SeasonStats, type SkiDay } from "./stats";

export type Viewer = { familyId: string; familyName: string; skierId: string | null };

/**
 * Whoever is signed in on this device, kid or parent, with the family they may see.
 * "no-family" is a signed-in parent who hasn't started or joined a family yet.
 */
export async function getViewer(): Promise<Viewer | "no-family" | null> {
  const kid = await getKid();
  if (kid) return { familyId: kid.family_id, familyName: kid.family_name, skierId: kid.id };

  const parent = await getParent();
  if (!parent) return null;
  if (!parent.family) return "no-family";
  const skier = await query<{ id: string }>("SELECT id FROM kids WHERE parent_user_id = $1", [parent.user.id]);
  return { familyId: parent.family.id, familyName: parent.family.name, skierId: skier[0]?.id ?? null };
}

export type FamilyMember = { id: string; nickname: string; avatar: string; stats: SeasonStats };
export type FamilyStats = { members: FamilyMember[]; total: SeasonStats };

/**
 * This season's stats for everyone in a family, at one mountain or (with null) all of them.
 * Notes and labels are private, so they are never loaded here.
 */
export async function getFamilyStats(familyId: string, resortSlug: string | null): Promise<FamilyStats> {
  const season = seasonFor(todayEastern());
  const [skiers, days] = await Promise.all([
    query<{ id: string; nickname: string; avatar: string }>(
      "SELECT id, nickname, avatar FROM kids WHERE family_id = $1 ORDER BY created_at",
      [familyId],
    ),
    query<SkiDay & { kid_id: string }>(
      `SELECT d.id, d.kid_id, to_char(d.day, 'YYYY-MM-DD') AS day, d.resort_slug, d.runs,
              d.favorite_trail, d.mood, d.first_chair, NULL AS label, NULL AS notes, NULL AS ski_id, NULL AS ski_name
         FROM ski_days d JOIN kids k ON k.id = d.kid_id
        WHERE k.family_id = $1 AND d.day BETWEEN $2 AND $3
          AND ($4::text IS NULL OR d.resort_slug = $4)`,
      [familyId, season.start, season.end, resortSlug],
    ),
  ]);
  return {
    members: skiers.map((s) => ({
      ...s,
      stats: computeStats(
        days.filter((d) => d.kid_id === s.id),
        season.label,
      ),
    })),
    total: computeStats(days, season.label),
  };
}
