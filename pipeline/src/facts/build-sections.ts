// The sections of a game in order: the opening at the first move out of theory, the kept moments, then the finish at
// the last move. A moment on the opening or the last move joins that section instead of making its own.
import type { Moment, OpeningFacts, PlyFacts, SectionFacts } from "./types";

export function buildSections(plies: PlyFacts[], opening: OpeningFacts, moments: Moment[]): SectionFacts[] {
  const openingPly = openingPlyOf(opening, plies.length);
  const finishPly = plies.length;
  const middle = moments.filter((moment) => moment.ply !== openingPly && moment.ply !== finishPly);
  return [
    sectionAt("opening", openingPly, plies, moments),
    ...middle.map((moment) => sectionAt("moment", moment.ply, plies, moments)),
    ...(finishPly === openingPly ? [] : [sectionAt("finish", finishPly, plies, moments)]),
  ];
}

// The novelty when there is one, otherwise the last move of theory, and never past the end of the game.
function openingPlyOf(opening: OpeningFacts, plyCount: number): number {
  const ply = opening.outOfBookPly ?? opening.bookPlies;
  return Math.max(1, Math.min(ply, plyCount));
}

function sectionAt(kind: SectionFacts["kind"], ply: number, plies: PlyFacts[], moments: Moment[]): SectionFacts {
  const tags = moments.find((moment) => moment.ply === ply)?.kinds ?? [];
  return { kind, tags, ply: plies[ply - 1]! };
}
