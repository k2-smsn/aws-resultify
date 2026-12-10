// Evaluates positions one after another with one engine process, started on first use. When the engine crashes or
// does not answer in time, it is killed and a fresh one tries the same position again, up to `maxRestarts` times.
import { readSearch } from "./read-search";
import type { EngineSettings, PositionEval } from "./types";
import { UciEngine } from "./uci-engine";

export class EngineSession {
  private engine: UciEngine | undefined;
  private engineName = "unknown engine";

  constructor(private readonly settings: EngineSettings) {}

  get name(): string {
    return this.engineName;
  }

  async evaluate(fen: string): Promise<PositionEval> {
    let lastError: unknown;
    for (let attempt = 0; attempt <= this.settings.maxRestarts; attempt++) {
      try {
        return await this.searchOnce(fen);
      } catch (error) {
        lastError = error;
        this.close();
      }
    }
    throw new Error(`The engine failed on ${fen}: ${errorText(lastError)}`);
  }

  close(): void {
    this.engine?.kill();
    this.engine = undefined;
  }

  private async searchOnce(fen: string): Promise<PositionEval> {
    const engine = await this.running();
    const output = await engine.search(fen, this.settings.depth, this.settings.positionTimeoutMs);
    return readSearch(fen, output);
  }

  private async running(): Promise<UciEngine> {
    this.engine ??= await UciEngine.start(this.settings.path, this.settings);
    this.engineName = this.engine.name;
    return this.engine;
  }
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
