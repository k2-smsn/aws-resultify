// Every Lichess request goes through here, so the rate limit rule lives in one place.
import { setTimeout as sleep } from "node:timers/promises";
import { config } from "../config";

export class LichessError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function lichessText(path: string, accept: string): Promise<string> {
  return requestText(config.lichess.baseUrl, path, accept);
}

export async function lichessJson<T>(path: string): Promise<T> {
  return JSON.parse(await lichessText(path, "application/json")) as T;
}

// The opening explorer is a separate Lichess host with the same rate limit rule.
export async function explorerJson<T>(path: string): Promise<T> {
  return JSON.parse(await requestText(config.lichess.explorerUrl, path, "application/json")) as T;
}

async function requestText(baseUrl: string, path: string, accept: string): Promise<string> {
  const response = await fetchWithRateLimit(`${baseUrl}${path}`, buildHeaders(accept));
  await throwUnlessOk(response, path);
  return response.text();
}

// A token is optional. It only raises the rate limit.
function buildHeaders(accept: string): Record<string, string> {
  const headers: Record<string, string> = { Accept: accept, "User-Agent": config.lichess.userAgent };
  const token = process.env["LICHESS_TOKEN"];
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

async function fetchWithRateLimit(url: string, headers: Record<string, string>): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const response = await fetchWithNetworkRetry(url, headers);
    if (response.status !== 429 || attempt >= config.lichess.maxRetries) return response;
    console.warn(`Lichess rate limit on ${url}, waiting ${config.lichess.rateLimitWaitMs / 1000} s.`);
    await sleep(config.lichess.rateLimitWaitMs);
  }
}

// `fetch` throws a TypeError when the connection drops before an answer arrives.
async function fetchWithNetworkRetry(url: string, headers: Record<string, string>): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fetch(url, { headers });
    } catch (error) {
      if (attempt >= config.lichess.networkRetries) throw error;
      await sleep(config.lichess.networkRetryWaitMs);
    }
  }
}

async function throwUnlessOk(response: Response, path: string): Promise<void> {
  if (response.ok) return;
  const body = (await response.text()).slice(0, 200);
  throw new LichessError(`Lichess answered ${response.status} for ${path}: ${body}`, response.status);
}
