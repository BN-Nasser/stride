/**
 * F06: focus sounds. Pure model only - the sound list, the volume and sleep-timer
 * rules, and the shape of the saved preference. The audio is generated in the
 * desktop app, so nothing here touches a browser or ships an audio file.
 */
export type AmbientSoundId = "white" | "pink" | "brown" | "rain";

export interface AmbientSound {
  id: AmbientSoundId;
  label: string;
  labelAr: string;
  hint: string;
  hintAr: string;
}

export const AMBIENT_SOUNDS: readonly AmbientSound[] = [
  { id: "white", label: "White noise", labelAr: "ضوضاء بيضاء", hint: "Flat and even, masks the room", hintAr: "ثابتة، بتغطي صوت الأوضة" },
  { id: "pink", label: "Pink noise", labelAr: "ضوضاء وردية", hint: "Softer, like steady rain", hintAr: "أهدى، زي مطر ثابت" },
  { id: "brown", label: "Brown noise", labelAr: "ضوضاء بنية", hint: "Deep, like a fan", hintAr: "غامقة، زي صوت المروحة" },
  { id: "rain", label: "Rain", labelAr: "مطر", hint: "Light rain that swells slowly", hintAr: "مطر خفيف بموجات بطيئة" },
];

export const AMBIENT_VOLUME_STEP = 0.05;
export const AMBIENT_VOLUME_DEFAULT = 0.4;
/** 0 means the timer is off; the list is what the one button cycles through. */
export const SLEEP_TIMER_MINUTES: readonly number[] = [0, 15, 30, 45, 60, 90];

export interface AmbientPrefs {
  sound: AmbientSoundId;
  volume: number;
  sleepMinutes: number;
}

export const AMBIENT_PREFS_DEFAULT: AmbientPrefs = {
  sound: "brown",
  volume: AMBIENT_VOLUME_DEFAULT,
  sleepMinutes: 0,
};

export function isAmbientSoundId(value: unknown): value is AmbientSoundId {
  return AMBIENT_SOUNDS.some((s) => s.id === value);
}

/** Unknown or missing ids fall back to the first sound rather than throwing. */
export function soundById(id: unknown): AmbientSound {
  return AMBIENT_SOUNDS.find((s) => s.id === id) ?? AMBIENT_SOUNDS[0];
}

/**
 * Volume in 0..1, rounded to the slider's step. Anything that is not a finite
 * number (a stored string, NaN, undefined) becomes the default instead of 0,
 * so a damaged preference does not turn the sound silent.
 */
export function clampAmbientVolume(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return AMBIENT_VOLUME_DEFAULT;
  const stepped = Math.round(n / AMBIENT_VOLUME_STEP) * AMBIENT_VOLUME_STEP;
  return Math.min(1, Math.max(0, Number(stepped.toFixed(2))));
}

/** Next option in the sleep-timer cycle; an unknown value restarts at off. */
export function nextSleepTimer(minutes: unknown): number {
  const n = Number(minutes);
  const at = SLEEP_TIMER_MINUTES.indexOf(Number.isFinite(n) ? n : 0);
  return SLEEP_TIMER_MINUTES[(at + 1) % SLEEP_TIMER_MINUTES.length];
}

export function formatSleepTimer(minutes: unknown, ar = false): string {
  const n = Number(minutes);
  if (!Number.isFinite(n) || n <= 0) return ar ? "مقفول" : "Off";
  const hours = Math.floor(n / 60);
  const rest = n % 60;
  if (ar) {
    if (!hours) return `${rest} د`;
    return rest ? `${hours} س ${rest} د` : `${hours} س`;
  }
  if (!hours) return `${rest} min`;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

/** Saved preference, repaired field by field so one bad value cannot lose the rest. */
export function normalizeAmbientPrefs(raw: unknown): AmbientPrefs {
  const src = (raw && typeof raw === "object" ? raw : {}) as Partial<AmbientPrefs>;
  const sleep = Number(src.sleepMinutes);
  return {
    sound: isAmbientSoundId(src.sound) ? src.sound : AMBIENT_PREFS_DEFAULT.sound,
    volume: clampAmbientVolume(src.volume),
    sleepMinutes: Number.isFinite(sleep) && sleep > 0 ? sleep : 0,
  };
}
