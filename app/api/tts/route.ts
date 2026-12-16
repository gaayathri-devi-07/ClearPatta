import { createHash } from "node:crypto";
import { z } from "zod";
import { clientIp, rateLimit, sameOrigin } from "@/lib/security";

export const runtime = "nodejs";
export const maxDuration = 60;

const LANG_CODE = { Tamil: "ta-IN", Telugu: "te-IN", Kannada: "kn-IN", Hindi: "hi-IN" } as const;
const Body = z.object({ language: z.enum(["Tamil", "Telugu", "Kannada", "Hindi"]), text: z.string().min(1).max(2400) });

// shortcut: per-instance memory cache of recent clips; move to a CDN/KV store if traffic grows.
const cache = new Map<string, Uint8Array>();
const fallback = () => Response.json({ fallback: true });

async function sarvam(text: string, code: string): Promise<Uint8Array | null> {
  const r = await fetch("https://api.sarvam.ai/text-to-speech", {
    method: "POST",
    headers: { "content-type": "application/json", "api-subscription-key": process.env.SARVAM_API_KEY! },
    body: JSON.stringify({
      text,
      language_code: code,
      model: "bulbul:v3",
      speaker: "kavitha",
      pace: 0.95,
      speech_sample_rate: 24000,
      output_audio_codec: "mp3",
    }),
  });
  if (!r.ok) {
    console.error("tts: sarvam", r.status, (await r.text()).slice(0, 300));
    return null;
  }
  const b64 = ((await r.json()) as { audios?: string[] }).audios?.[0];
  return b64 ? new Uint8Array(Buffer.from(b64, "base64")) : null;
}

async function elevenlabs(text: string): Promise<Uint8Array | null> {
  const r = await fetch("https://api.elevenlabs.io/v1/text-to-speech/EXAVITQu4vr4xnSDxMaL", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "audio/mpeg", "xi-api-key": process.env.ELEVENLABS_API_KEY! },
    body: JSON.stringify({ text, model_id: "eleven_multilingual_v2", voice_settings: { stability: 0.55, similarity_boost: 0.8 } }),
  });
  if (!r.ok) {
    console.error("tts: elevenlabs", r.status, (await r.text()).slice(0, 300));
    return null;
  }
  return new Uint8Array(await r.arrayBuffer());
}

/**
 * Natural-sounding counselor audio: Sarvam Bulbul (built for Indian languages) first, ElevenLabs second.
 * Any miss returns {fallback: true} so the page uses the browser's own speech instead.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: "FORBIDDEN" }, { status: 403 });
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "BAD_REQUEST", message: "Send a language and up to 2400 characters of text." }, { status: 400 });
  const { language, text } = body.data;
  if (!process.env.SARVAM_API_KEY && !process.env.ELEVENLABS_API_KEY) return fallback();

  const key = createHash("sha256").update(`${language}\n${text}`).digest("hex");
  let mp3 = cache.get(key);
  if (!mp3) {
    const rl = rateLimit(`tts:${clientIp(req)}`, 20, 10 * 60_000);
    if (!rl.ok) return fallback();
    try {
      mp3 =
        (process.env.SARVAM_API_KEY ? await sarvam(text, LANG_CODE[language]) : null) ??
        (process.env.ELEVENLABS_API_KEY ? await elevenlabs(text) : null) ??
        undefined;
    } catch (e) {
      console.error("tts: request failed:", (e as Error).message?.slice(0, 300));
    }
    if (!mp3) return fallback();
    if (cache.size >= 60) cache.delete(cache.keys().next().value!);
    cache.set(key, mp3);
  }
  return new Response(new Blob([mp3 as BlobPart], { type: "audio/mpeg" }), { headers: { "content-type": "audio/mpeg" } });
}
