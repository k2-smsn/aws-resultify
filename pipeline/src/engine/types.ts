// Engine evaluations as the pipeline stores them. Every score is from White's point of view, so a series of positions
// reads the same way whichever side is to move.

export interface EngineLine {
  // Centipawns, positive when White is better. Absent when the line is a forced mate.
  cp?: number;
  // Moves to mate, positive when White mates. 0 means the side to move in the position is already checkmated.
  mate?: number;
  // The principal variation in UCI notation, such as `e2e4`. Empty in a finished position.
  pv: string[];
}

export interface PositionEval {
  fen: string;
  depth: number;
  // The best line first, then the next best, up to the engine's MultiPV setting.
  lines: EngineLine[];
}

export interface GameEvals {
  gameId: string;
  engine: string;
  depth: number;
  multiPv: number;
  // The start position first, then the position after each ply. A run that was cut off holds only the first ones.
  positions: PositionEval[];
}

// How the engine process is started: the program to run and its arguments.
export type EngineLaunch = Pick<EngineSettings, "path" | "args">;

export interface EngineSettings {
  path: string;
  // Arguments for the program at `path`. Stockfish itself needs none, but a loader that starts it does.
  args: string[];
  threads: number;
  hashMb: number;
  multiPv: number;
  depth: number;
  startTimeoutMs: number;
  positionTimeoutMs: number;
  maxRestarts: number;
  // Unix milliseconds after which no new position is started. Absent when the run has no time limit, as locally.
  stopAt?: number;
}
