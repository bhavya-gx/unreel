import { useEffect, useState } from "react";
import { X, Share2, Check } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Anchor, Category, Place } from "@/lib/cali.types";
import { addStop, fetchStops, googleMapsFromAnchorUrl, googleMapsPlaceUrl, removeStop } from "@/lib/itinerary";
import { verdictMeta } from "@/lib/cali.types";
import { bookingActions, bookingHint } from "@/lib/booking";
import { PlaceJournal } from "@/components/PlaceJournal";
import { ListenButton } from "@/components/ListenButton";

interface Props {
  place: Place | null;
  categories: Category[];
  anchors: Anchor[];
  onClose: () => void;
}

export function PlaceSheet({ place, categories, anchors, onClose }: Props) {
  const [shared, setShared] = useState(false);
  const qc = useQueryClient();
  const { data: stops } = useQuery({ queryKey: ["stops"], queryFn: fetchStops });
  const stop = stops?.find((s) => s.place_id === place?.id) ?? null;

  const togglePlan = async () => {
    if (!place) return;
    if (stop) await removeStop(stop.id);
    else await addStop(place.id);
    qc.invalidateQueries({ queryKey: ["stops"] });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => setShared(false), [place?.id]);

  const open = Boolean(place);
  const color = categories.find((c) => c.key === place?.cat)?.color ?? "#FF2D78";
  const v = verdictMeta(place?.verdict);

  const share = async () => {
    if (!place) return;
    const url = `${window.location.origin}/?place=${place.id}`;
    const bits = [
      `${place.emoji} ${place.name} on SF 📍`,
      place.rating ? `★ ${place.rating}${place.reviews ? ` · ${place.reviews} reviews` : ""}` : null,
      place.addr,
      v?.label ? `Verdict: ${v.label}` : null,
    ].filter(Boolean);
    const text = bits.join("\n");
    try {
      if (navigator.share) {
        await navigator.share({ title: `${place.name} · SF 📍`, text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShared(true);
      setTimeout(() => setShared(false), 2000);
    } catch {
      /* user dismissed the share sheet */
    }
  };

  return (
    <>
      <div
        onClick={onClose}
        aria-hidden={!open}
        className={`fixed inset-0 z-40 bg-ink/30 transition-opacity duration-200 md:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        role="dialog"
        aria-modal="false"
        aria-label={place?.name ?? "Place details"}
        className={`fixed z-50 bg-card shadow-[0_-8px_40px_-12px_rgb(0_0_0/0.25)] transition-transform duration-250 ease-out
          inset-x-0 bottom-0 max-h-[86dvh] overflow-y-auto overscroll-contain rounded-t-3xl border-t border-border
          md:inset-y-0 md:right-0 md:left-auto md:h-full md:max-h-none md:w-[24rem] lg:w-[27rem] xl:w-[30rem] md:rounded-t-none md:border-t-0 md:border-l
          ${open ? "translate-y-0 md:translate-x-0" : "translate-y-full md:translate-y-0 md:translate-x-full"}`}
      >
        {place && (
          <div className="p-4 sm:p-5 pb-[calc(2rem+env(safe-area-inset-bottom))]">
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-border md:hidden" />
            <div className="absolute top-3 right-3 flex gap-1">
              <button
                onClick={share}
                aria-label="Share this place"
                className="grid size-11 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted"
              >
                {shared ? <Check className="size-4 text-verdict-go" /> : <Share2 className="size-4" />}
              </button>
              <span aria-live="polite" className="sr-only">
                {shared ? "Link copied to clipboard" : ""}
              </span>
              <button
                onClick={onClose}
                aria-label="Close details"
                className="grid size-11 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex items-start gap-3 pr-20">
              <span
                className="grid size-11 shrink-0 place-items-center rounded-2xl text-2xl"
                style={{ backgroundColor: `${color}1f` }}
              >
                {place.emoji}
              </span>
              <div className="min-w-0">
                <h2 className="text-xl leading-tight font-semibold tracking-tight text-ink">{place.name}</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {place.rating && place.rating !== "n/a" ? `★ ${place.rating}` : "No rating yet"}
                  {place.reviews ? ` · ${place.reviews} reviews` : ""}
                </p>
              </div>
            </div>

            <span className={`mt-4 inline-block rounded-full px-3 py-1 text-xs font-semibold ${v.className}`}>
              {v.label}
            </span>

            <p className="mt-3 text-sm text-muted-foreground">{place.addr}</p>
            {place.consensus && <p className="mt-3 text-[0.95rem] leading-relaxed text-ink">{place.consensus}</p>}

            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-muted px-3 py-2.5">
                <p className="text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase">From USF</p>
                <p className="text-sm font-semibold text-ink">{place.drive_usf ?? " - "}</p>
              </div>
              <div className="rounded-2xl bg-muted px-3 py-2.5">
                <p className="text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase">
                  From Diamond St
                </p>
                <p className="text-sm font-semibold text-ink">{place.drive_dia ?? " - "}</p>
              </div>
            </div>

            <dl className="mt-4 space-y-3 text-sm">
              {place.when && (
                <div>
                  <dt className="text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase">
                    When to go
                  </dt>
                  <dd className="mt-0.5 text-ink">{place.when}</dd>
                </div>
              )}
              {place.price && (
                <div>
                  <dt className="text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase">Price</dt>
                  <dd className="mt-0.5 text-ink">{place.price}</dd>
                </div>
              )}
              {place.note && (
                <div>
                  <dt className="text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase">Note</dt>
                  <dd className="mt-0.5 text-ink">{place.note}</dd>
                </div>
              )}
            </dl>

            <section className="mt-5 rounded-2xl border border-border p-4">
              <h3 className="text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase">
                Smart booking
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-ink">{bookingHint(place)}</p>
              <div className="mt-3 flex flex-col gap-2">
                {bookingActions(place).map((a) => (
                  <a
                    key={a.label}
                    href={a.href}
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex min-h-11 items-center justify-center rounded-2xl px-4 text-sm font-semibold transition-opacity hover:opacity-90 ${
                      a.primary ? "text-background" : "border border-border text-ink"
                    }`}
                    style={a.primary ? { backgroundColor: color } : undefined}
                  >
                    {a.label}
                  </a>
                ))}
              </div>
            </section>

            <PlaceJournal placeId={place.id} color={color} />


            <div className="mt-4 grid grid-cols-2 gap-2">
              {anchors.map((a) => (
                <a
                  key={a.key}
                  href={googleMapsFromAnchorUrl(place, a)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-border px-3 text-sm font-semibold text-ink"
                >
                  {a.key === "usf" ? "Directions from USF 🎓" : "Directions from home 🏠"}
                </a>
              ))}
            </div>

            <button
              onClick={togglePlan}
              className={`mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-2xl px-4 text-sm font-semibold ${
                stop ? "border border-border text-ink" : "text-background"
              }`}
              style={stop ? undefined : { backgroundColor: color }}
            >
              {stop ? "Remove from today's plan" : "+ Add to today's plan"}
            </button>

            <div className="mt-3 flex gap-2">
              <a
                className="inline-flex min-h-12 flex-1 items-center justify-center rounded-2xl bg-ink px-4 text-sm font-semibold text-background"
                href={googleMapsPlaceUrl(place)}
                target="_blank"
                rel="noreferrer"
              >
                Open in Google Maps
              </a>
              <button
                onClick={share}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-border px-4 text-sm font-semibold text-ink"
              >
                {shared ? <Check className="size-4 text-verdict-go" /> : <Share2 className="size-4" />}
                {shared ? "Copied" : "Share"}
              </button>
              <ListenButton place={place} />
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
