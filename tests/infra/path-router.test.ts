import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The CloudFront function is plain JavaScript with a global `handler`, so the test loads its source as a function.
type Router = (event: { request: { uri: string } }) => { uri: string };
const source = readFileSync(new URL("../../infra/functions/path-router.js", import.meta.url), "utf8");
const handler = new Function(`${source}; return handler;`)() as Router;

function route(uri: string): string {
  return handler({ request: { uri } }).uri;
}

describe("path router", () => {
  it("serves game and event pages from their HTML files", () => {
    expect(route("/game/AiVxfFne")).toBe("/game/AiVxfFne.html");
    expect(route("/event/qfkdt8mn/")).toBe("/event/qfkdt8mn.html");
  });

  it("gives app routes the index page and passes files", () => {
    expect(route("/")).toBe("/index.html");
    expect(route("/anything/else")).toBe("/index.html");
    expect(route("/content/index.json")).toBe("/content/index.json");
    expect(route("/assets/index-abc.js")).toBe("/assets/index-abc.js");
  });
});
