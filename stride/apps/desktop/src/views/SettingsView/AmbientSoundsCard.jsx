// F06: focus sounds. Pick a sound, set the level, and let the sleep timer stop it.
// The sound is generated on this machine by useAmbient, so the app ships no audio
// files and plays nothing from the network. The choice is device-local.
import React, { useEffect } from "react";
import { AMBIENT_SOUNDS, formatSleepTimer, nextSleepTimer, normalizeAmbientPrefs } from "@stride/shared";
import { useAmbient } from "../../hooks/useAmbient";

export default function AmbientSoundsCard({ lang, bg, accent, isMobile, settings, setSettings }) {
  const ar = lang === "ar";
  // synced with the account, like the rest of the settings: the sound follows him to any device
  const prefs = normalizeAmbientPrefs(settings?.ambient);
  const setPrefs = (next) => setSettings?.((prev) => {
    const base = normalizeAmbientPrefs((prev || {}).ambient);
    return { ...(prev || {}), ambient: normalizeAmbientPrefs(typeof next === "function" ? next(base) : next) };
  });
  const { playing, play, stop, volume, setVolume } = useAmbient(prefs.volume);

  // the stored level arrives after the first render; keep the engine in step with it
  useEffect(() => { setVolume(prefs.volume); }, [prefs.volume, setVolume]);

  const toggle = (id) => {
    if (playing === id) { stop(); return; }
    play(id, prefs.sleepMinutes);
  };
  const changeVolume = (e) => {
    const next = Number(e.target.value) / 100;
    setVolume(next);
    setPrefs((p) => ({ ...p, volume: next }));
  };
  const cycleSleep = () => {
    const next = nextSleepTimer(prefs.sleepMinutes);
    setPrefs((p) => ({ ...p, sleepMinutes: next }));
    if (playing) play(playing, next);
  };

  const card = { background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 16, padding: isMobile ? 14 : 18, display: "flex", flexDirection: "column", gap: 12 };

  return (
    <div style={card} dir={ar ? "rtl" : "ltr"} data-testid="ambient-sounds-card">
      <div>
        <div style={{ fontSize: 14, fontWeight: 800, color: bg.text }}>{ar ? "أصوات التركيز" : "Focus sounds"}</div>
        <div style={{ fontSize: 11, color: bg.muted, marginTop: 2 }}>
          {ar ? "بتتولد على الجهاز، مفيش ملفات ولا نت. دوس على الصوت تاني عشان توقفه." : "Generated on this device, no files and no network. Press the sound again to stop it."}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 8 }}>
        {AMBIENT_SOUNDS.map((s) => {
          const active = playing === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => toggle(s.id)}
              aria-pressed={active}
              data-sound={s.id}
              style={{
                textAlign: ar ? "right" : "left",
                display: "flex",
                alignItems: "center",
                gap: 10,
                background: active ? `${accent}22` : bg.surface,
                border: `1px solid ${active ? accent : bg.border}`,
                borderRadius: 10,
                padding: "8px 10px",
                cursor: "pointer",
                color: bg.text,
              }}
            >
              <span aria-hidden="true" style={{ width: 22, height: 22, borderRadius: 7, display: "inline-flex", alignItems: "center", justifyContent: "center", border: `1px solid ${active ? accent : bg.border}`, color: active ? accent : bg.muted, flex: "0 0 auto" }}>
                {active ? (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
                ) : (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg>
                )}
              </span>
              <span style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                <span style={{ fontSize: 13, fontWeight: 700 }}>{ar ? s.labelAr : s.label}</span>
                <span style={{ fontSize: 11, color: bg.muted }}>{ar ? s.hintAr : s.hint}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ fontSize: 12, color: bg.muted, minWidth: 52 }}>{ar ? "الصوت" : "Volume"}</span>
        <input
          type="range"
          min="0"
          max="100"
          step="5"
          value={Math.round(volume * 100)}
          onChange={changeVolume}
          aria-label={ar ? "مستوى صوت التركيز" : "Focus sound volume"}
          style={{ flex: 1, accentColor: accent }}
        />
        <bdi dir="ltr" style={{ fontSize: 12, color: bg.text, minWidth: 38, textAlign: "center" }}>{Math.round(volume * 100)}%</bdi>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <button
          type="button"
          onClick={cycleSleep}
          aria-label={ar ? "مؤقت النوم" : "Sleep timer"}
          style={{ border: `1px solid ${bg.border}`, background: bg.surface, color: bg.text, borderRadius: 8, padding: "7px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
        >
          {ar ? `مؤقت النوم: ${formatSleepTimer(prefs.sleepMinutes, true)}` : `Sleep timer: ${formatSleepTimer(prefs.sleepMinutes)}`}
        </button>
        {playing && (
          <button
            type="button"
            onClick={stop}
            style={{ border: "none", background: "transparent", color: accent, borderRadius: 8, padding: "7px 10px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
          >
            {ar ? "إيقاف" : "Stop"}
          </button>
        )}
      </div>
    </div>
  );
}
