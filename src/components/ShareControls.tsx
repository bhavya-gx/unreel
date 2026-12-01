import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { UserMap } from "@/lib/user-map";

export function ShareControls({
  map,
  onChange,
}: {
  map: UserMap;
  onChange: (map: UserMap) => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState("");
  async function change(enabled: boolean, rotate = false) {
    setBusy(true);
    try {
      const { data, error } = await (supabase as any).rpc("set_map_sharing", {
        p_enabled: enabled,
        p_rotate: rotate,
      });
      if (error || !data) throw new Error("Could not change sharing. Please try again.");
      onChange(data);
      setLink(enabled ? `${location.origin}/m/${data.share_id}` : "");
      toast.success(
        enabled ? "Link sharing is on" : "Sharing stopped. The previous link no longer works.",
      );
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <button
        className="min-h-11 rounded-full border border-border px-4 text-sm"
        onClick={() => {
          setOpen(!open);
          setLink(map.visibility === "shared" ? `${location.origin}/m/${map.share_id}` : "");
        }}
        aria-expanded={open}
      >
        Sharing: {map.visibility === "shared" ? "on" : "private"}
      </button>
      {open && (
        <section
          className="absolute left-4 right-4 top-full z-40 grid max-w-lg gap-3 rounded-2xl border bg-card p-5 shadow-xl"
          aria-label="Map sharing"
        >
          <h2 className="font-semibold">Share your places</h2>
          <p className="text-sm">
            Anyone with the link can see your saved place names, addresses, pins and reel links.
            Notes, reviews, visits, home bases and uploads stay private. People can copy what they
            see.
          </p>
          {map.visibility !== "shared" ? (
            <button
              disabled={busy}
              onClick={() => change(true)}
              className="min-h-11 rounded-full bg-ink px-4 text-background"
            >
              Turn on link sharing
            </button>
          ) : (
            <>
              <label className="text-sm">
                Share link
                <input
                  className="mt-1 min-h-11 w-full rounded border bg-background px-2"
                  readOnly
                  value={link}
                  onFocus={(e) => e.target.select()}
                />
              </label>
              <button
                className="min-h-11 rounded border"
                onClick={() =>
                  navigator.clipboard
                    .writeText(link)
                    .then(() => toast.success("Link copied"))
                    .catch(() => toast.error("Select and copy the link above."))
                }
              >
                Copy link
              </button>
              <button
                disabled={busy}
                className="min-h-11 rounded border"
                onClick={() => change(true, true)}
              >
                Replace link (invalidate old link)
              </button>
              <button
                disabled={busy}
                className="min-h-11 rounded border"
                onClick={() => change(false)}
              >
                Stop sharing
              </button>
            </>
          )}
          <button className="min-h-11" onClick={() => setOpen(false)}>
            Close
          </button>
        </section>
      )}
    </div>
  );
}
