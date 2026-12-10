// Judges every recent tour, including the other sections of a group, which the top list does not show.
// A section such as "Masters" can be elite while the listed section, such as "Challengers", is not.
import { config } from "../config";
import { judgeEvent } from "../elite/judge-event";
import { getTour } from "../lichess/broadcasts";
import type { LichessTour, TopEntry } from "../lichess/types";
import type { JudgedTour } from "./types";

export async function judgeTours(entries: TopEntry[]): Promise<JudgedTour[]> {
  const listed = entries.map((entry) => judgeTour(entry.tour));
  const siblings = await judgeGroupSiblings(entries.filter(isWorthExpanding), listedIds(entries));
  return [...listed, ...siblings];
}

export function judgeTour(tour: LichessTour): JudgedTour {
  return {
    id: tour.id,
    name: tour.name,
    tier: tour.tier,
    url: tour.url,
    fideTc: tour.info?.fideTC,
    decision: judgeEvent(tour.name),
  };
}

function isWorthExpanding(entry: TopEntry): boolean {
  return entry.group !== undefined && (entry.tour.tier ?? 0) >= config.elite.groupExpandTier;
}

function listedIds(entries: TopEntry[]): Set<string> {
  return new Set(entries.map((entry) => entry.tour.id));
}

async function judgeGroupSiblings(entries: TopEntry[], listed: Set<string>): Promise<JudgedTour[]> {
  const seen = new Set(listed);
  const judged: JudgedTour[] = [];
  for (const entry of entries) {
    const detail = await getTour(entry.tour.id);
    for (const sibling of detail.group?.tours ?? []) {
      if (seen.has(sibling.id)) continue;
      seen.add(sibling.id);
      judged.push(await judgeSibling(sibling.id, `${detail.group?.name} | ${sibling.name}`));
    }
  }
  return judged;
}

// The group name and the section name together read like the tour name, such as "Tata Steel Chess 2026 | Masters",
// so a sibling that is out is judged without fetching it.
async function judgeSibling(id: string, groupedName: string): Promise<JudgedTour> {
  const byName = judgeEvent(groupedName);
  if (!byName.elite) return { id, name: groupedName, tier: undefined, url: "", fideTc: undefined, decision: byName };
  return judgeTour((await getTour(id)).tour);
}
