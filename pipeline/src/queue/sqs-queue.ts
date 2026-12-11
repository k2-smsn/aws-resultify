// The AWS `GameQueue`: one SQS message per game.
import { SendMessageCommand, type SQSClient } from "@aws-sdk/client-sqs";
import { messageOf, type GameQueue } from "./game-queue";

export function createSqsQueue(client: SQSClient, queueUrl: string): GameQueue {
  return {
    send: async (candidate) => {
      await client.send(new SendMessageCommand({ QueueUrl: queueUrl, MessageBody: messageOf(candidate) }));
    },
  };
}
