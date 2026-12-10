import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { requestProjectDigest } from "@/components/request-digest";

const FAILED = {
  status: "error",
  digest: null,
  notice: null,
  message: "The digest could not be made. Try again.",
  runsLeft: null,
};

const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("requestProjectDigest", () => {
  test("POSTs to this project's digest route, uncached, with the session cookie", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        status: "ready",
        digest: "Done.",
        notice: null,
        message: null,
        runsLeft: 1,
      }),
    );

    await requestProjectDigest("10000000-0000-4000-8000-000000000001");

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/digest/10000000-0000-4000-8000-000000000001");
    expect(init).toMatchObject({
      method: "POST",
      cache: "no-store",
      credentials: "same-origin",
    });
  });

  test("escapes the project id in the path", async () => {
    fetchMock.mockResolvedValue(jsonResponse(FAILED, 404));

    await requestProjectDigest("../sign-in?x=1");

    expect(fetchMock.mock.calls[0][0]).toBe("/api/digest/..%2Fsign-in%3Fx%3D1");
  });

  test("returns the route's answer, with the hours table", async () => {
    const ready = {
      status: "ready",
      digest: "Done.",
      notice: "5 older entries were left out.",
      message: null,
      runsLeft: 0,
      hours: [
        {
          member: "cara@example.com",
          plannedHours: 10,
          loggedHours: 2,
          plannedMinusLogged: 8,
        },
      ],
    };
    fetchMock.mockResolvedValue(jsonResponse(ready));

    expect(await requestProjectDigest("p1")).toEqual(ready);
  });

  // An error status still carries a readable message in JSON.
  test("returns a refusal's message from an error status", async () => {
    const limit = {
      status: "limit",
      digest: null,
      notice: null,
      message:
        "You've used today's 2 digests. Try again after the daily reset.",
      runsLeft: 0,
    };
    fetchMock.mockResolvedValue(jsonResponse(limit, 429));

    expect(await requestProjectDigest("p1")).toEqual(limit);
  });

  test("a network failure: a readable message", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    expect(await requestProjectDigest("p1")).toEqual(FAILED);
  });

  // A signed-out request is redirected to the sign-in page by the proxy,
  // which answers with HTML.
  test("an answer that is not JSON: a readable message", async () => {
    fetchMock.mockResolvedValue(
      new Response("<html></html>", {
        status: 200,
        headers: { "content-type": "text/html" },
      }),
    );

    expect(await requestProjectDigest("p1")).toEqual(FAILED);
  });

  test.each([
    ["not an object", "hello"],
    ["an unknown status", { ...FAILED, status: "maybe" }],
    ["a digest that is not text", { ...FAILED, status: "ready", digest: 5 }],
    ["runs left that is not a number", { ...FAILED, runsLeft: "2" }],
    ["hours that are not rows", { ...FAILED, hours: [{ member: 1 }] }],
  ])("JSON of the wrong shape (%s): a readable message", async (_n, body) => {
    fetchMock.mockResolvedValue(jsonResponse(body));

    expect(await requestProjectDigest("p1")).toEqual(FAILED);
  });
});
