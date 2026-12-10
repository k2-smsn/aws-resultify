// The writer's model on Amazon Bedrock, called through the Converse API with structured output, so the answer is
// JSON that follows `WRITER_SCHEMA`. The SDK's adaptive retry waits and tries again when Bedrock throttles.
import { BedrockRuntimeClient, ConverseCommand, type ConverseCommandOutput } from "@aws-sdk/client-bedrock-runtime";
import { config } from "../config";
import { WRITER_SCHEMA } from "./response-schema";
import type { ChatMessage, TextModel } from "./types";

export function createBedrockModel(): TextModel {
  const client = new BedrockRuntimeClient({
    region: config.region,
    maxAttempts: config.writer.maxAttempts,
    retryMode: "adaptive",
  });
  return { complete: (system, messages) => converse(client, system, messages) };
}

async function converse(client: BedrockRuntimeClient, system: string, messages: ChatMessage[]): Promise<string> {
  const output = await client.send(converseCommand(system, messages));
  return answerText(output);
}

function converseCommand(system: string, messages: ChatMessage[]): ConverseCommand {
  return new ConverseCommand({
    modelId: config.writer.modelId,
    system: [{ text: system }],
    messages: messages.map((message) => ({ role: message.role, content: [{ text: message.text }] })),
    inferenceConfig: { maxTokens: config.writer.maxTokens },
    outputConfig: {
      textFormat: {
        type: "json_schema",
        structure: { jsonSchema: { name: "game_text", schema: JSON.stringify(WRITER_SCHEMA) } },
      },
    },
  });
}

// A cut-off answer is incomplete JSON, so it fails here with a clear reason instead of as a parse error.
function answerText(output: ConverseCommandOutput): string {
  if (output.stopReason !== "end_turn") throw new Error(`Bedrock stopped with ${output.stopReason}.`);
  const text = (output.output?.message?.content ?? []).map((block) => block.text ?? "").join("");
  if (!text) throw new Error("Bedrock gave an empty answer.");
  return text;
}
