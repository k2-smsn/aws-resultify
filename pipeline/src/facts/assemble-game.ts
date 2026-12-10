// The game file as the site reads it, with every fact filled and the text fields left empty for the writer.
// A section's board shows the position before its move, with an arrow for the move played.
import type { Game, Section, Tier, TimeControl } from "@resultify-aws/shared";
import { config } from "../config";
import type { Candidate } from "../planner/types";
import { readerStageLabel } from "./stage-label";
import type { SectionFacts } from "./types";

export function assembleGame(candidate: Candidate, timeControl: TimeControl, tier: Tier, sections: SectionFacts[]): Game {
  return {
    id: candidate.gameId,
    eventId: candidate.tourId,
    eventName: candidate.tourName,
    date: candidate.date,
    round: candidate.roundName,
    stage: readerStageLabel(candidate.roundName),
    white: candidate.white,
    black: candidate.black,
    result: candidate.result,
    timeControl,
    tier,
    readMinutes: readMinutes(sections.length),
    verdict: "",
    keywords: [],
    sections: sections.map(toSection),
    lichessUrl: candidate.lichessUrl,
  };
}

function readMinutes(sectionCount: number): number {
  const { verdictWords, sectionWords, wordsPerMinute } = config.facts;
  return Math.max(1, Math.ceil((verdictWords + sectionCount * sectionWords) / wordsPerMinute));
}

function toSection(facts: SectionFacts): Section {
  const { ply } = facts;
  return {
    kind: facts.kind,
    title: "",
    body: "",
    ply: ply.ply,
    fen: ply.fenBefore,
    move: ply.san,
    arrow: [ply.uci.slice(0, 2), ply.uci.slice(2, 4)],
  };
}
