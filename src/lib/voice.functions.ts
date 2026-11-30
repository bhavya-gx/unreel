import { createServerFn } from "@tanstack/react-start";

const TTS_URL = "https://api.elevenlabs.io/v1/text-to-speech";
/** Rachel, a stock ElevenLabs voice. Override with ELEVENLABS_VOICE_ID. */
const DEFAULT_VOICE = "21m00Tcm4TlvDq8ikWAM";
const BUCKET = "place-media";

/** Stable short hash so the same script always maps to the same cached file. */
function hash(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 + c, 0x85ebca6b) >>> 0;
  }
  return (h1.toString(36) + h2.toString(36)).slice(0, 16);
}

export interface SpokenPlace {
  url: string;
  cached: boolean;
}

/**
 * Reads a place out loud. The audio is generated once per script and cached in
 * Supabase Storage, so repeat listens cost nothing and never touch ElevenLabs.
 */
export const speakPlace = createServerFn({ method: "POST" })
  .inputValidator((input: { text: string }) => {
    const text = String(input?.text ?? "")
      .replace(/\s+/g, " ")
      .trim();
    if (text.length < 8) throw new Error("Nothing to read out for this place yet.");
    return { text: text.slice(0, 900) };
  })
  .handler(async ({ data }): Promise<SpokenPlace> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const path = `voice/${hash(data.text)}.mp3`;

    const existing = supabaseAdmin.storage.from(BUCKET).getPublicUrl(path);
    const head = await fetch(existing.data.publicUrl, { method: "HEAD" });
    if (head.ok) return { url: existing.data.publicUrl, cached: true };

    const key = process.env["ELEVENLABS_API_KEY"];
    if (!key) throw new Error("Voice is not connected yet. Add ELEVENLABS_API_KEY.");
    const voice = process.env["ELEVENLABS_VOICE_ID"] || DEFAULT_VOICE;

    const res = await fetch(`${TTS_URL}/${voice}`, {
      method: "POST",
      headers: { "xi-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({ text: data.text, model_id: "eleven_flash_v2_5" }),
    });
    if (!res.ok) {
      const body = (await res.text()).slice(0, 300);
      if (res.status === 401) throw new Error("ElevenLabs rejected the key.");
      if (res.status === 429) throw new Error("ElevenLabs quota reached for this month.");
      throw new Error(`Voice failed [${res.status}]: ${body}`);
    }

    const audio = new Uint8Array(await res.arrayBuffer());
    const up = await supabaseAdmin.storage
      .from(BUCKET)
      .upload(path, audio, { contentType: "audio/mpeg", upsert: true });
    if (up.error) throw new Error(`Could not save the audio: ${up.error.message}`);

    return { url: supabaseAdmin.storage.from(BUCKET).getPublicUrl(path).data.publicUrl, cached: false };
  });
