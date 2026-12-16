"use client";

import { Loader2, Pause, Play, Square } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { LANGS } from "@/lib/engine/voice";
import type { Lang, VoiceBrief } from "@/lib/types";

const split = (s: string) => s.split(/(?<=[.!?।])\s+/).map((x) => x.trim()).filter(Boolean);

function subscribeVoices(cb: () => void) {
  if (typeof speechSynthesis === "undefined") return () => {};
  speechSynthesis.addEventListener("voiceschanged", cb);
  return () => speechSynthesis.removeEventListener("voiceschanged", cb);
}
const voicesKey = () => (typeof speechSynthesis === "undefined" ? "" : speechSynthesis.getVoices().map((v) => v.lang).join(","));

function pickVoice(bcp47: string): SpeechSynthesisVoice | null {
  if (typeof speechSynthesis === "undefined") return null;
  const vs = speechSynthesis.getVoices();
  const norm = (l: string) => l.toLowerCase().replace("_", "-");
  return vs.find((v) => norm(v.lang) === norm(bcp47)) ?? vs.find((v) => norm(v.lang).startsWith(bcp47.slice(0, 2))) ?? null;
}

// Server-made clips keyed by language + script, kept for the page's lifetime.
const clips = new Map<string, Promise<string | null>>();

function fetchClip(language: string, text: string): Promise<string | null> {
  const key = `${language}\n${text}`;
  if (!clips.has(key)) {
    const p = fetch("/api/tts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ language, text }) })
      // A JSON reply ({fallback: true}) means no natural voice is available: use the browser's speech.
      .then(async (r) => (r.ok && r.headers.get("content-type")?.startsWith("audio/") ? URL.createObjectURL(await r.blob()) : null))
      .catch(() => null);
    // Forget failures so a later attempt can retry.
    p.then((url) => url || clips.delete(key));
    clips.set(key, p);
  }
  return clips.get(key)!;
}

/**
 * Speaks the brief in the chosen language: a natural voice from /api/tts (Sarvam or ElevenLabs) when the
 * server has one, else the browser's own voice for that language, else the English translation.
 */
export default function VoiceCounselor({ briefs }: { briefs: VoiceBrief[] }) {
  const [lang, setLang] = useState<Lang>("ta");
  const [idx, setIdx] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<"native" | "server" | "loading" | "english" | "silent">("native");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const gen = useRef(0);
  const known = useSyncExternalStore(subscribeVoices, voicesKey, () => "");
  const brief = briefs.find((b) => b.lang === lang) ?? briefs[0];
  const sentences = useMemo(() => split(brief.script), [brief.script]);
  const glossSentences = useMemo(() => split(brief.gloss), [brief.gloss]);
  const voice = useMemo(() => (known !== null ? pickVoice(brief.bcp47) : null), [brief.bcp47, known]);
  const english = useMemo(() => (!voice && known !== null ? pickVoice("en-IN") : null), [voice, known]);
  // Sentence start offsets as a fraction of the script, to follow server audio.
  const starts = useMemo(() => {
    const total = sentences.reduce((n, x) => n + x.length, 0) || 1;
    return sentences.map((_, i) => sentences.slice(0, i).reduce((n, x) => n + x.length, 0) / total);
  }, [sentences]);

  const stop = () => {
    gen.current++;
    if (timer.current) clearTimeout(timer.current);
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    audio.current?.pause();
    audio.current = null;
    setPlaying(false);
    setIdx(-1);
  };

  useEffect(() => stop, []);

  // Browser speech, one sentence at a time (long utterances get cut off in Chrome).
  const speakFrom = (i: number, g: number, useEnglish: boolean) => {
    if (g !== gen.current) return;
    if (i >= sentences.length) {
      setPlaying(false);
      setIdx(-1);
      return;
    }
    setIdx(i);
    const speaker = useEnglish ? english : voice;
    const text = useEnglish ? glossSentences[i] : sentences[i];
    if (speaker && text) {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = speaker;
      u.lang = speaker.lang;
      u.rate = 0.92;
      u.onend = () => speakFrom(i + 1, g, useEnglish);
      u.onerror = () => speakFrom(i + 1, g, useEnglish);
      speechSynthesis.speak(u);
    } else {
      timer.current = setTimeout(() => speakFrom(i + 1, g, useEnglish), 450 + sentences[i].length * 55);
    }
  };

  const play = async () => {
    if (playing) {
      if (audio.current) audio.current.pause();
      else if (typeof speechSynthesis !== "undefined" && speechSynthesis.speaking) speechSynthesis.pause();
      else if (timer.current) clearTimeout(timer.current);
      setPlaying(false);
      return;
    }
    if (audio.current) {
      void audio.current.play();
      setPlaying(true);
      return;
    }
    if (typeof speechSynthesis !== "undefined" && speechSynthesis.paused) {
      speechSynthesis.resume();
      setPlaying(true);
      return;
    }
    const g = ++gen.current;
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    setMode("loading");
    const url = await fetchClip(brief.label, brief.script);
    if (g !== gen.current) return;
    if (url) {
      const a = new Audio(url);
      audio.current = a;
      a.onplay = () => setPlaying(true);
      a.onpause = () => setPlaying(false);
      a.ontimeupdate = () => {
        if (!a.duration) return;
        const f = a.currentTime / a.duration;
        let i = 0;
        while (i + 1 < starts.length && starts[i + 1] <= f) i++;
        setIdx(i);
      };
      a.onended = () => {
        audio.current = null;
        setPlaying(false);
        setIdx(-1);
      };
      setMode("server");
      setIdx(0);
      void a.play();
      return;
    }
    setPlaying(true);
    if (voice) {
      setMode("native");
      speakFrom(0, g, false);
      return;
    }
    setMode(english ? "english" : "silent");
    speakFrom(0, g, true);
  };

  return (
    <div>
      <h3 className="font-serif text-lg">60-second voice counselor</h3>
      <div role="radiogroup" aria-label="Language" className="mt-3 grid grid-cols-4 gap-1 rounded-lg border border-line bg-surface p-1">
        {LANGS.map((l) => (
          <button
            key={l.lang}
            type="button"
            role="radio"
            aria-checked={lang === l.lang}
            onClick={() => {
              stop();
              setMode("native");
              setLang(l.lang);
            }}
            className={`rounded-md px-1 py-1.5 text-center transition-colors ${lang === l.lang ? "bg-ink text-canvas" : "text-muted hover:bg-surface-2 hover:text-ink"}`}
          >
            <span className="block text-[13px] leading-tight">{l.native}</span>
            <span className={`block text-[10px] ${lang === l.lang ? "opacity-70" : "text-faint"}`}>{l.label}</span>
          </button>
        ))}
      </div>

      <div className="mt-3 flex items-center gap-3 rounded-md border border-line bg-surface px-3 py-2.5">
        <button type="button" onClick={play} aria-label={playing ? "Pause" : "Play"} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-canvas hover:opacity-85">
          {mode === "loading" ? <Loader2 size={15} className="animate-spin" /> : playing ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
        </button>
        <button type="button" onClick={stop} aria-label="Stop" className="text-muted hover:text-ink">
          <Square size={13} />
        </button>
        <div className="flex h-8 flex-1 items-center gap-[3px]" aria-hidden>
          {Array.from({ length: 34 }, (_, i) => (
            <span
              key={i}
              className="w-[3px] rounded-full bg-accent"
              style={{
                height: playing ? undefined : `${18 + ((i * 37) % 50)}%`,
                opacity: playing ? 0.9 : 0.35,
                animation: playing ? `vbar ${0.55 + ((i * 13) % 7) / 10}s ease-in-out ${(i % 6) * 0.07}s infinite alternate` : undefined,
              }}
            />
          ))}
        </div>
        <span className="font-mono text-[10px] text-muted">
          {idx >= 0 ? idx + 1 : 0}/{sentences.length}
        </span>
      </div>
      {(mode === "loading" || mode === "english" || mode === "silent") && (
        <p className={`mt-2 text-[11px] ${mode === "loading" ? "text-muted" : "text-warn"}`}>
          {mode === "loading"
            ? "Synthesizing dialect audio..."
            : mode === "english"
              ? `A natural ${brief.label} voice is not set up yet, and this browser has none, so you are hearing the English translation.`
              : `A natural ${brief.label} voice is not set up yet, and this browser has none, so the transcript plays silently.`}
        </p>
      )}
      <div className="mt-3 max-h-56 space-y-1.5 overflow-y-auto rounded-md border border-line bg-surface-2 p-3 text-[13px] leading-relaxed" lang={brief.bcp47}>
        {sentences.map((s, i) => (
          <p key={i} className={`transition-colors ${i === idx ? "text-ink" : idx >= 0 ? "text-faint" : "text-muted"}`}>
            {s}
            {i === idx && glossSentences[i] && <span className="mt-0.5 block text-[11px] italic text-accent">{glossSentences[i]}</span>}
          </p>
        ))}
      </div>
      <style>{`@keyframes vbar{from{height:12%}to{height:95%}}`}</style>
    </div>
  );
}
