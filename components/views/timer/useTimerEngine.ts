"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Notify, TimerSettings } from "@/lib/types";
import { playTimerSound } from "./sound";

export type TimerMode = "focus" | "countdown" | "stopwatch" | "workout";
export type TimerPhase = "work" | "rest" | "long" | "countdown" | "idle";

export function phaseDuration(mode: TimerMode, phase: TimerPhase, s: TimerSettings): number {
  if (mode === "countdown") return Math.max(1, s.countdownMin) * 60;
  if (mode === "stopwatch") return 3600;
  if (mode === "workout") return phase === "work" ? Math.max(5, s.workoutWorkSec) : Math.max(5, s.workoutRestSec);
  if (phase === "rest") return Math.max(1, s.restMin) * 60;
  if (phase === "long") return Math.max(1, s.longRestMin) * 60;
  return Math.max(1, s.workMin) * 60;
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600), m = Math.floor((safe % 3600) / 60), s = safe % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function useTimerEngine(
  settings: TimerSettings,
  callbacks: { onWorkoutComplete: () => void; celebrate: () => void; notify: Notify },
) {
  const [mode, setModeState] = useState<TimerMode>("focus");
  const [phase, setPhase] = useState<TimerPhase>("work");
  const [running, setRunning] = useState(false);
  const [round, setRound] = useState(1);
  const [secondsLeft, setSecondsLeft] = useState(() => Math.max(1, settings.workMin) * 60);
  const [elapsedMs, setElapsedMs] = useState(0);

  const modeRef = useRef<TimerMode>("focus");
  const phaseRef = useRef<TimerPhase>("work");
  const roundRef = useRef(1);
  const secondsLeftRef = useRef(Math.max(1, settings.workMin) * 60);
  const elapsedMsRef = useRef(0);
  const deadlineRef = useRef<number | null>(null);
  const startAtRef = useRef<number | null>(null);
  const settingsRef = useRef(settings);
  const callbacksRef = useRef(callbacks);
  const completeRef = useRef<() => void>(() => undefined);
  settingsRef.current = settings;
  callbacksRef.current = callbacks;

  const setup = useCallback((nextMode: TimerMode) => {
    const s = settingsRef.current;
    const nextPhase: TimerPhase = nextMode === "focus" || nextMode === "workout" ? "work" : nextMode === "countdown" ? "countdown" : "idle";
    setRunning(false);
    setModeState(nextMode); modeRef.current = nextMode;
    setPhase(nextPhase); phaseRef.current = nextPhase;
    setRound(1); roundRef.current = 1;
    const duration = phaseDuration(nextMode, nextPhase, s);
    secondsLeftRef.current = duration; setSecondsLeft(duration);
    elapsedMsRef.current = 0; setElapsedMs(0);
    deadlineRef.current = null; startAtRef.current = null;
  }, []);

  const handleComplete = useCallback(() => {
    const s = settingsRef.current, m = modeRef.current, p = phaseRef.current, r = roundRef.current;
    playTimerSound(s.sound);
    if (m === "countdown") {
      setRunning(false); deadlineRef.current = null; secondsLeftRef.current = 0; setSecondsLeft(0);
      callbacksRef.current.notify("Countdown complete — time to surface.");
      callbacksRef.current.celebrate();
      return;
    }
    if (m === "focus") {
      if (p === "work") {
        if (r >= Math.max(1, s.rounds)) {
          setRunning(false); setPhase("work"); phaseRef.current = "work"; setRound(1); roundRef.current = 1;
          const d = Math.max(1, s.workMin) * 60; secondsLeftRef.current = d; setSecondsLeft(d);
          callbacksRef.current.notify("Focus session complete — well held.");
          callbacksRef.current.celebrate();
          return;
        }
        const nextPhase: TimerPhase = r % Math.max(1, s.longEvery) === 0 ? "long" : "rest";
        setPhase(nextPhase); phaseRef.current = nextPhase;
        const d = phaseDuration("focus", nextPhase, s); secondsLeftRef.current = d; setSecondsLeft(d);
        callbacksRef.current.notify(nextPhase === "long" ? "Long rest — step away properly." : "Short rest — loosen your shoulders.");
        setRunning(Boolean(s.autoStartBreaks));
      } else {
        const nr = r + 1; setRound(nr); roundRef.current = nr;
        setPhase("work"); phaseRef.current = "work";
        const d = phaseDuration("focus", "work", s); secondsLeftRef.current = d; setSecondsLeft(d);
        callbacksRef.current.notify(`Round ${nr} of ${Math.max(1, s.rounds)} — begin when ready.`);
        setRunning(Boolean(s.autoStartWork));
      }
      return;
    }
    if (m === "workout") {
      if (p === "work") {
        if (r >= Math.max(1, s.workoutRounds)) {
          setRunning(false); setPhase("work"); phaseRef.current = "work"; setRound(1); roundRef.current = 1;
          const d = phaseDuration("workout", "work", s); secondsLeftRef.current = d; setSecondsLeft(d);
          callbacksRef.current.onWorkoutComplete();
          callbacksRef.current.notify("Workout complete — strong finish.");
          callbacksRef.current.celebrate();
          return;
        }
        setPhase("rest"); phaseRef.current = "rest";
        const d = phaseDuration("workout", "rest", s); secondsLeftRef.current = d; setSecondsLeft(d);
        setRunning(Boolean(s.autoStartBreaks));
      } else {
        const nr = r + 1; setRound(nr); roundRef.current = nr;
        setPhase("work"); phaseRef.current = "work";
        const d = phaseDuration("workout", "work", s); secondsLeftRef.current = d; setSecondsLeft(d);
        setRunning(Boolean(s.autoStartWork));
      }
    }
  }, []);
  completeRef.current = handleComplete;

  // Keep an idle timer in sync with edited durations, without wiping a paused countdown.
  const durationSignature = [settings.workMin, settings.restMin, settings.longRestMin, settings.rounds, settings.longEvery, settings.countdownMin, settings.workoutWorkSec, settings.workoutRestSec, settings.workoutRounds].join("|");
  const lastDurationSigRef = useRef(durationSignature);
  useEffect(() => {
    if (lastDurationSigRef.current === durationSignature) return;
    lastDurationSigRef.current = durationSignature;
    if (running || mode === "stopwatch") return;
    const d = phaseDuration(mode, phase, settings);
    secondsLeftRef.current = d; setSecondsLeft(d);
  }, [durationSignature, running, mode, phase, settings]);

  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const now = performance.now();
      if (modeRef.current === "stopwatch") {
        if (startAtRef.current === null) startAtRef.current = now;
        setElapsedMs(elapsedMsRef.current + (now - startAtRef.current));
        return;
      }
      if (deadlineRef.current === null) deadlineRef.current = now + Math.max(0, secondsLeftRef.current) * 1000;
      const left = Math.max(0, (deadlineRef.current - now) / 1000);
      secondsLeftRef.current = left; setSecondsLeft(left);
      if (left <= 0.015) { deadlineRef.current = null; completeRef.current(); }
    };
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [running, mode, phase, round]);

  const toggleRun = useCallback(() => {
    const s = settingsRef.current;
    if (running) {
      if (modeRef.current === "stopwatch" && startAtRef.current !== null) {
        elapsedMsRef.current += performance.now() - startAtRef.current; startAtRef.current = null;
        setElapsedMs(elapsedMsRef.current);
      } else if (modeRef.current !== "stopwatch" && deadlineRef.current !== null) {
        const left = Math.max(0, (deadlineRef.current - performance.now()) / 1000);
        secondsLeftRef.current = left; setSecondsLeft(left); deadlineRef.current = null;
      }
      setRunning(false);
      return;
    }
    if (modeRef.current === "stopwatch") { startAtRef.current = performance.now(); setRunning(true); return; }
    if (secondsLeftRef.current <= 0.02) {
      const p: TimerPhase = modeRef.current === "countdown" ? "countdown" : phaseRef.current === "rest" || phaseRef.current === "long" ? phaseRef.current : "work";
      const d = phaseDuration(modeRef.current, p, s);
      secondsLeftRef.current = d; setSecondsLeft(d);
    }
    deadlineRef.current = null;
    setRunning(true);
  }, [running]);

  const skip = useCallback(() => {
    if (modeRef.current !== "focus" && modeRef.current !== "workout") return;
    deadlineRef.current = null;
    completeRef.current();
  }, []);

  const total = phaseDuration(mode, phase, settings);
  const progress = mode === "stopwatch"
    ? ((elapsedMs / 1000) % 3600) / 36
    : Math.max(0, Math.min(100, ((total - secondsLeft) / total) * 100));

  const phaseLabel = mode === "focus"
    ? phase === "work" ? "Focus" : phase === "long" ? "Long rest" : "Short rest"
    : mode === "countdown" ? "Countdown" : mode === "stopwatch" ? "Stopwatch" : phase === "work" ? "Work interval" : "Rest interval";
  const roundLabel = mode === "focus" ? `${round} of ${Math.max(1, settings.rounds)}`
    : mode === "workout" ? `${round} of ${Math.max(1, settings.workoutRounds)}`
    : mode === "countdown" ? `${Math.max(1, settings.countdownMin)} minute sit` : "Open-ended";
  const timeText = mode === "stopwatch" ? formatClock(elapsedMs / 1000) : formatClock(Math.ceil(secondsLeft));

  return {
    mode, phase, running, round, progress, phaseLabel, roundLabel, timeText,
    setMode: setup, toggleRun, reset: () => setup(modeRef.current), skip,
  };
}
