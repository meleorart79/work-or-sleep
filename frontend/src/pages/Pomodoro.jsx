import React, { useState } from "react";
import { motion } from "framer-motion";
import { Play, Pause, RotateCcw, SkipForward, Timer, Check, Settings2, Save } from "lucide-react";
import { usePomodoro, fmtClock } from "../contexts/PomodoroContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Switch } from "../components/ui/switch";
import { toast } from "sonner";

const PHASE_COLOR = { work: "#3B82F6", short_break: "#10B981", long_break: "#A855F7" };

export default function Pomodoro() {
  const p = usePomodoro();
  const [form, setForm] = useState(null);

  if (!p) return null;
  const color = PHASE_COLOR[p.phase];
  const pct = p.total ? ((p.total - p.remaining) / p.total) * 100 : 0;
  const R = 120, C = 2 * Math.PI * R;

  const editForm = form || p.settings;
  const upd = (k, v) => setForm({ ...editForm, [k]: v });
  const save = async () => {
    await p.saveSettings({
      work: Math.max(1, +editForm.work), short_break: Math.max(1, +editForm.short_break),
      long_break: Math.max(1, +editForm.long_break), cycles_before_long: Math.max(1, +editForm.cycles_before_long),
      sound: editForm.sound,
    });
    setForm(null);
    toast.success("Réglages enregistrés");
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-4xl sm:text-5xl font-head font-light tracking-tight text-[#F8FAFC] flex items-center gap-3">
          <Timer className="text-[#3B82F6]" size={36} strokeWidth={1.5} /> Minuteur Pomodoro
        </h1>
        <p className="text-[#94A3B8] mt-2">Alterne travail concentré et pauses. Le minuteur continue même quand tu changes d'écran.</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        {/* Minuteur */}
        <div className="card-surface p-8 flex flex-col items-center gap-6" data-testid="pomodoro-timer">
          <div className="flex gap-2">
            {["work", "short_break", "long_break"].map((ph) => (
              <button key={ph} onClick={() => p.switchPhase(ph)} data-testid={`pomodoro-phase-${ph}`}
                className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${p.phase === ph ? "text-white" : "border-white/10 text-[#94A3B8] hover:text-[#F8FAFC]"}`}
                style={p.phase === ph ? { background: PHASE_COLOR[ph], borderColor: PHASE_COLOR[ph] } : {}}>
                {ph === "work" ? "Travail" : ph === "short_break" ? "Pause courte" : "Pause longue"}
              </button>
            ))}
          </div>

          <div className="relative">
            <svg width="280" height="280" className="-rotate-90">
              <circle cx="140" cy="140" r={R} fill="none" stroke="#0B0F19" strokeWidth="12" />
              <motion.circle cx="140" cy="140" r={R} fill="none" stroke={color} strokeWidth="12" strokeLinecap="round"
                strokeDasharray={C} strokeDashoffset={C - (pct / 100) * C} style={{ transition: "stroke-dashoffset 1s linear" }} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="font-mono text-5xl text-[#F8FAFC] tabular-nums" data-testid="pomodoro-clock">{fmtClock(p.remaining)}</div>
              <div className="text-sm text-[#94A3B8] mt-1">{p.phaseLabel}</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button onClick={() => (p.running ? p.pause() : p.start())} data-testid="pomodoro-toggle"
              className="text-white px-6" style={{ background: color }}>
              {p.running ? <><Pause size={16} className="mr-2" /> Pause</> : <><Play size={16} className="mr-2" /> {p.remaining < p.total ? "Reprendre" : "Démarrer"}</>}
            </Button>
            <Button onClick={p.reset} variant="outline" className="border-white/10 text-[#94A3B8]" data-testid="pomodoro-reset"><RotateCcw size={16} /></Button>
            <Button onClick={p.skip} variant="outline" className="border-white/10 text-[#94A3B8]" data-testid="pomodoro-skip"><SkipForward size={16} /></Button>
          </div>

          <div className="flex items-center gap-2 text-sm text-[#94A3B8]" data-testid="pomodoro-cycles">
            <Check size={15} className="text-[#10B981]" /> {p.completedCycles} cycle(s) terminé(s) · {p.workDoneInSet} avant pause longue
          </div>
        </div>

        {/* Réglages */}
        <div className="card-surface p-6 space-y-5" data-testid="pomodoro-settings">
          <h3 className="font-head text-lg text-[#F8FAFC] flex items-center gap-2"><Settings2 size={18} /> Réglages</h3>
          {[
            { k: "work", label: "Travail (min)" },
            { k: "short_break", label: "Pause courte (min)" },
            { k: "long_break", label: "Pause longue (min)" },
            { k: "cycles_before_long", label: "Cycles avant pause longue" },
          ].map((f) => (
            <div key={f.k} className="flex items-center justify-between gap-4">
              <label className="text-sm text-[#94A3B8]">{f.label}</label>
              <Input type="number" min={1} value={editForm[f.k]} onChange={(e) => upd(f.k, e.target.value)}
                data-testid={`pomodoro-input-${f.k}`} className="w-24 bg-[#0B0F19] border-white/10 focus:ring-2 focus:ring-blue-500" />
            </div>
          ))}
          <div className="flex items-center justify-between">
            <label className="text-sm text-[#94A3B8]">Notification sonore</label>
            <Switch checked={editForm.sound} onCheckedChange={(v) => upd("sound", v)} data-testid="pomodoro-sound-switch" />
          </div>
          <Button onClick={save} className="bg-[#3B82F6] hover:bg-[#60A5FA] text-white w-full" data-testid="pomodoro-save"><Save size={15} className="mr-2" /> Enregistrer</Button>
        </div>
      </div>
    </div>
  );
}
