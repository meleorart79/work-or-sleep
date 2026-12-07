import React from "react";
import { useNavigate } from "react-router-dom";
import { Play, Pause, Timer } from "lucide-react";
import { usePomodoro, fmtClock } from "../contexts/PomodoroContext";

const PHASE_COLOR = { work: "#3B82F6", short_break: "#10B981", long_break: "#A855F7" };

export default function PomodoroPill() {
  const p = usePomodoro();
  const nav = useNavigate();
  if (!p) return null;
  const color = PHASE_COLOR[p.phase];

  return (
    <div className="flex items-center gap-2 rounded-full pl-3 pr-1.5 py-1.5 border border-white/10 bg-[#131B2C]"
      data-testid="pomodoro-pill">
      <button onClick={() => nav("/pomodoro")} className="flex items-center gap-2" data-testid="pomodoro-pill-open">
        <Timer size={15} style={{ color }} />
        <span className="font-mono text-sm text-[#F8FAFC] tabular-nums">{fmtClock(p.remaining)}</span>
        <span className="hidden sm:inline text-xs text-[#94A3B8]">{p.phaseLabel}</span>
      </button>
      <button onClick={() => (p.running ? p.pause() : p.start())} data-testid="pomodoro-pill-toggle"
        className="w-6 h-6 rounded-full flex items-center justify-center text-[#0B0F19] hover:scale-105 transition-transform"
        style={{ background: color }}>
        {p.running ? <Pause size={12} fill="currentColor" /> : <Play size={12} fill="currentColor" className="ml-0.5" />}
      </button>
    </div>
  );
}
