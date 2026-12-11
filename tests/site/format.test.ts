import { describe, expect, it } from "vitest";
import { dateLabel, displayName, moveLabel, resultText, timeControlTag, winnerOf } from "../../site/src/content/format";

describe("site format", () => {
  it("turns a PGN name into given name first", () => {
    expect(displayName("Sindarov, Javokhir")).toBe("Javokhir Sindarov");
    expect(displayName("Gukesh D")).toBe("Gukesh D");
  });

  it("shows a draw with halves and finds the winner", () => {
    expect(resultText("1/2-1/2")).toBe("½-½");
    expect(resultText("1-0")).toBe("1-0");
    expect(winnerOf("0-1")).toBe("black");
    expect(winnerOf("1/2-1/2")).toBeUndefined();
  });

  it("labels a move from the position before it", () => {
    expect(moveLabel("r2qkb1r/ppp2ppp/2np4/5b2/8/2P1BN2/PPP2PPP/R2QKB1R w KQkq - 3 8", "Qd5")).toBe("8.Qd5");
    expect(moveLabel("r2qkb1r/ppp2ppp/2np4/5b2/3Q4/2P1BN2/PPP2PPP/R3KB1R b KQkq - 4 8", "Nb4")).toBe("8...Nb4");
  });

  it("writes the year only for another year", () => {
    const today = new Date("2026-12-11T10:00:00Z");
    expect(dateLabel("2026-12-08", today)).toBe("Tue 8 Dec");
    expect(dateLabel("2025-12-08", today)).toBe("Mon, 8 Dec 2025");
  });

  it("tags every time control but classical", () => {
    expect(timeControlTag("classical")).toBeUndefined();
    expect(timeControlTag("rapid")).toBe("Rapid");
  });
});
