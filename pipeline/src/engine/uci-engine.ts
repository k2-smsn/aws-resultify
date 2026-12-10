// One running UCI engine process. It answers one request at a time: a request sends its commands and collects the
// engine's output lines until the line that ends the answer. A request that times out, or an engine that exits,
// rejects the request, and the caller then kills this engine and starts a new one.
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createInterface } from "node:readline";

export interface EngineOptions {
  args: string[];
  threads: number;
  hashMb: number;
  multiPv: number;
  startTimeoutMs: number;
}

interface Collector {
  lines: string[];
  isLast: (line: string) => boolean;
  resolve: (lines: string[]) => void;
  reject: (error: Error) => void;
  timer: NodeJS.Timeout;
}

export class UciEngine {
  private collector: Collector | undefined;
  private exitError: Error | undefined;
  private engineName = "unknown engine";

  private constructor(private readonly child: ChildProcessWithoutNullStreams) {}

  static async start(path: string, options: EngineOptions): Promise<UciEngine> {
    const engine = new UciEngine(spawnEngine(path, options.args));
    engine.listen();
    engine.engineName = await engine.handshake(options).catch((error: unknown) => engine.killAndThrow(error));
    return engine;
  }

  get name(): string {
    return this.engineName;
  }

  // The output lines of one search, ending with the `bestmove` line.
  search(fen: string, depth: number, timeoutMs: number): Promise<string[]> {
    return this.request([`position fen ${fen}`, `go depth ${depth}`], isBestMove, timeoutMs);
  }

  kill(): void {
    this.child.stdin.end("quit\n");
    this.child.kill();
  }

  private killAndThrow(error: unknown): never {
    this.kill();
    throw error;
  }

  private async handshake(options: EngineOptions): Promise<string> {
    const uciLines = await this.request(["uci"], (line) => line === "uciok", options.startTimeoutMs);
    const setup = [...optionCommands(options), "ucinewgame", "isready"];
    await this.request(setup, (line) => line === "readyok", options.startTimeoutMs);
    return readEngineName(uciLines);
  }

  private listen(): void {
    const reader = createInterface({ input: this.child.stdout });
    reader.on("line", (line) => this.receive(line.trim()));
    this.child.once("exit", (code) => this.fail(new Error(`The engine exited with code ${code}.`)));
    this.child.once("error", (error) => this.fail(error));
    // Writing to an engine that has already exited raises a pipe error. The exit has failed the request already.
    this.child.stdin.on("error", () => undefined);
  }

  private request(commands: string[], isLast: (line: string) => boolean, timeoutMs: number): Promise<string[]> {
    if (this.exitError) return Promise.reject(this.exitError);
    if (this.collector) return Promise.reject(new Error("The engine is still busy with another request."));
    const answer = new Promise<string[]>((resolve, reject) => {
      const timer = setTimeout(() => this.fail(new Error(`The engine gave no answer within ${timeoutMs} ms.`)), timeoutMs);
      this.collector = { lines: [], isLast, resolve, reject, timer };
    });
    this.child.stdin.write(commands.map((command) => `${command}\n`).join(""));
    return answer;
  }

  private receive(line: string): void {
    const collector = this.collector;
    if (!collector) return;
    collector.lines.push(line);
    if (!collector.isLast(line)) return;
    this.finish(collector);
    collector.resolve(collector.lines);
  }

  private fail(error: Error): void {
    this.exitError ??= error;
    const collector = this.collector;
    if (!collector) return;
    this.finish(collector);
    collector.reject(error);
  }

  private finish(collector: Collector): void {
    clearTimeout(collector.timer);
    this.collector = undefined;
  }
}

function spawnEngine(path: string, args: string[]): ChildProcessWithoutNullStreams {
  return spawn(path, args, { stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
}

function optionCommands(options: EngineOptions): string[] {
  return [
    `setoption name Threads value ${options.threads}`,
    `setoption name Hash value ${options.hashMb}`,
    `setoption name MultiPV value ${options.multiPv}`,
  ];
}

function readEngineName(lines: string[]): string {
  const idLine = lines.find((line) => line.startsWith("id name "));
  return idLine ? idLine.slice("id name ".length) : "unknown engine";
}

function isBestMove(line: string): boolean {
  return line.startsWith("bestmove");
}
