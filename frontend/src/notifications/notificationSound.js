/**
 * Tiempo mínimo entre reproducciones automáticas para evitar ruido cuando
 * llegan varias notificaciones seguidas.
 */
export const SOUND_COOLDOWN_MS = 600;

const RESUME_MAX_DELAY_MS = 300;

const CHIME_NOTES = [
  { freq: 659.25, offset: 0, attack: 0.014, peakGain: 0.13, duration: 0.32 },
  { freq: 987.77, offset: 0.085, attack: 0.014, peakGain: 0.11, duration: 0.42 },
  { freq: 1975.53, offset: 0.085, attack: 0.01, peakGain: 0.015, duration: 0.2 },
];

let audioCtx = null;
let lastPlayedAt = 0;

function getAudioContext() {
  if (typeof window === "undefined") return null;
  if (audioCtx) return audioCtx;

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;

  try {
    audioCtx = new AudioCtx();
    return audioCtx;
  } catch {
    return null;
  }
}

function scheduleChime(ctx) {
  const baseTime = ctx.currentTime;

  for (const note of CHIME_NOTES) {
    const start = baseTime + note.offset;
    const end = start + note.duration;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(note.freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(note.peakGain, start + note.attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(end + 0.02);
  }
}

/**
 * Reproduce un tono suave sintetizado con Web Audio API (sin archivos
 * externos). Respeta cooldown salvo que `force: true` y evita reproducir
 * sonidos tardíos si `ctx.resume()` queda bloqueado por autoplay.
 */
export function playNotificationSound({ force = false } = {}) {
  const nowMs = Date.now();
  if (!force && lastPlayedAt > 0 && nowMs - lastPlayedAt < SOUND_COOLDOWN_MS) {
    return false;
  }

  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    if (ctx.state === "running") {
      scheduleChime(ctx);
      lastPlayedAt = nowMs;
      return true;
    }

    if (ctx.state === "suspended") {
      const startedAt = Date.now();
      Promise.resolve(ctx.resume())
        .then(() => {
          if (ctx.state !== "running") return;
          if (Date.now() - startedAt >= RESUME_MAX_DELAY_MS) return;

          const playedAt = Date.now();
          if (!force && lastPlayedAt > 0 && playedAt - lastPlayedAt < SOUND_COOLDOWN_MS) {
            return;
          }
          scheduleChime(ctx);
          lastPlayedAt = playedAt;
        })
        .catch(() => {});
    }
  } catch {
    return false;
  }

  return false;
}

/**
 * Desbloquea el `AudioContext` en el primer gesto del usuario (`pointerdown` o
 * `keydown`) y retira los listeners automáticamente al conseguirlo.
 */
export function bindAudioUnlock() {
  if (typeof window === "undefined") return () => {};

  let active = true;

  const cleanup = () => {
    if (!active) return;
    active = false;
    window.removeEventListener("pointerdown", handleUnlock);
    window.removeEventListener("keydown", handleUnlock);
  };

  function handleUnlock() {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === "running") {
      cleanup();
      return;
    }

    try {
      Promise.resolve(ctx.resume())
        .then(() => {
          if (ctx.state === "running") cleanup();
        })
        .catch(() => {});
    } catch {
      // Silenciar restricciones del navegador.
    }
  }

  window.addEventListener("pointerdown", handleUnlock, { passive: true });
  window.addEventListener("keydown", handleUnlock, { passive: true });

  return cleanup;
}

/** Reinicia el estado interno de audio (exclusivo para pruebas). */
export function resetNotificationAudio() {
  audioCtx = null;
  lastPlayedAt = 0;
}
