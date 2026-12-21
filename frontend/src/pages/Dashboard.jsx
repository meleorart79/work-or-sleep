import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
} from "recharts";
import { Flame, Clock, Target, AlertTriangle, CalendarClock, TrendingUp, Timer, Hourglass, CalendarRange, RotateCcw, CalendarCheck } from "lucide-react";
import { api } from "../lib/api";
import { Progress } from "../components/ui/progress";
import { ContinueButton } from "../components/SessionLauncher";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "../components/ui/alert-dialog";
import { toast } from "sonner";

const fade = (i) => ({ initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { delay: i * 0.05 } });

function Stat({ icon: Icon, label, value, sub, testid }) {
  return (
    <div className="card-surface p-5" data-testid={testid}>
      <div className="flex items-center gap-2 text-[#94A3B8] text-sm mb-2">
        <Icon size={16} strokeWidth={1.75} /> {label}
      </div>
      <div className="text-3xl font-head font-light text-[#F8FAFC]">{value}</div>
      {sub && <div className="text-xs text-[#94A3B8] mt-1">{sub}</div>}
    </div>
  );
}

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [recap, setRecap] = useState(null);
  const nav = useNavigate();

  const loadAll = () => {
    api.dashboard().then(setD);
    api.recap().then(setRecap);
  };
  useEffect(() => { loadAll(); }, []);

  const doReset = async () => {
    await api.resetProfile();
    try { localStorage.removeItem("firedReminders"); localStorage.removeItem("lastRecapNotify"); } catch { /* ignore */ }
    setD(null);
    setRecap(null);
    toast.success("Progression réinitialisée — nouveau départ !");
    loadAll();
  };

  if (!d) return <div className="text-[#94A3B8]">Chargement…</div>;

  const fmtTime = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}` : `${m} min`);

  return (
    <div className="space-y-10">
      <motion.div {...fade(0)} className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
        <div>
          <h1 className="text-4xl sm:text-5xl font-head font-light tracking-tight text-[#F8FAFC]">Tableau de bord</h1>
          <p className="text-[#94A3B8] mt-2">Semaine {d.current_week} sur 4 · Votre compagnon de préparation à la Licence 1.</p>
        </div>
        <div className="flex items-center gap-3">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button data-testid="reset-btn"
                className="flex items-center gap-2 px-3 py-2 rounded-md text-sm border border-white/10 text-[#94A3B8] hover:text-[#EF4444] hover:border-[#EF4444]/40 transition-colors">
                <RotateCcw size={15} /> Réinitialiser
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-[#131B2C] border-white/10 text-[#F8FAFC]">
              <AlertDialogHeader>
                <AlertDialogTitle className="font-head font-light text-2xl">Repartir de zéro ?</AlertDialogTitle>
                <AlertDialogDescription className="text-[#94A3B8]">
                  Cela remet à zéro ton temps d'étude, ta maîtrise, tes révisions, tes cycles Pomodoro et ton carnet d'erreurs — comme si tu n'avais pas encore commencé. Tes événements du calendrier et tes réglages sont conservés. Action irréversible.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="border-white/10 text-[#94A3B8] bg-transparent">Annuler</AlertDialogCancel>
                <AlertDialogAction onClick={doReset} data-testid="reset-confirm-btn" className="bg-[#EF4444] hover:bg-[#DC2626] text-white">Tout réinitialiser</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <ContinueButton />
        </div>
      </motion.div>

      {/* Coach : temps d'étude */}
      <motion.div {...fade(1)} className="grid grid-cols-2 lg:grid-cols-4 gap-4" data-testid="time-coach">
        <div className="card-surface p-5" data-testid="time-available">
          <div className="flex items-center gap-2 text-[#94A3B8] text-sm mb-2"><Hourglass size={16} /> Disponible aujourd'hui</div>
          <div className="text-2xl font-head font-light text-[#F8FAFC]">{d.available_today != null ? fmtTime(d.available_today) : "—"}</div>
          <div className="text-xs text-[#64748B] mt-1">{d.available_today != null ? "prévu pour aujourd'hui" : "lance une séance"}</div>
        </div>
        <div className="card-surface p-5" data-testid="time-studied-today">
          <div className="flex items-center gap-2 text-[#94A3B8] text-sm mb-2"><Timer size={16} /> Étudié aujourd'hui</div>
          <div className="text-2xl font-head font-light text-[#F8FAFC]">{fmtTime(d.studied_today)}</div>
          <div className="text-xs text-[#64748B] mt-1">temps réellement travaillé</div>
        </div>
        <div className="card-surface p-5" data-testid="time-weekly-remaining">
          <div className="flex items-center gap-2 text-[#94A3B8] text-sm mb-2"><CalendarRange size={16} /> Restant cette semaine</div>
          <div className="text-2xl font-head font-light text-[#F8FAFC]">{fmtTime(d.weekly_remaining)}</div>
          <div className="text-xs text-[#64748B] mt-1">recommandé : {fmtTime(d.weekly_recommended)}</div>
        </div>
        <div className="card-surface p-5" data-testid="time-weekly-percent">
          <div className="flex items-center gap-2 text-[#94A3B8] text-sm mb-2"><Target size={16} /> Objectif hebdo. (temps)</div>
          <div className="text-2xl font-head font-light text-[#3B82F6]">{d.weekly_time_percent}%</div>
          <Progress value={d.weekly_time_percent} className="h-1.5 bg-[#0B0F19] mt-2" />
        </div>
      </motion.div>

      {/* Récapitulatif hebdomadaire */}
      {recap && (
        <motion.div {...fade(2)} className="card-surface p-6" data-testid="weekly-recap">
          <div className="flex items-center justify-between mb-5 flex-wrap gap-2">
            <h3 className="text-lg font-head text-[#F8FAFC] flex items-center gap-2"><CalendarCheck size={18} className="text-[#10B981]" /> Récapitulatif de la semaine</h3>
            <span className="text-xs font-mono text-[#94A3B8]">{recap.period.from} → {recap.period.to}</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { v: fmtTime(recap.study_minutes), l: "Temps étudié" },
              { v: recap.pomodoro_cycles, l: "Cycles Pomodoro" },
              { v: `${recap.notions_mastered}/${recap.notions_started}`, l: "Notions maîtrisées" },
              { v: `${recap.streak} j`, l: "Série d'étude" },
            ].map((s, i) => (
              <div key={i} className="rounded-md bg-[#0B0F19] border border-white/10 p-4">
                <div className="text-2xl font-head font-light text-[#F8FAFC]">{s.v}</div>
                <div className="text-xs text-[#94A3B8] mt-1">{s.l}</div>
              </div>
            ))}
          </div>
          {recap.upcoming_events.length > 0 && (
            <div className="mt-5 pt-4 border-t border-white/10">
              <div className="text-xs text-[#94A3B8] mb-2">À venir cette semaine</div>
              <div className="flex flex-wrap gap-2">
                {recap.upcoming_events.slice(0, 6).map((e, i) => (
                  <span key={i} className="text-xs px-2.5 py-1 rounded-full" style={{ background: `${e.color}22`, color: e.color }}>
                    {e.date.slice(5)} · {e.title}
                  </span>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Progression globale */}
      <motion.div {...fade(1)} className="card-surface p-6" data-testid="global-progress-card">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-[#94A3B8] text-sm"><TrendingUp size={16} /> Progression globale</div>
          <div className="text-2xl font-head text-[#3B82F6]">{d.global_progress}%</div>
        </div>
        <Progress value={d.global_progress} className="h-2 bg-[#0B0F19]" />
        <div className="text-xs text-[#94A3B8] mt-3">{d.notions_completed} / {d.notions_total} notions parcourues (sections ouvertes, ce n'est pas la maîtrise)</div>
      </motion.div>

      {/* Stats rapides */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div {...fade(2)}><Stat icon={Flame} label="Série d'étude" value={`${d.streak} j`} sub="jours consécutifs" testid="stat-streak" /></motion.div>
        <motion.div {...fade(3)}><Stat icon={Clock} label="Temps travaillé" value={fmtTime(d.study_minutes_total)} sub="au total" testid="stat-time" /></motion.div>
        <motion.div {...fade(4)}><Stat icon={Target} label="Objectif hebdo." value={`${d.weekly_done}/${d.weekly_goal}`} sub="notions maîtrisées" testid="stat-goal" /></motion.div>
        <motion.div {...fade(5)}><Stat icon={CalendarClock} label="Révisions dues" value={d.reviews_due} sub="à revoir aujourd'hui" testid="stat-reviews" /></motion.div>
      </div>

      {/* Compétences par domaine + temps */}
      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <motion.div {...fade(6)} className="card-surface p-6" data-testid="domain-radar">
          <h3 className="text-lg font-head mb-4 text-[#F8FAFC]">Compétences par domaine</h3>
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={d.by_domain}>
              <PolarGrid stroke="rgba(148,163,184,0.2)" />
              <PolarAngleAxis dataKey="domain" tick={{ fill: "#94A3B8", fontSize: 11 }} />
              <Radar dataKey="mastery" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.35} />
            </RadarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div {...fade(7)} className="card-surface p-6" data-testid="study-time-chart">
          <h3 className="text-lg font-head mb-4 text-[#F8FAFC]">Temps travaillé (7 jours)</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={d.study_days}>
              <XAxis dataKey="day" tick={{ fill: "#94A3B8", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#94A3B8", fontSize: 11 }} axisLine={false} tickLine={false} unit=" min" width={45} />
              <Tooltip contentStyle={{ background: "#131B2C", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "#fff" }} cursor={{ fill: "rgba(59,130,246,0.1)" }} />
              <Bar dataKey="minutes" radius={[4, 4, 0, 0]}>
                {d.study_days.map((_, i) => <Cell key={i} fill="#3B82F6" />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Progression par semaine */}
      <motion.div {...fade(8)} className="card-surface p-6" data-testid="week-progress">
        <h3 className="text-lg font-head mb-5 text-[#F8FAFC]">Progression par semaine</h3>
        <div className="space-y-4">
          {d.by_week.map((w) => (
            <div key={w.week}>
              <div className="flex justify-between text-sm mb-1.5">
                <span className="text-[#F8FAFC]">{w.title}</span>
                <span className="text-[#94A3B8] font-mono">{w.mastery}%</span>
              </div>
              <Progress value={w.mastery} className="h-1.5 bg-[#0B0F19]" />
            </div>
          ))}
        </div>
      </motion.div>

      {/* Fragiles + révisions */}
      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <motion.div {...fade(9)} className="card-surface p-6" data-testid="fragile-notions">
          <h3 className="text-lg font-head mb-4 text-[#F8FAFC] flex items-center gap-2"><AlertTriangle size={18} className="text-[#F59E0B]" /> Notions les plus fragiles</h3>
          {d.fragile.length === 0 ? (
            <p className="text-sm text-[#94A3B8]">Commencez une notion pour suivre votre maîtrise.</p>
          ) : (
            <div className="space-y-3">
              {d.fragile.map((n) => (
                <button key={n.id} onClick={() => nav(`/notion/${n.id}`)} data-testid={`fragile-${n.id}`}
                  className="w-full flex items-center justify-between text-left group">
                  <div>
                    <div className="text-sm text-[#F8FAFC] group-hover:text-[#3B82F6] transition-colors">{n.title}</div>
                    <div className="text-xs text-[#94A3B8]">{n.domain}</div>
                  </div>
                  <span className={`font-mono text-sm ${n.mastery < 40 ? "text-[#EF4444]" : "text-[#F59E0B]"}`}>{n.mastery}%</span>
                </button>
              ))}
            </div>
          )}
        </motion.div>

        <motion.div {...fade(10)} className="card-surface p-6" data-testid="upcoming-reviews">
          <h3 className="text-lg font-head mb-4 text-[#F8FAFC] flex items-center gap-2"><CalendarClock size={18} className="text-[#3B82F6]" /> Prochaines révisions</h3>
          {d.reviews.length === 0 ? (
            <p className="text-sm text-[#94A3B8]">Aucune révision planifiée. Validez des quiz pour activer la révision espacée.</p>
          ) : (
            <div className="space-y-3">
              {d.reviews.map((r) => (
                <button key={r.id} onClick={() => nav(`/notion/${r.id}`)} data-testid={`review-${r.id}`}
                  className="w-full flex items-center justify-between text-left group">
                  <span className="text-sm text-[#F8FAFC] group-hover:text-[#3B82F6] transition-colors">{r.title}</span>
                  <span className={`text-xs font-mono px-2 py-0.5 rounded ${r.overdue ? "bg-[#EF4444]/15 text-[#EF4444]" : "bg-[#0B0F19] text-[#94A3B8]"}`}>
                    {r.overdue ? "à revoir" : new Date(r.due).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
                  </span>
                </button>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
