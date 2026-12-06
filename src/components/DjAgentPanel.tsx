"use client";

import { useEffect, useState } from "react";
import { Mic, Send, Sparkles, Wand2 } from "lucide-react";

interface DjAgentPanelProps {
  readonly setName: string;
  readonly streamedSteps: readonly string[];
  readonly busy: boolean;
  readonly onSendCommand: (command: string) => void;
}

const QUICK_COMMANDS = [
  "More energy",
  "Play something for the aunties",
  "Slow it down for 3 songs",
  "Less Punjabi, more retro",
  "No more Honey Singh",
  "Dedicate the next song to Rahul",
] as const;

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult:
    | ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void)
    | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
}

function useTypewriter(text: string, speedMs = 16): string {
  const [displayed, setDisplayed] = useState(text);

  useEffect(() => {
    if (!text) {
      setDisplayed("");
      return;
    }
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setDisplayed(text);
      return;
    }

    let idx = 0;
    setDisplayed("");
    const timer = setInterval(() => {
      idx += 2;
      setDisplayed(text.slice(0, idx));
      if (idx >= text.length) {
        clearInterval(timer);
      }
    }, speedMs);

    return () => clearInterval(timer);
  }, [text, speedMs]);

  return displayed;
}

export function DjAgentPanel({
  setName,
  streamedSteps,
  busy,
  onSendCommand,
}: DjAgentPanelProps) {
  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);

  const latestStep = streamedSteps[streamedSteps.length - 1] ?? "";
  const typedLatest = useTypewriter(latestStep);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || busy) return;
    onSendCommand(trimmed);
    setInput("");
  };

  const handleVoice = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Rec = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Rec) return;

    const recognition = new Rec();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    setListening(true);

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? "";
      if (transcript.trim()) {
        setInput(transcript);
        onSendCommand(transcript.trim());
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  return (
    <section
      aria-label="DJ Curator Agent"
      className="rounded-3xl border border-white/10 bg-[#0e0e16] p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--accent-energy)]" />
          <h2 className="font-display text-base font-bold text-[#f6f6fb]">
            DJ Conductor · {setName}
          </h2>
        </div>
        <span className="font-mono text-[11px] text-[#8a8aa3]">
          Tail-only live re-plan
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
        <label htmlFor="dj-command-input" className="sr-only">
          Tell the DJ agent what to play next
        </label>
        <input
          id="dj-command-input"
          data-testid="dj-command-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='e.g. "aunties ke liye kuch lagao" or "dedicate to Rahul"...'
          className="w-full rounded-xl border border-white/10 bg-[#161624] px-3.5 py-2.5 text-sm text-[#f6f6fb] placeholder:text-[#8a8aa3] focus:border-[var(--accent-energy)] focus:outline-none"
        />
        <button
          type="button"
          onClick={handleVoice}
          aria-label="Voice command"
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
            listening
              ? "border-rose-400 bg-rose-500/20 text-rose-200"
              : "border-white/15 bg-white/5 text-[#b8b8cc] hover:text-[#f6f6fb]"
          }`}
        >
          <Mic className="h-4 w-4" />
        </button>
        <button
          type="submit"
          data-testid="dj-command-submit"
          disabled={busy || !input.trim()}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[var(--accent-energy)] px-4 py-2 text-xs font-bold text-[#07070b] disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" />
          Mix
        </button>
      </form>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {QUICK_COMMANDS.map((cmd) => (
          <button
            key={cmd}
            type="button"
            disabled={busy}
            onClick={() => onSendCommand(cmd)}
            className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-[#b8b8cc] transition-colors hover:border-[var(--accent-energy)] hover:text-[#f6f6fb] disabled:opacity-40"
          >
            {cmd}
          </button>
        ))}
      </div>

      {busy && streamedSteps.length === 0 && (
        <div
          aria-label="Conductor thinking"
          className="mt-4 space-y-2 rounded-2xl border border-white/8 bg-[#07070b] p-3"
        >
          <div className="h-3 w-3/4 animate-pulse rounded bg-white/10" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-white/10" />
        </div>
      )}

      {streamedSteps.length > 0 && (
        <div
          data-testid="agent-stream-log"
          className="mt-4 rounded-2xl border border-white/8 bg-[#07070b] p-3 font-mono text-[11px] text-[#b8b8cc]"
        >
          <div className="mb-1 flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-[var(--accent-energy)]">
            <Wand2 className="h-3 w-3" />
            Conductor Stream
          </div>
          {streamedSteps.slice(0, -1).map((s, idx) => (
            <p key={`${idx}-${s}`} className="truncate opacity-75">
              › {s}
            </p>
          ))}
          {latestStep && (
            <p className="truncate text-[#f6f6fb]">› {typedLatest}</p>
          )}
        </div>
      )}
    </section>
  );
}
