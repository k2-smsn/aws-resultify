import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LichessError, lichessJson } from "../../../pipeline/src/lichess/http";

// The wait after a rate limit is a minute, so the tests skip it.
vi.mock("node:timers/promises", () => ({ setTimeout: vi.fn(async () => undefined) }));

const PATH = "/api/broadcast/tour1";
const TOKEN = "lip_secret";
const fetchMock = vi.fn<typeof fetch>();
const warn = vi.spyOn(console, "warn");

function answer(status: number, body: unknown = {}): Response {
  return new Response(JSON.stringify(body), { status });
}

function sentTokens(): (string | undefined)[] {
  return fetchMock.mock.calls.map(([, init]) => (init?.headers as Record<string, string>)["Authorization"]);
}

beforeEach(() => {
  fetchMock.mockReset();
  warn.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("LICHESS_TOKEN", TOKEN);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("lichessJson with a token", () => {
  it("sends the token once when Lichess accepts it", async () => {
    fetchMock.mockResolvedValueOnce(answer(200, { ok: true }));

    expect(await lichessJson(PATH)).toEqual({ ok: true });
    expect(sentTokens()).toEqual([`Bearer ${TOKEN}`]);
    expect(warn).not.toHaveBeenCalled();
  });

  it.each([401, 403])("reads the page without the token after a %i", async (status) => {
    fetchMock.mockResolvedValueOnce(answer(status)).mockResolvedValueOnce(answer(200, { ok: true }));

    expect(await lichessJson(PATH)).toEqual({ ok: true });
    expect(sentTokens()).toEqual([`Bearer ${TOKEN}`, undefined]);
  });

  it("warns about a refused token without showing it", async () => {
    fetchMock.mockResolvedValueOnce(answer(403)).mockResolvedValueOnce(answer(200));

    await lichessJson(PATH);

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toContain("trying without it");
    expect(warn.mock.calls[0]![0]).not.toContain(TOKEN);
  });

  it("fails when the page is refused without the token too", async () => {
    fetchMock.mockResolvedValueOnce(answer(403)).mockResolvedValueOnce(answer(403));

    const error = await lichessJson(PATH).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(LichessError);
    expect((error as LichessError).status).toBe(403);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([404, 500])("does not try again after a %i, which is not about the token", async (status) => {
    fetchMock.mockResolvedValueOnce(answer(status));

    await expect(lichessJson(PATH)).rejects.toMatchObject({ status });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("keeps the token after a rate limit", async () => {
    fetchMock.mockResolvedValueOnce(answer(429)).mockResolvedValueOnce(answer(200, { ok: true }));

    expect(await lichessJson(PATH)).toEqual({ ok: true });
    expect(sentTokens()).toEqual([`Bearer ${TOKEN}`, `Bearer ${TOKEN}`]);
  });
});

describe("lichessJson without a token", () => {
  beforeEach(() => vi.stubEnv("LICHESS_TOKEN", ""));

  it("sends no token", async () => {
    fetchMock.mockResolvedValueOnce(answer(200, { ok: true }));

    expect(await lichessJson(PATH)).toEqual({ ok: true });
    expect(sentTokens()).toEqual([undefined]);
  });

  it("does not try a refused page again", async () => {
    fetchMock.mockResolvedValueOnce(answer(403));

    await expect(lichessJson(PATH)).rejects.toMatchObject({ status: 403 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
