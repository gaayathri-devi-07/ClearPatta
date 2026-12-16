import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "../app/api/tts/route";

const req = (body: unknown) =>
  new Request("http://localhost/api/tts", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost", host: "localhost" },
    body: JSON.stringify(body),
  });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("/api/tts", () => {
  it("rejects unknown languages", async () => {
    expect((await POST(req({ text: "hi", language: "French" }))).status).toBe(400);
  });

  it("asks the browser to fall back when no voice provider is configured", async () => {
    vi.stubEnv("SARVAM_API_KEY", "");
    vi.stubEnv("ELEVENLABS_API_KEY", "");
    expect(await (await POST(req({ text: "வணக்கம்", language: "Tamil" }))).json()).toEqual({ fallback: true });
  });

  it("returns Sarvam audio as MP3 with the Tamil language code", async () => {
    vi.stubEnv("SARVAM_API_KEY", "test-key");
    const fetchMock = vi.fn(async () => Response.json({ audios: [Buffer.from("ID3audio").toString("base64")] }));
    vi.stubGlobal("fetch", fetchMock);
    const res = await POST(req({ text: "வணக்கம் test", language: "Tamil" }));
    expect(res.headers.get("content-type")).toBe("audio/mpeg");
    expect(Buffer.from(await res.arrayBuffer()).toString()).toBe("ID3audio");
    const sent = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(sent).toMatchObject({ language_code: "ta-IN", model: "bulbul:v3", output_audio_codec: "mp3" });
  });

  it("falls back when the provider errors", async () => {
    vi.stubEnv("SARVAM_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("bad", { status: 500 })));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await (await POST(req({ text: "another text", language: "Hindi" }))).json()).toEqual({ fallback: true });
  });
});
