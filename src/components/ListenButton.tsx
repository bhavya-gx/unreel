import { useEffect, useRef, useState } from "react";
import { Volume2, Loader2, Pause } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { speakPlace } from "@/lib/voice.functions";
import type { Place } from "@/lib/cali.types";
import { verdictMeta } from "@/lib/cali.types";

/** Turns a place into the few lines worth hearing while you are stood outside it. */
export function spokenScript(place: Place): string {
  const bits: string[] = [place.name + "."];
  const v = verdictMeta(place.verdict).label;
  if (v) bits.push(v + ".");
  if (place.consensus) bits.push(place.consensus);
  if (place.when) bits.push("Best time: " + place.when + ".");
  if (place.note) bits.push("Worth knowing: " + place.note + ".");
  if (place.price) bits.push("Cost: " + place.price + ".");
  return bits.join(" ").replace(/\s+/g, " ").trim();
}

export function ListenButton({ place }: { place: Place }) {
  const speak = useServerFn(speakPlace);
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // A new place means the previous clip should stop and be forgotten.
  useEffect(() => {
    audioRef.current?.pause();
    audioRef.current = null;
    setPlaying(false);
  }, [place.id]);

  useEffect(() => () => audioRef.current?.pause(), []);

  const play = async () => {
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      setPlaying(false);
      return;
    }
    if (audioRef.current) {
      await audioRef.current.play();
      setPlaying(true);
      return;
    }
    setBusy(true);
    try {
      const { url } = await speak({ data: { text: spokenScript(place) } });
      const el = new Audio(url);
      el.onended = () => setPlaying(false);
      el.onpause = () => setPlaying(false);
      audioRef.current = el;
      await el.play();
      setPlaying(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not read that out");
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      onClick={play}
      disabled={busy}
      aria-label={playing ? `Stop reading ${place.name}` : `Listen to ${place.name}`}
      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold text-ink disabled:opacity-60"
    >
      {busy ? (
        <Loader2 className="size-4 animate-spin" />
      ) : playing ? (
        <Pause className="size-4" />
      ) : (
        <Volume2 className="size-4" />
      )}
      {busy ? "Loading…" : playing ? "Stop" : "Listen"}
    </button>
  );
}
