import { supabase } from "@/integrations/supabase/client";

export type Rsvp = {
  event_id: string;
  interested: boolean;
  rsvped: boolean;
  ticket: boolean;
  went: boolean;
  note: string | null;
};

export const RSVP_STEPS = [
  { key: "interested", label: "Interested", emoji: "⭐" },
  { key: "rsvped", label: "RSVP'd", emoji: "📝" },
  { key: "ticket", label: "Ticket", emoji: "🎟️" },
  { key: "went", label: "Went", emoji: "✅" },
] as const;

export type RsvpStep = (typeof RSVP_STEPS)[number]["key"];

export async function fetchRsvps(): Promise<Rsvp[]> {
  const { data, error } = await supabase.from("event_rsvps").select("*");
  if (error) throw error;
  return (data ?? []) as Rsvp[];
}

export async function setRsvpStep(eventId: string, step: RsvpStep, value: boolean) {
  const row: Rsvp = {
    event_id: eventId,
    interested: false,
    rsvped: false,
    ticket: false,
    went: false,
    note: null,
  };
  const { data: existing } = await supabase
    .from("event_rsvps")
    .select("*")
    .eq("event_id", eventId)
    .maybeSingle();
  const next = { ...row, ...(existing ?? {}), [step]: value };
  const { error } = await supabase
    .from("event_rsvps")
    .upsert(
      {
        event_id: eventId,
        interested: next.interested,
        rsvped: next.rsvped,
        ticket: next.ticket,
        went: next.went,
      },
      { onConflict: "event_id" },
    );
  if (error) throw error;
}

export function stepsDone(r: Rsvp | undefined) {
  if (!r) return 0;
  return RSVP_STEPS.filter((s) => r[s.key]).length;
}
