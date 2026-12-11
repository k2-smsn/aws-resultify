// The writer's model on Amazon Bedrock, called through the Converse API with structured output, so the answer is
// JSON that follows the schema of the call. The SDK's adaptive retry waits and tries again when Bedrock throttles.
import { BedrockRuntimeClient, ConverseCommand, type ConverseCommandOutput } from "@aws-sdk/client-bedrock-runtime";
import { config } from "../config";
import type { ChatMessage, TextModel } from "./types";

export function createBedrockModel(): TextModel {
  const client = new BedrockRuntimeClient({
    region: config.region,
    maxAttempts: config.writer.maxAttempts,
    retryMode: "adaptive",
  });
  return { complete: (system, messages, schema) => converse(client, system, messages, schema) };
}

async function converse(
  client: BedrockRuntimeClient,
  system: string,
  messages: ChatMessage[],
  schema: object,
): Promise<string> {
  const output = await client.send(converseCommand(system, messages, schema));
  return answerText(output);
}

function converseCommand(system: string, messages: ChatMessage[], schema: object): ConverseCommand {
  return new ConverseCommand({
    modelId: config.writer.modelId,
    system: [{ text: system }],
    messages: messages.map((message) => ({ role: message.role, content: [{ text: message.text }] })),
    inferenceConfig: { maxTokens: config.writer.maxTokens },
    outputConfig: {
      textFormat: {
        type: "json_schema",
        structure: { jsonSchema: { name: "game_text", schema: JSON.stringify(schema) } },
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
