import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { api } from "../lib/api";
import { toast } from "sonner";

const PomodoroContext = createContext(null);
export const usePomodoro = () => useContext(PomodoroContext);

const PHASES = { work: "Travail", short_break: "Pause courte", long_break: "Pause longue" };

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.value = 660; o.type = "sine";
    g.gain.setValueAtTime(0.001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
    o.start(); o.stop(ctx.currentTime + 0.85);
  } catch { /* ignore */ }
}

export function PomodoroProvider({ children }) {
  const [settings, setSettings] = useState({ work: 25, short_break: 5, long_break: 20, cycles_before_long: 4, sound: true });
  const [phase, setPhase] = useState("work");
  const [remaining, setRemaining] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [completedCycles, setCompletedCycles] = useState(0);
  const [workDoneInSet, setWorkDoneInSet] = useState(0);
  const tick = useRef(null);
  const settingsRef = useRef(settings);
  useEffect(() => { settingsRef.current = settings; }, [settings]);

  useEffect(() => {
    api.pomodoroSettings().then((d) => {
      setSettings(d.settings);
      setCompletedCycles(d.completed_cycles || 0);
      setPhase("work");
      setRemaining(d.settings.work * 60);
    }).catch(() => {});
  }, []);

  const phaseSeconds = useCallback((ph) => settingsRef.current[ph] * 60, []);

  const advance = useCallback(() => {
    if (settingsRef.current.sound) beep();
    setRunning(false);
    setPhase((prevPhase) => {
      let nextPhase;
      if (prevPhase === "work") {
        setCompletedCycles((c) => c + 1);
        api.completePomodoro(settingsRef.current.work * 60).catch(() => {});
        const done = workDoneInSet + 1;
        setWorkDoneInSet(done);
        nextPhase = done % settingsRef.current.cycles_before_long === 0 ? "long_break" : "short_break";
        toast.success("Session de travail terminée ! Fais une pause 🌿");
      } else {
        nextPhase = "work";
        toast.info("Pause terminée — au travail !");
      }
      setRemaining(settingsRef.current[nextPhase] * 60);
      return nextPhase;
    });
  }, [workDoneInSet]);

  const advanceRef = useRef(advance);
  useEffect(() => { advanceRef.current = advance; }, [advance]);

  useEffect(() => {
    if (running) {
      tick.current = setInterval(() => {
        setRemaining((r) => {
          if (r <= 1) { advanceRef.current(); return 0; }
          return r - 1;
        });
      }, 1000);
    }
    return () => clearInterval(tick.current);
  }, [running]);

  const start = () => setRunning(true);
  const pause = () => setRunning(false);
  const reset = () => { setRunning(false); setRemaining(phaseSeconds(phase)); };
  const skip = () => advance();
  const switchPhase = (ph) => { setRunning(false); setPhase(ph); setRemaining(phaseSeconds(ph)); };

  const saveSettings = async (s) => {
    setSettings(s);
    setRunning(false);
    setRemaining(s[phase] * 60);
    await api.savePomodoro(s).catch(() => {});
  };

  const total = settings[phase] * 60;
  const value = {
    settings, phase, phaseLabel: PHASES[phase], remaining, running, completedCycles, workDoneInSet,
    total, start, pause, reset, skip, switchPhase, saveSettings,
  };
  return <PomodoroContext.Provider value={value}>{children}</PomodoroContext.Provider>;
}

export function fmtClock(sec) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
