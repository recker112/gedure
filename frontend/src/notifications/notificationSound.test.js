import { afterEach, describe, expect, test, vi } from "vitest";
import {
  SOUND_COOLDOWN_MS,
  bindAudioUnlock,
  playNotificationSound,
  resetNotificationAudio,
} from "./notificationSound";

function installMockAudioContext({ state = "running", resumeImpl } = {}) {
  const oscillators = [];
  const gains = [];
  const ctx = {
    state,
    currentTime: 10,
    destination: { id: "dest" },
    resume: vi.fn(
      resumeImpl ??
        (async () => {
          ctx.state = "running";
        }),
    ),
    createOscillator: vi.fn(() => {
      const osc = {
        type: "",
        frequency: { setValueAtTime: vi.fn() },
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
      oscillators.push(osc);
      return osc;
    }),
    createGain: vi.fn(() => {
      const gain = {
        gain: {
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
      };
      gains.push(gain);
      return gain;
    }),
  };

  const AudioContextMock = vi.fn(function () {
    return ctx;
  });
  vi.stubGlobal("AudioContext", AudioContextMock);

  return { ctx, AudioContextMock, oscillators, gains };
}

describe("notificationSound", () => {
  afterEach(() => {
    resetNotificationAudio();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  test("reproduce un tono suave con 3 osciladores y rampas de ganancia", () => {
    const { ctx, oscillators, gains } = installMockAudioContext();

    const played = playNotificationSound();

    expect(played).toBe(true);
    expect(ctx.createOscillator).toHaveBeenCalledTimes(3);
    expect(oscillators.map((osc) => osc.type)).toEqual(["sine", "sine", "sine"]);
    expect(oscillators[0].frequency.setValueAtTime).toHaveBeenCalledWith(659.25, 10);
    expect(oscillators[1].frequency.setValueAtTime).toHaveBeenCalledWith(987.77, 10.085);
    expect(oscillators[2].frequency.setValueAtTime).toHaveBeenCalledWith(1975.53, 10.085);
    expect(gains[0].gain.linearRampToValueAtTime).toHaveBeenCalledWith(0.13, 10.014);
    expect(gains[0].gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(0.0001, 10.32);
    expect(gains[1].gain.linearRampToValueAtTime).toHaveBeenCalledWith(0.11, 10.099);
    expect(gains[2].gain.linearRampToValueAtTime).toHaveBeenCalledWith(0.015, 10.095);
    expect(oscillators[0].start).toHaveBeenCalledWith(10);
    expect(oscillators[0].stop).toHaveBeenCalledWith(10.34);
  });

  test("respeta el cooldown salvo con force: true o pasado SOUND_COOLDOWN_MS", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-28T12:00:00Z"));
    const { ctx } = installMockAudioContext();

    expect(playNotificationSound()).toBe(true);
    expect(playNotificationSound()).toBe(false);
    expect(ctx.createOscillator).toHaveBeenCalledTimes(3);

    expect(playNotificationSound({ force: true })).toBe(true);
    expect(ctx.createOscillator).toHaveBeenCalledTimes(6);

    vi.advanceTimersByTime(SOUND_COOLDOWN_MS);
    expect(playNotificationSound()).toBe(true);
    expect(ctx.createOscillator).toHaveBeenCalledTimes(9);
  });

  test("si AudioContext está suspendido y resume rápido, reproduce el tono", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-28T12:00:00Z"));
    const { ctx } = installMockAudioContext({ state: "suspended" });

    expect(playNotificationSound()).toBe(false);
    expect(ctx.resume).toHaveBeenCalledTimes(1);

    await Promise.resolve();
    await Promise.resolve();

    expect(ctx.createOscillator).toHaveBeenCalledTimes(3);
  });

  test("si AudioContext está suspendido y resume tarda >= 300ms, no suena tarde", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-28T12:00:00Z"));

    let resolveResume;
    const { ctx } = installMockAudioContext({
      state: "suspended",
      resumeImpl: () =>
        new Promise((resolve) => {
          resolveResume = resolve;
        }),
    });

    expect(playNotificationSound()).toBe(false);
    expect(ctx.resume).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(350);
    ctx.state = "running";
    resolveResume();
    await Promise.resolve();
    await Promise.resolve();

    expect(ctx.createOscillator).not.toHaveBeenCalled();
  });

  test("falla en silencio si AudioContext no está disponible", () => {
    vi.stubGlobal("AudioContext", undefined);
    vi.stubGlobal("webkitAudioContext", undefined);

    expect(() => playNotificationSound()).not.toThrow();
    expect(playNotificationSound()).toBe(false);
  });

  test("bindAudioUnlock reanuda al primer gesto y limpia listeners al completar o desmontar", async () => {
    const { ctx } = installMockAudioContext({ state: "suspended" });

    const cleanup = bindAudioUnlock();
    window.dispatchEvent(new Event("pointerdown"));
    await Promise.resolve();
    await Promise.resolve();

    expect(ctx.resume).toHaveBeenCalledTimes(1);

    window.dispatchEvent(new Event("keydown"));
    expect(ctx.resume).toHaveBeenCalledTimes(1);
    cleanup();
  });

  test("bindAudioUnlock permite cancelar listeners antes de cualquier gesto", () => {
    const { ctx } = installMockAudioContext({ state: "suspended" });

    const cleanup = bindAudioUnlock();
    cleanup();
    window.dispatchEvent(new Event("pointerdown"));
    window.dispatchEvent(new Event("keydown"));

    expect(ctx.resume).not.toHaveBeenCalled();
  });
});
