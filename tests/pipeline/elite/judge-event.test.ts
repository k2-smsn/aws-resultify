import { describe, expect, it } from "vitest";
import { judgeEvent } from "../../../pipeline/src/elite/judge-event";

// Every name below is a real Lichess broadcast name.
function reasonOf(name: string): string {
  const decision = judgeEvent(name);
  return `${decision.elite ? "in" : "out"}: ${decision.reason}`;
}

describe("judgeEvent allow list", () => {
  it.each([
    ["FIDE World Chess Championship 2026", "World Championship"],
    ["FIDE World Championship 2024", "World Championship"],
    ["FIDE Candidates 2026: Open", "Candidates"],
    ["FIDE Candidates 2024 | Open", "Candidates"],
    ["FIDE World Cup 2025 | Finals", "World Cup"],
    ["FIDE World Cup 2025 | Round 1", "World Cup"],
    ["FIDE World Rapid & Blitz Championships 2026 | Rapid | Open | Boards 1-30", "World Rapid & Blitz"],
    ["FIDE World Rapid & Blitz Championships 2026 Blitz | Stage 1 | Open | Boards 31+", "World Rapid & Blitz"],
    ["FIDE World Rapid & Blitz Championships 2026 Blitz | Stage 2 | Open", "World Rapid & Blitz"],
    ["FIDE World Rapid & Blitz Championships 2025 | Blitz Open Knockout", "World Rapid & Blitz"],
    ["Tata Steel Chess 2026 | Masters", "Tata Steel Masters"],
    ["GCT: Sinquefield Cup 2026", "Grand Chess Tour"],
    ["GCT: 2025 Superbet Classic Romania", "Grand Chess Tour"],
    ["GCT: Saint Louis Rapid & Blitz 2026 | Blitz", "Grand Chess Tour"],
    ["2026 Grand Chess Tour Finals | Semifinals", "Grand Chess Tour"],
    ["Sinquefield Cup | Grand Chess Tour 2022", "Grand Chess Tour"],
    ["Esports World Cup 2026 | Playoffs", "Esports World Cup"],
    ["Esports World Cup 2026 | Group Stage | A", "Esports World Cup"],
    ["Esports World Cup 2025 | Group A", "Esports World Cup"],
    ["Esports World Cup 2026 | Play-in", "Esports World Cup"],
    ["MOVE Cup 2027", "MOVE Cup"],
    ["MOVE Cup 2027 | Knockout", "MOVE Cup"],
    ["Chess.com Speed Chess Championship 2025 | Finals", "Speed Chess Championship"],
    ["Chess.com Speed Chess Championship 2026", "Speed Chess Championship"],
  ])("lets %s in", (name, label) => {
    expect(reasonOf(name)).toBe(`in: allow list: ${label}`);
  });

  it("gives the world championship the heaviest weight", () => {
    expect(judgeEvent("FIDE World Chess Championship 2026").weight).toBeGreaterThan(
      judgeEvent("FIDE Candidates 2026: Open").weight,
    );
  });
});

describe("judgeEvent look-alikes", () => {
  it.each([
    "FIDE Candidates 2026: Women",
    "Women's Candidates Finals",
    "German Chess Championship 2026 | Candidates Men",
    "Candidates Blitz 2024",
    "Race to Candidates 2023 | Chartres",
    "4th FIDE World Championship for People with Disabilities",
    "Total Chess World Championship Tour Pilot 2026 | Finals",
    "Esports World Cup 2026 | Last Chance Qualifier A",
    "Esports World Cup 2025 | Last Chance Qualifier Playoffs",
    "Brilliant Move Cup Tournament A 2026",
    "Chess.com Speed Chess Championship 2026 | Qualifier 1",
    "Chess.com Women's Speed Chess Championship 2026",
    "Chess.com Junior Speed Chess Championship 2026",
    "SCC & ChessWork Invitational January 2024",
    "FIDE World Rapid & Blitz Championships 2026 | Rapid | Women",
    "FIDE World Rapid & Blitz Championships 2026 Blitz | Stage 2 | Women",
    "FIDE World Rapid & Blitz Championships 2025 | Blitz Women Knockout",
    "FIDE World Rapid & Blitz Team Championships 2025 | Blitz (Knockout Stage)",
    "FIDE World Rapid and Blitz U7-U17 Chess Championships 2026 | Rapid | O17",
    "FIDE World Cup Cadets 2025 | Open under 10 FINAL",
    "Maurizzi vs Grebnev | FIDE World Cup Qualification Match",
    "Tata Steel Chess 2026 | Challengers",
    "Tata Steel Chess 2026 | Amateurs Top Tienkamp",
    "Tata Steel India Rapid & Blitz 2026 | Rapid Men",
    "Amelia Grand Chess Tour 2026",
    "London Chess Classic 2026: Masters",
    "Norway Chess 2026 | Open",
  ])("keeps %s out", (name) => {
    expect(reasonOf(name)).toBe("out: not on the allow list");
  });
});

describe("judgeEvent variant rules", () => {
  it.each([
    "FIDE Freestyle Chess World Championship 2026 | Finals",
    "2019 Champions Showdown, Chess9LX - Blitz Round 14",
  ])("keeps %s out as a chess variant", (name) => {
    expect(reasonOf(name)).toBe("out: rule: not standard chess");
  });
});
