// Writes the text of one game: builds the brief from the facts and the engine lines, gets a checked draft from the
// model, and fills the game's verdict, keywords and section text. Every other field stays as the facts made it.
import type { Game } from "@resultify-aws/shared";
import type { GameEvals } from "../engine/types";
import type { GameFacts } from "../facts/types";
import { buildBrief } from "./build-brief";
import { draftText } from "./draft-text";
import type { TextModel, WriterText } from "./types";

export async function writeGame(facts: GameFacts, evals: GameEvals, model: TextModel): Promise<Game> {
  const brief = buildBrief(facts, evals);
  const text = await draftText(brief, model);
  return applyText(facts.game, text);
}

// Keywords take the game's tier, so they share its colour on the site.
function applyText(game: Game, text: WriterText): Game {
  return {
    ...game,
    verdict: text.verdict.trim(),
    keywords: text.keywords.map((keyword) => ({ text: keyword.trim(), tier: game.tier })),
    sections: game.sections.map((section, index) => ({
      ...section,
      title: text.sections[index]!.title.trim(),
      body: text.sections[index]!.body.trim(),
    })),
  };
}
