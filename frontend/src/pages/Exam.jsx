import React, { useState } from "react";
import { motion } from "framer-motion";
import { GraduationCap, Loader2, Clock, Sparkles, CheckCircle2, XCircle, Target, ArrowRight } from "lucide-react";
import { api } from "../lib/api";
import { Button } from "../components/ui/button";
import { Textarea } from "../components/ui/textarea";
import { toast } from "sonner";
import { aiErrorMessage } from "../lib/aiError";

export default function Exam() {
  const [exam, setExam] = useState(null);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [report, setReport] = useState(null);

  const generate = async () => {
    setLoading(true); setReport(null); setAnswers({});
    try { setExam(await api.generateExam()); }
    catch (e) { toast.error(aiErrorMessage(e)); }
    setLoading(false);
  };

  const submit = async () => {
    setSubmitting(true);
    try {
      const r = await api.submitExam({ exam_id: exam.exam_id, answers });
      setReport(r);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) { toast.error(aiErrorMessage(e)); }
    setSubmitting(false);
  };

  if (report) {
    return (
      <div className="space-y-8 max-w-4xl">
        <div>
          <h1 className="text-4xl sm:text-5xl font-head font-light tracking-tight text-[#F8FAFC]">Rapport d'examen</h1>
          <p className="text-[#94A3B8] mt-2">Bilan détaillé de votre examen blanc.</p>
        </div>
        <div className="card-surface p-8 text-center" data-testid="exam-score">
          <div className="text-6xl font-head font-light text-[#3B82F6]">{report.score}<span className="text-2xl text-[#94A3B8]">/20</span></div>
          <p className="text-[#F8FAFC] mt-4 italic max-w-2xl mx-auto">« {report.verdict} »</p>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="card-surface p-6">
            <h3 className="font-head text-[#10B981] mb-3 flex items-center gap-2"><CheckCircle2 size={18} /> Points maîtrisés</h3>
            <ul className="space-y-2">{report.mastered_points?.map((p, i) => <li key={i} className="text-sm text-[#94A3B8]">• {p}</li>)}</ul>
          </div>
          <div className="card-surface p-6">
            <h3 className="font-head text-[#EF4444] mb-3 flex items-center gap-2"><XCircle size={18} /> Lacunes restantes</h3>
            <ul className="space-y-2">{report.gaps?.map((p, i) => <li key={i} className="text-sm text-[#94A3B8]">• {p}</li>)}</ul>
          </div>
        </div>

        <div className="card-surface p-6" data-testid="exam-recommendations">
          <h3 className="font-head text-[#F59E0B] mb-3 flex items-center gap-2"><Target size={18} /> Recommandations avant la rentrée</h3>
          <div className="space-y-2">
            {report.recommendations?.map((r, i) => (
              <div key={i} className="flex gap-2 text-sm text-[#F8FAFC]"><ArrowRight size={15} className="text-[#F59E0B] shrink-0 mt-0.5" /> {r}</div>
            ))}
          </div>
        </div>

        {report.by_domain?.length > 0 && (
          <div className="card-surface p-6">
            <h3 className="font-head text-[#F8FAFC] mb-4">Bilan par domaine</h3>
            <div className="space-y-3">
              {report.by_domain.map((d, i) => (
                <div key={i} className="flex items-start gap-3">
                  <span className={`text-xs font-mono px-2 py-0.5 rounded shrink-0 ${d.mastered ? "bg-[#10B981]/15 text-[#10B981]" : "bg-[#EF4444]/15 text-[#EF4444]"}`}>
                    {d.mastered ? "acquis" : "à revoir"}
                  </span>
                  <div>
                    <div className="text-sm text-[#F8FAFC]">{d.domain}</div>
                    <div className="text-xs text-[#94A3B8]">{d.comment}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <Button onClick={generate} className="bg-[#3B82F6] hover:bg-[#60A5FA] text-white" data-testid="new-exam-btn">
          <Sparkles size={16} className="mr-2" /> Nouvel examen blanc
        </Button>
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="max-w-2xl space-y-6">
        <div>
          <h1 className="text-4xl sm:text-5xl font-head font-light tracking-tight text-[#F8FAFC] flex items-center gap-3">
            <GraduationCap className="text-[#3B82F6]" size={38} strokeWidth={1.5} /> Examen blanc
          </h1>
          <p className="text-[#94A3B8] mt-2">Deux heures couvrant l'ensemble du programme, généré et corrigé par l'IA, avec rapport détaillé.</p>
        </div>
        <div className="card-surface p-8 text-center space-y-5">
          <Clock size={32} className="mx-auto text-[#3B82F6]" />
          <div className="text-[#94A3B8] text-sm space-y-1">
            <p>8 questions · QCM et démonstrations · noté sur 20</p>
            <p>Logique · Ensembles · Fonctions · Analyse · Algèbre linéaire</p>
          </div>
          <Button onClick={generate} disabled={loading} className="bg-[#3B82F6] hover:bg-[#60A5FA] text-white" data-testid="generate-exam-btn">
            {loading ? <><Loader2 size={16} className="mr-2 animate-spin" /> Préparation du sujet…</> : <><Sparkles size={16} className="mr-2" /> Générer l'examen blanc</>}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-3xl">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-head font-light text-[#F8FAFC]">{exam.title}</h1>
          <p className="text-[#94A3B8] text-sm flex items-center gap-2 mt-1"><Clock size={14} /> Durée conseillée : {exam.duration_minutes} min</p>
        </div>
      </div>

      <div className="space-y-6">
        {exam.questions.map((q, i) => (
          <motion.div key={q.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
            className="card-surface p-6 space-y-4" data-testid={`exam-q-${q.id}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#0B0F19] text-[#94A3B8]">{q.domain}</span>
              <span className="text-xs text-[#64748B]">{q.points} pts</span>
            </div>
            <p className="text-[#F8FAFC]">{i + 1}. {q.question}</p>
            {q.type === "qcm" && q.options ? (
              <div className="space-y-2">
                {q.options.map((opt, oi) => (
                  <button key={oi} onClick={() => setAnswers({ ...answers, [q.id]: String(oi) })}
                    data-testid={`exam-${q.id}-opt-${oi}`}
                    className={`w-full text-left p-3 rounded-md border text-sm transition-colors ${
                      answers[q.id] === String(oi) ? "border-[#3B82F6] bg-[#3B82F6]/10 text-[#F8FAFC]" : "border-white/10 text-[#94A3B8] hover:border-[#3B82F6]/50"
                    }`}>
                    {opt}
                  </button>
                ))}
              </div>
            ) : (
              <Textarea value={answers[q.id] || ""} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                data-testid={`exam-${q.id}-text`} placeholder="Rédigez votre réponse…"
                className="min-h-[120px] bg-[#0B0F19] border-white/10 font-mono text-sm focus:ring-2 focus:ring-blue-500" />
            )}
          </motion.div>
        ))}
      </div>

      <Button onClick={submit} disabled={submitting} className="bg-[#10B981] hover:bg-[#0EA372] text-white w-full sm:w-auto" data-testid="submit-exam-btn">
        {submitting ? <><Loader2 size={16} className="mr-2 animate-spin" /> Correction en cours…</> : <>Rendre la copie et obtenir le rapport</>}
      </Button>
    </div>
  );
}
