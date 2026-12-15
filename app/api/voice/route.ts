import { createHash } from "node:crypto";
import { GoogleGenAI, Modality } from "@google/genai";
import { z } from "zod";
import { geminiEnabled } from "@/lib/gemini";
import { pcmToWav } from "@/lib/engine/wav";
import { clientIp, rateLimit, sameOrigin } from "@/lib/security";

export const runtime = "nodejs";
export const maxDuration = 60;

const LANG_NAME = { ta: "Tamil", te: "Telugu", kn: "Kannada", hi: "Hindi" } as const;
const Body = z.object({ lang: z.enum(["ta", "te", "kn", "hi"]), text: z.string().min(1).max(2000) });

// shortcut: per-instance memory cache of recent clips; move to a CDN/KV store if traffic grows.
const cache = new Map<string, Uint8Array>();

const err = (status: number, code: string, message: string) => Response.json({ error: code, message }, { status });

/** Speaks the counselor script in the chosen Indian language with Gemini text-to-speech, returned as WAV. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return err(403, "FORBIDDEN", "Cross-site requests are not allowed.");
  if (!geminiEnabled()) return err(503, "VOICE_OFFLINE", "Native-language voice needs GEMINI_API_KEY on the server.");
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return err(400, "BAD_REQUEST", "Send a language (ta, te, kn, hi) and up to 2000 characters of text.");
  const { lang, text } = body.data;

  const key = createHash("sha256").update(`${lang}\n${text}`).digest("hex");
  let wav = cache.get(key);
  if (!wav) {
    const rl = rateLimit(`v:${clientIp(req)}`, 20, 10 * 60_000);
    if (!rl.ok) return err(429, "RATE_LIMITED", "Too many voice requests. Try again in a few minutes.");
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const res = await ai.models.generateContent({
        model: process.env.GEMINI_TTS_MODEL || "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Read this aloud in ${LANG_NAME[lang]}, in a calm, warm and clear voice at a measured pace:\n\n${text}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } },
        },
      });
      const audio = res.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
      if (!audio?.data) return err(502, "NO_AUDIO", "The voice service returned no audio.");
      const rate = Number(/rate=(\d+)/.exec(audio.mimeType ?? "")?.[1] ?? 24000);
      wav = pcmToWav(Buffer.from(audio.data, "base64"), rate);
    } catch {
      return err(502, "VOICE_FAILED", "The voice service is unavailable right now.");
    }
    if (cache.size >= 60) cache.delete(cache.keys().next().value!);
    cache.set(key, wav);
  }
  return new Response(new Blob([wav as BlobPart], { type: "audio/wav" }), { headers: { "content-type": "audio/wav" } });
}
