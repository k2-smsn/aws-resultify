// Ranks the elite games of the last days and prints them with every event decision, without storing anything.
import { config } from "../config";
import { rankGames } from "../rank/rank-games";
import { findCandidates } from "./find-candidates";
import type { Candidate, CandidateSearch, JudgedTour, RankedCandidate, Window } from "./types";

export interface DryRunOptions {
  days: number;
  // Also print every tour below the group expansion tier, not just their count.
  all: boolean;
}

export async function dryRun(options: DryRunOptions, now: number): Promise<void> {
  const window = lookBack(options.days, now);
  const search = await findCandidates(window);
  const ranked = rankGames(search.candidates);
  console.log(formatReport(options, window, search, ranked));
}

function lookBack(days: number, now: number): Window {
  return { since: now - days * 24 * 60 * 60 * 1000, until: now };
}

function formatReport(
  options: DryRunOptions,
  window: Window,
  search: CandidateSearch,
  ranked: RankedCandidate[],
): string {
  return [
    formatWindow(window),
    formatElite(search.tours, search.candidates),
    formatLeftOut(search.tours, options.all),
    formatFailures(search.failures),
    formatTopGames(ranked),
  ].join("\n\n");
}

function formatWindow(window: Window): string {
  return `Window: ${isoMinute(window.since)} to ${isoMinute(window.until)} UTC`;
}

function formatElite(tours: JudgedTour[], candidates: Candidate[]): string {
  const elite = tours.filter((tour) => tour.decision.elite).sort((a, b) => b.decision.weight - a.decision.weight);
  const lines = elite.map((tour) => {
    const games = candidates.filter((candidate) => candidate.tourId === tour.id).length;
    return `  IN   ${tierText(tour)} w${tour.decision.weight}  ${pad(`${games} games`, 9)} ${tour.name}  (${tour.decision.reason})`;
  });
  return [`ELITE EVENTS (${elite.length})`, ...lines].join("\n");
}

function formatLeftOut(tours: JudgedTour[], all: boolean): string {
  const out = tours.filter((tour) => !tour.decision.elite).sort((a, b) => (b.tier ?? 9) - (a.tier ?? 9));
  const shown = all ? out : out.filter((tour) => (tour.tier ?? 9) >= config.elite.groupExpandTier);
  const lines = shown.map((tour) => `  OUT  ${tierText(tour)}  ${tour.name}  (${tour.decision.reason})`);
  const hidden = out.length - shown.length;
  const footer = hidden > 0 ? [`  and ${hidden} more below tier ${config.elite.groupExpandTier}, shown with --all`] : [];
  return [`LEFT OUT (${out.length})`, ...lines, ...footer].join("\n");
}

function formatFailures(failures: string[]): string {
  if (failures.length === 0) return "LICHESS FAILURES: none, the window is complete";
  return [`LICHESS FAILURES (${failures.length}), the window would be read again`, ...failures.map((f) => `  ${f}`)].join(
    "\n",
  );
}

function formatTopGames(ranked: RankedCandidate[]): string {
  const top = ranked.slice(0, config.gamesPerRun);
  const lines = top.map((game, index) => {
    const players = `${playerText(game.white)} - ${playerText(game.black)}`;
    const score = `event ${game.eventWeight}, stage ${game.stage.weight} (${game.stage.kind}), players ${Math.round(game.playerScore)}`;
    return `  ${pad(`${index + 1}.`, 3)} ${game.result.padEnd(7)} ${players}\n       ${game.tourName} | ${game.roundName} | ${game.date} | ${game.timeControlTag ?? "?"}\n       ${score}  ${game.lichessUrl}`;
  });
  return [`TOP ${top.length} OF ${ranked.length} GAMES`, ...lines].join("\n");
}

function playerText(player: { name: string; rating?: number; title?: string }): string {
  return `${player.title ? `${player.title} ` : ""}${player.name}${player.rating ? ` ${player.rating}` : ""}`;
}

function tierText(tour: JudgedTour): string {
  return `t${tour.tier ?? "?"}`;
}

function pad(text: string, width: number): string {
  return text.padEnd(width);
}

function isoMinute(time: number): string {
  return new Date(time).toISOString().slice(0, 16).replace("T", " ");
}
