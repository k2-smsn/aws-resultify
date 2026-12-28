// The analyser Lambda: one game per SQS message. A failure is recorded on the game's row and thrown, so SQS tries the
// message again and then moves it to the dead-letter queue.
import type { Context, SQSEvent } from "aws-lambda";
import { pipelineStores } from "../aws/aws-deps";
import { requireEnv } from "../aws/env";
import { config } from "../config";
import { prepareStockfish } from "../engine/lambda-stockfish";
import { engineSettings } from "../engine/settings";
import type { EngineLaunch } from "../engine/types";
import { processGame } from "../analyser/process-game";
import { candidateOf } from "../queue/game-queue";
import { createBedrockModel } from "../writer/bedrock-model";

export async function handler(event: SQSEvent, context: Context): Promise<void> {
  const settings = { ...engineSettings(await stockfishLaunch()), stopAt: engineStopAt(context) };
  const stores = pipelineStores();
  const model = createBedrockModel();
  for (const record of event.Records) {
    const candidate = candidateOf(record.body);
    const { game } = await processGame(candidate, settings, stores, model);
    console.log(JSON.stringify({ done: game.id, tier: game.tier, sections: game.sections.length }));
  }
}

// The engine stops early enough to finish its last position and record the outcome before Lambda ends the call.
function engineStopAt(context: Context): number {
  return Date.now() + context.getRemainingTimeInMillis() - config.analyser.reserveMs;
}

let prepared: Promise<EngineLaunch> | undefined;

// The Stockfish bundle is copied once per container and reused by every later message.
function stockfishLaunch(): Promise<EngineLaunch> {
  prepared ??= prepareStockfish(requireEnv("LAMBDA_TASK_ROOT"));
  return prepared;
}
