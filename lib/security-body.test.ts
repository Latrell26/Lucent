import { describe, expect, it } from "vitest";
import {
  RequestBodyTooLargeError,
  getClientIp,
  readJsonWithLimit,
} from "./security";

describe("getClientIp", () => {
  it("prefers x-real-ip over a spoofable X-Forwarded-For header", () => {
    const req = new Request("https://example.com/api/audit", {
      headers: {
        "x-real-ip": "203.0.113.9",
        "x-forwarded-for": "1.2.3.4, 203.0.113.9",
      },
    });

    expect(getClientIp(req)).toBe("203.0.113.9");
  });

  it("uses the last X-Forwarded-For hop when x-real-ip is absent", () => {
    const req = new Request("https://example.com/api/audit", {
      headers: { "x-forwarded-for": "1.2.3.4, 203.0.113.9" },
    });

    expect(getClientIp(req)).toBe("203.0.113.9");
  });

  it("returns unknown when no forwarding headers exist", () => {
    const req = new Request("https://example.com/api/audit");
    expect(getClientIp(req)).toBe("unknown");
  });
});

describe("readJsonWithLimit", () => {
  it("parses a JSON body within the limit", async () => {
    const req = new Request("https://example.com/api/audit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ domain: "example.com" }),
    });

    await expect(readJsonWithLimit(req, 1024)).resolves.toEqual({
      domain: "example.com",
    });
  });

  it("rejects an oversized declared body before parsing", async () => {
    const req = new Request("https://example.com/api/audit", {
      method: "POST",
      headers: { "content-length": "2048" },
      body: "x".repeat(2048),
    });

    await expect(readJsonWithLimit(req, 1024)).rejects.toBeInstanceOf(
      RequestBodyTooLargeError
    );
  });

  it("rejects an oversized streamed body without content-length", async () => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode("x".repeat(2048)));
        controller.close();
      },
    });
    const req = new Request("https://example.com/api/audit", {
      method: "POST",
      body: stream,
      // Required by undici when sending a stream body.
      duplex: "half",
    } as RequestInit);

    await expect(readJsonWithLimit(req, 1024)).rejects.toBeInstanceOf(
      RequestBodyTooLargeError
    );
  });
});
