import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  NotebookPen, BookOpen, PencilRuler, PenLine, ScrollText, CheckSquare,
  FileText, Repeat, GraduationCap, Check, ArrowRight, Clock, Sparkles, Loader2, Trophy,
} from "lucide-react";
import { api } from "../lib/api";
import { Button } from "../components/ui/button";
import SessionLauncher from "../components/SessionLauncher";

const ICONS = { NotebookPen, BookOpen, PencilRuler, PenLine, ScrollText, CheckSquare, FileText, Repeat, GraduationCap };

export default function Session() {
  const location = useLocation();
  const nav = useNavigate();
  const [session, setSession] = useState(location.state?.session || null);
  const [done, setDone] = useState({});

  useEffect(() => {
    if (!session) api.buildSession(45).then(setSession).catch(() => {});
  }, []); // eslint-disable-line

  if (!session) return <div className="text-[#94A3B8] flex items-center gap-2"><Loader2 className="animate-spin" size={16} /> Construction de la séance…</div>;

  const total = session.blocks.length;
  const completed = Object.values(done).filter(Boolean).length;
  const allDone = completed === total;
  const currentIdx = session.blocks.findIndex((b) => !done[b.id]);

  const openBlock = (b) => {
    const route = b.section ? `${b.route}?focus=${b.section}` : b.route;
    setDone((d) => ({ ...d, [b.id]: true }));
    nav(route);
  };

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <button onClick={() => nav("/")} className="text-sm text-[#94A3B8] hover:text-[#F8FAFC] mb-4">← Tableau de bord</button>
        <h1 className="text-4xl sm:text-5xl font-head font-light tracking-tight text-[#F8FAFC]">Ta séance du jour</h1>
        <p className="text-[#94A3B8] mt-2 flex items-center gap-2 flex-wrap">
          <Clock size={16} /> {session.total_planned} min planifiées
          <span className="text-[#64748B]">·</span>
          <Sparkles size={15} className="text-[#A855F7]" /> optimisée par ton coach autour de « {session.main_notion} »
        </p>
      </div>

      {/* Progression de la séance */}
      <div className="card-surface p-5" data-testid="session-progress">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-[#F8FAFC]">Progression de la séance</span>
          <span className="text-[#94A3B8] font-mono">{completed}/{total}</span>
        </div>
        <div className="h-2 rounded-full bg-[#0B0F19] overflow-hidden">
          <div className="h-full bg-[#10B981] transition-all" style={{ width: `${(completed / total) * 100}%` }} />
        </div>
      </div>

      {allDone && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className="card-surface p-8 text-center space-y-4" data-testid="session-complete">
          <Trophy size={36} className="mx-auto text-[#F59E0B]" />
          <h3 className="font-head text-xl text-[#F8FAFC]">Séance terminée, bravo !</h3>
          <p className="text-[#94A3B8] text-sm">Ta maîtrise et tes révisions espacées ont été mises à jour automatiquement.</p>
          <div className="flex gap-3 justify-center flex-wrap">
            <SessionLauncher trigger={<Button className="bg-[#3B82F6] hover:bg-[#60A5FA] text-white" data-testid="new-session-btn"><Sparkles size={15} className="mr-2" /> Nouvelle séance</Button>} />
            <Button variant="outline" className="border-white/10 text-[#94A3B8]" onClick={() => nav("/")}>Voir mes progrès</Button>
          </div>
        </motion.div>
      )}

      {/* Blocs */}
      <div className="space-y-3">
        {session.blocks.map((b, i) => {
          const Icon = ICONS[b.icon] || BookOpen;
          const isDone = done[b.id];
          const isCurrent = i === currentIdx;
          return (
            <motion.div key={b.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
              data-testid={`session-block-${i}`}
              className={`card-surface p-5 flex items-center gap-4 ${isCurrent ? "border-[#3B82F6]" : ""} ${isDone ? "opacity-60" : ""}`}>
              <div className={`w-10 h-10 rounded-md flex items-center justify-center shrink-0 ${isDone ? "bg-[#10B981]/20 text-[#10B981]" : "bg-[#0B0F19] text-[#3B82F6]"}`}>
                {isDone ? <Check size={18} /> : <Icon size={18} strokeWidth={1.75} />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-head text-[#F8FAFC]">{b.label}</span>
                  <span className="text-xs font-mono text-[#94A3B8]">{b.minutes} min</span>
                </div>
                <p className="text-sm text-[#94A3B8] truncate">{b.detail}</p>
              </div>
              <Button size="sm" onClick={() => openBlock(b)} data-testid={`session-open-${i}`}
                className={isDone ? "bg-[#0B0F19] text-[#94A3B8] hover:bg-[#1E293B]" : "bg-[#3B82F6] hover:bg-[#60A5FA] text-white"}>
                {isDone ? "Revoir" : "Commencer"} <ArrowRight size={14} className="ml-1" />
              </Button>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
