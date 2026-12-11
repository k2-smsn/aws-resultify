// Asks the model for the text and checks it. A draft with problems goes back once, in the same conversation, with
// the problems listed. A second draft with problems fails the game, so nothing unchecked is ever published.
import { SYSTEM_PROMPT, retryMessage } from "./prompt";
import { parseWriterText, writerSchema } from "./response-schema";
import type { ChatMessage, GameBrief, TextModel, WriterText } from "./types";
import { findProblems } from "./validate-text";

export class WriterError extends Error {
  constructor(
    gameId: string,
    readonly problems: string[],
  ) {
    super(`The writer gave no valid text for game ${gameId}: ${problems.join(" ")}`);
    this.name = "WriterError";
  }
}

export async function draftText(brief: GameBrief, model: TextModel): Promise<WriterText> {
  const firstMessages = openingMessages(brief);
  const first = await attempt(model, firstMessages, brief);
  if (first.text) return first.text;
  logRetry(brief.gameId, first.problems);
  const second = await attempt(model, retryMessages(firstMessages, first), brief);
  if (second.text) return second.text;
  throw new WriterError(brief.gameId, second.problems);
}

interface Draft {
  raw: string;
  // Undefined when the draft has problems.
  text: WriterText | undefined;
  problems: string[];
}

async function attempt(model: TextModel, messages: ChatMessage[], brief: GameBrief): Promise<Draft> {
  const raw = await model.complete(SYSTEM_PROMPT, messages, writerSchema(brief.sectionCount));
  const problems = reviewDraft(raw, brief);
  return { raw, text: problems.length ? undefined : parseWriterText(raw, brief.sectionCount), problems };
}

function reviewDraft(raw: string, brief: GameBrief): string[] {
  try {
    return findProblems(parseWriterText(raw, brief.sectionCount), brief);
  } catch (error) {
    return [`The answer is not valid JSON of the required shape: ${(error as Error).message}`];
  }
}

// One JSON line per retry, so the rules the model breaks most can be counted in the logs.
function logRetry(gameId: string, problems: string[]): void {
  console.log(JSON.stringify({ writerRetry: { gameId, problems } }));
}

function openingMessages(brief: GameBrief): ChatMessage[] {
  return [{ role: "user", text: brief.text }];
}

function retryMessages(messages: ChatMessage[], draft: Draft): ChatMessage[] {
  return [...messages, { role: "assistant", text: draft.raw }, { role: "user", text: retryMessage(draft.problems) }];
}
