// Every tunable of the pipeline lives here, so tuning never means hunting through the code.

export const config = {
  region: "ap-southeast-2",
  gamesPerRun: 10,
  bedrockModelId: "au.anthropic.claude-haiku-5-5",
} as const;
