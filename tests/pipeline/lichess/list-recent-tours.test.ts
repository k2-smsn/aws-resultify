import { beforeEach, describe, expect, it, vi } from "vitest";
import { getTopPage } from "../../../pipeline/src/lichess/broadcasts";
import { listRecentTours } from "../../../pipeline/src/lichess/list-recent-tours";
import type { TopEntry, TopPage } from "../../../pipeline/src/lichess/types";

vi.mock("../../../pipeline/src/lichess/broadcasts", () => ({ getTopPage: vi.fn() }));

const topPage = vi.mocked(getTopPage);
const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 16);

function entry(id: string, finishedAt: number): TopEntry {
  const tour = { id, name: id, slug: id, url: `https://lichess.org/broadcast/${id}` };
  return { tour, round: { id: `${id}-r`, name: "Round 1", slug: "round-1", url: tour.url, finishedAt } };
}

function page(results: TopEntry[], nextPage: number | null): TopPage {
  return { active: [], past: { currentPage: 1, nextPage, currentPageResults: results } };
}

function idsOf(entries: TopEntry[]): string[] {
  return entries.map((item) => item.tour.id);
}

describe("listRecentTours", () => {
  beforeEach(() => topPage.mockReset());

  it("reads past a page that holds one tour older than the window", async () => {
    topPage
      .mockResolvedValueOnce(page([entry("today", NOW - DAY), entry("stray", NOW - 9 * DAY)], 2))
      .mockResolvedValueOnce(page([entry("wch", NOW - 6 * DAY), entry("old", NOW - 8 * DAY)], 3))
      .mockResolvedValueOnce(page([entry("older", NOW - 10 * DAY)], 4));

    const tours = await listRecentTours(NOW - 7 * DAY);

    expect(idsOf(tours)).toEqual(["today", "wch"]);
    expect(topPage).toHaveBeenCalledTimes(3);
  });

  it("stops at the first page with nothing inside the window", async () => {
    topPage.mockResolvedValueOnce(page([entry("old", NOW - 2 * DAY)], 2));

    const tours = await listRecentTours(NOW - DAY);

    expect(tours).toEqual([]);
    expect(topPage).toHaveBeenCalledTimes(1);
  });
});
