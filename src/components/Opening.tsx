import { useEffect, useState } from "react";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import "./landing.css";

export const OPENING_KEY = "unreel-intro-seen";

/** The animated opening from the original build: sky, chrome SF, floating stickers. Covers the map while it loads. */
export function Opening({
  open,
  mapReady,
  onClose,
}: {
  open: boolean;
  mapReady: boolean;
  onClose: () => void;
}) {
  const [leaving, setLeaving] = useState(false);
  const [paused, setPaused] = useState(false);
  const [waited, setWaited] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLeaving(false);
    setWaited(false);
    const t = window.setTimeout(() => setWaited(true), 2500);
    return () => window.clearTimeout(t);
  }, [open]);

  const close = () => {
    setLeaving(true);
    try {
      sessionStorage.setItem(OPENING_KEY, "1");
    } catch {
      // private mode: it will show again next visit
    }
    window.setTimeout(onClose, 650);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;
  const play = paused ? { animationPlayState: "paused" as const } : undefined;
  return (
    <div role="dialog" aria-label="Welcome to Unreel" className={`opening ${leaving ? "is-leaving" : ""}`}>
      <div className="opening-top">
        <span>San Francisco, CA</span>
        <div style={{ display: "flex", alignItems: "center", gap: ".5rem" }}>
          <button type="button" className="l-glass" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play animation" : "Pause animation"}>
            {paused ? <Play size={15} /> : <Pause size={15} />}
          </button>
          <button type="button" onClick={close}>
            Skip intro <ArrowUpRight size={14} />
          </button>
        </div>
      </div>
      <div className="opening-body">
        <div className="opening-stage" style={play}>
          <img className="sticker sticker-bridge" src="/intro/intro-bridge.png" alt="" style={play} />
          <img className="sticker sticker-car" src="/intro/intro-cable-car.png" alt="" style={play} />
          <img className="sf-chrome" src="/intro/intro-sf-chrome.png" alt="SF" style={play} />
          <img className="sticker sticker-coffee" src="/intro/intro-coffee.png" alt="" style={play} />
          <img className="sticker sticker-shell" src="/intro/intro-shell.png" alt="" style={play} />
          <div className="reel-postcard reel-postcard-bay" style={play}>
            <div className="ph">
              <i>▶</i>
            </div>
            <em>Bay days ↗</em>
          </div>
          <div className="reel-postcard reel-postcard-city" style={play}>
            <div className="ph">
              <img src="/intro/intro-cable-car.png" alt="" />
            </div>
            <em>Take the scenic route</em>
          </div>
          <span className="word-sticker word-sticker-one" style={play}>
            saved it.
            <br />
            let’s go.
          </span>
          <span className="word-sticker word-sticker-two" style={play}>
            found it
            <br />
            outside ↗
          </span>
        </div>
        <div className="opening-copy">
          <h1>
            <span>Saved in your feed.</span>
            <span>Found in real life.</span>
          </h1>
          <p>Your reels, your places, your San Francisco.</p>
          <button type="button" className="opening-cta" onClick={close}>
            {mapReady || waited ? "Explore the map" : "Loading the map…"} <ArrowUpRight size={16} />
          </button>
          <span className="opening-hint">Swipe up or tap to explore</span>
        </div>
      </div>
    </div>
  );
}
