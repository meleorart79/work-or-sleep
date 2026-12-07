import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Check, Sparkles, ArrowRight, CalendarClock } from "lucide-react";
import { api } from "../lib/api";
import { ContinueButton } from "../components/SessionLauncher";

export default function Parcours() {
  const [weeks, setWeeks] = useState([]);
  const nav = useNavigate();

  useEffect(() => { api.curriculum().then((d) => setWeeks(d.weeks)); }, []);

  const weekColor = { 1: "#3B82F6", 2: "#10B981", 3: "#F59E0B", 4: "#A855F7" };

  return (
    <div className="space-y-12">
      <div>
        <h1 className="text-4xl sm:text-5xl font-head font-light tracking-tight text-[#F8FAFC]">Parcours guidé</h1>
        <p className="text-[#94A3B8] mt-2">Un mois intensif structuré en quatre semaines pour entrer serein en L1.</p>
      </div>

      {weeks.map((w, wi) => (
        <motion.section
          key={w.id}
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: wi * 0.08 }}
          data-testid={`week-${w.week}`}
        >
          <div className="flex items-start gap-4 mb-6">
            <div className="w-12 h-12 rounded-md flex items-center justify-center font-head text-lg shrink-0"
              style={{ background: `${weekColor[w.week]}22`, color: weekColor[w.week], border: `1px solid ${weekColor[w.week]}44` }}>
              {w.week}
            </div>
            <div>
              <h2 className="text-2xl font-head font-medium text-[#F8FAFC]">{w.title}</h2>
              <p className="text-sm text-[#94A3B8]">{w.subtitle}</p>
              <p className="text-xs text-[#64748B] mt-1 italic">{w.goal}</p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 pl-0 sm:pl-16">
            {w.adaptive ? (
              <div className="sm:col-span-2 card-surface p-8 space-y-5" data-testid="adaptive-week">
                <div className="flex items-start gap-3">
                  <Sparkles size={22} className="text-[#A855F7] shrink-0 mt-1" />
                  <p className="text-[#94A3B8] leading-relaxed">
                    Plus de « journées type » : tu travailles peut-être à temps plein. Dis simplement à ton coach
                    <span className="text-[#F8FAFC]"> combien de temps tu as aujourd'hui</span>, et il construit instantanément
                    la meilleure séance possible à partir de ta progression, tes révisions espacées et ton carnet d'erreurs.
                    Tu n'as jamais à choisir quoi réviser.
                  </p>
                </div>
                <div className="grid sm:grid-cols-3 gap-3">
                  {[
                    { t: "45 min", d: "erreurs · notion · exercices · quiz · résumé" },
                    { t: "90 min", d: "notion complète · démonstration + IA · révision" },
                    { t: "2 h +", d: "séance complète + extrait d'examen blanc" },
                  ].map((s) => (
                    <div key={s.t} className="rounded-md bg-[#0B0F19] border border-white/10 p-4">
                      <div className="font-head text-[#F8FAFC] flex items-center gap-2"><CalendarClock size={15} className="text-[#3B82F6]" /> {s.t}</div>
                      <p className="text-xs text-[#94A3B8] mt-1.5">{s.d}</p>
                    </div>
                  ))}
                </div>
                <ContinueButton />
              </div>
            ) : w.notions.map((n) => {
              const done = n.mastery >= 60;
              return (
                <button
                  key={n.id}
                  onClick={() => nav(`/notion/${n.id}`)}
                  data-testid={`notion-card-${n.id}`}
                  className="card-surface p-5 text-left group flex flex-col gap-3 hover:-translate-y-0.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#0B0F19] text-[#94A3B8]">{n.domain}</span>
                      {!n.has_content && <Sparkles size={13} className="text-[#A855F7]" title="Contenu généré par IA" />}
                    </div>
                    {done ? <Check size={16} className="text-[#10B981]" /> : null}
                  </div>
                  <div className="font-head text-[#F8FAFC] group-hover:text-[#3B82F6] transition-colors">{n.title}</div>
                  <div className="flex items-center justify-between mt-auto">
                    <div className="flex-1 mr-3">
                      <div className="h-1.5 rounded-full bg-[#0B0F19] overflow-hidden">
                        <div className="h-full rounded-full transition-all" style={{ width: `${n.mastery}%`, background: n.mastery >= 60 ? "#10B981" : "#3B82F6" }} />
                      </div>
                    </div>
                    <span className="text-xs font-mono text-[#94A3B8]">{n.mastery}%</span>
                    <ArrowRight size={15} className="ml-2 text-[#64748B] group-hover:text-[#3B82F6] group-hover:translate-x-0.5 transition-all" />
                  </div>
                </button>
              );
            })}
          </div>
        </motion.section>
      ))}
    </div>
  );
}
