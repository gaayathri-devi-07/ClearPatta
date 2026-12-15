"use client";

import { Pause, Play, Square } from "lucide-react";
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

/**
 * Speaks the brief sentence by sentence (long single utterances get cut off in Chrome).
 * Without an installed voice for the language it still walks the transcript, and says so.
 */
export default function VoiceCounselor({ briefs }: { briefs: VoiceBrief[] }) {
  const [lang, setLang] = useState<Lang>("ta");
  const [idx, setIdx] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gen = useRef(0);
  const known = useSyncExternalStore(subscribeVoices, voicesKey, () => "");
  const brief = briefs.find((b) => b.lang === lang) ?? briefs[0];
  const sentences = useMemo(() => split(brief.script), [brief.script]);
  const glossSentences = useMemo(() => split(brief.gloss), [brief.gloss]);
  const voice = useMemo(() => (known !== null ? pickVoice(brief.bcp47) : null), [brief.bcp47, known]);
  // Chrome ships no Tamil, Telugu or Kannada voice: read the English translation aloud instead of going silent.
  const fallback = useMemo(() => (!voice && known !== null ? pickVoice("en-IN") : null), [voice, known]);
  const speaker = voice ?? fallback;

  const stop = () => {
    gen.current++;
    if (timer.current) clearTimeout(timer.current);
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    setPlaying(false);
    setIdx(-1);
  };

  useEffect(() => stop, []);

  const speakFrom = (i: number, g: number) => {
    if (g !== gen.current) return;
    if (i >= sentences.length) {
      setPlaying(false);
      setIdx(-1);
      return;
    }
    setIdx(i);
    const text = voice ? sentences[i] : glossSentences[i];
    if (speaker && text) {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = speaker;
      u.lang = speaker.lang;
      u.rate = 0.92;
      u.onend = () => speakFrom(i + 1, g);
      u.onerror = () => speakFrom(i + 1, g);
      speechSynthesis.speak(u);
    } else {
      timer.current = setTimeout(() => speakFrom(i + 1, g), 450 + sentences[i].length * 55);
    }
  };

  const play = () => {
    if (playing) {
      if (speaker) speechSynthesis.pause();
      else if (timer.current) clearTimeout(timer.current);
      setPlaying(false);
      return;
    }
    if (speaker && speechSynthesis.paused) {
      speechSynthesis.resume();
      setPlaying(true);
      return;
    }
    const g = ++gen.current;
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    setPlaying(true);
    speakFrom(idx >= 0 ? idx : 0, g);
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <h3 className="font-serif text-lg">60-second voice counselor</h3>
        <div role="radiogroup" aria-label="Language" className="flex gap-1">
          {LANGS.map((l) => (
            <button
              key={l.lang}
              type="button"
              role="radio"
              aria-checked={lang === l.lang}
              onClick={() => {
                stop();
                setLang(l.lang);
              }}
              className={`rounded px-1.5 py-0.5 text-[11px] ${lang === l.lang ? "bg-ink text-canvas" : "text-muted hover:text-ink"}`}
              title={l.label}
            >
              {l.native}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3 rounded-md border border-line bg-surface px-3 py-2.5">
        <button type="button" onClick={play} aria-label={playing ? "Pause" : "Play"} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-canvas hover:opacity-85">
          {playing ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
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
      {!voice && (
        <p className="mt-2 text-[11px] text-warn">
          {fallback
            ? `This browser has no ${brief.label} voice, so you will hear the English translation. Open in Microsoft Edge to hear ${brief.label}.`
            : `This browser has no ${brief.label} voice, so the transcript plays silently. Microsoft Edge includes Tamil, Telugu, Kannada and Hindi voices.`}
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
