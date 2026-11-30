import { useEffect, useState } from "react";

const KEY = "unreel-intro-seen";

/**
 * Opening screen, shown once per browser session on the landing page. It sits on top of the map while the
 * map tiles load, so the first thing anyone sees is this, not a blank grey box. "Explore the map" lifts it
 * and the map underneath flies in from a wide view of the Bay.
 */
export function IntroSplash({ mapReady, onEnter }: { mapReady: boolean; onEnter: () => void }) {
  const [show, setShow] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setWaited(true), 2500);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    try {
      if (!sessionStorage.getItem(KEY)) setShow(true);
      else onEnter();
    } catch {
      onEnter();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enter = () => {
    setLeaving(true);
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {
      // private mode: the intro just shows again next visit
    }
    onEnter();
    window.setTimeout(() => setShow(false), 650);
  };

  useEffect(() => {
    if (!show) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter") enter();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  if (!show) return null;
  const pins = [
    { e: "🍕", x: "14%", y: "22%", d: "0s" },
    { e: "🦪", x: "78%", y: "18%", d: "0.6s" },
    { e: "🍜", x: "20%", y: "62%", d: "1.2s" },
    { e: "☕", x: "74%", y: "58%", d: "0.3s" },
    { e: "🌉", x: "46%", y: "10%", d: "0.9s" },
  ];
  return (
    <div
      role="dialog"
      aria-label="Welcome to Unreel"
      className={`fixed inset-0 z-[60] overflow-hidden transition-opacity duration-700 ${leaving ? "opacity-0" : "opacity-100"}`}
      style={{ background: "linear-gradient(180deg,#8ec5ff 0%,#cfe6ff 45%,#fff3e8 100%)" }}
    >
      <style>{`
        @keyframes unreel-float{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-14px) rotate(4deg)}}
        @keyframes unreel-rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
        @media (prefers-reduced-motion:reduce){.unreel-anim{animation:none!important}}
      `}</style>
      {pins.map((p) => (
        <span
          key={p.e}
          className="unreel-anim absolute grid size-14 place-items-center rounded-full bg-white/80 text-2xl shadow-lg"
          style={{ left: p.x, top: p.y, animation: `unreel-float 4s ease-in-out ${p.d} infinite` }}
          aria-hidden
        >
          {p.e}
        </span>
      ))}
      <button onClick={enter} className="absolute top-4 right-4 min-h-11 rounded-full bg-white/70 px-4 text-sm font-semibold text-ink backdrop-blur">
        Skip
      </button>
      <div className="absolute inset-x-0 bottom-0 grid justify-items-center gap-3 px-6 pb-14 text-center">
        <p className="unreel-anim text-xs font-semibold tracking-[0.2em] text-ink/70 uppercase" style={{ animation: "unreel-rise .7s ease both" }}>
          San Francisco, CA
        </p>
        <h1
          className="unreel-anim text-5xl leading-[0.95] font-black text-ink sm:text-7xl"
          style={{ animation: "unreel-rise .8s .1s ease both" }}
        >
          Saved in your feed.
          <br />
          Found in real life.
        </h1>
        <p className="unreel-anim max-w-sm text-sm text-ink/70" style={{ animation: "unreel-rise .8s .2s ease both" }}>
          Your reels, your places, your San Francisco.
        </p>
        <button
          onClick={enter}
          className="unreel-anim mt-2 min-h-12 rounded-full bg-ink px-7 text-sm font-semibold text-background"
          style={{ animation: "unreel-rise .8s .3s ease both" }}
        >
          {mapReady || waited ? "Explore the map" : "Loading the map…"}
        </button>
      </div>
    </div>
  );
}
