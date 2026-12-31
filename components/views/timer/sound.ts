import type { TimerSound } from "@/lib/types";

type AudioContextCtor = typeof AudioContext;

/** Small synthesized cues — no audio files or network requests. */
export function playTimerSound(kind: TimerSound): void {
  if (kind === "none" || typeof window === "undefined") return;
  try {
    const Ctor: AudioContextCtor | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);

    const tone = (freq: number, start: number, duration: number, type: OscillatorType, peak: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain); gain.connect(master);
      osc.start(start); osc.stop(start + duration + 0.04);
    };

    if (kind === "chime") {
      tone(659.25, now, 0.5, "sine", 0.9);
      tone(880, now + 0.16, 0.7, "sine", 0.75);
      tone(1318.5, now + 0.32, 0.85, "sine", 0.4);
    } else if (kind === "wood") {
      tone(520, now, 0.09, "triangle", 0.9);
      tone(300, now + 0.015, 0.12, "sine", 0.6);
      tone(520, now + 0.18, 0.09, "triangle", 0.65);
    } else {
      tone(196, now, 2.2, "sine", 0.85);
      tone(392.5, now, 1.8, "sine", 0.3);
      tone(587.3, now + 0.02, 1.4, "sine", 0.16);
      tone(97.8, now, 2.4, "sine", 0.35);
    }
    window.setTimeout(() => { void ctx.close().catch(() => undefined); }, 2800);
  } catch { /* audio unavailable — the visual cue still lands */ }
}
