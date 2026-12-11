import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Lightbulb, Send, CheckCircle2, AlertCircle, Loader2, Sparkles } from "lucide-react";
import { api } from "../lib/api";
import { Button } from "../components/ui/button";
import { Textarea } from "../components/ui/textarea";
import { aiErrorMessage } from "../lib/aiError";

const issueColor = {
  "hypothèse implicite": "#F59E0B",
  "raisonnement circulaire": "#A855F7",
  "erreur logique": "#EF4444",
  "saut de raisonnement": "#F59E0B",
  "rigueur": "#3B82F6",
};

export default function ProofEditor({ notionId, statement, hint }) {
  const [proof, setProof] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [revealed, setRevealed] = useState(0);
  const [showHint, setShowHint] = useState(false);

  const analyze = async () => {
    if (proof.trim().length < 10) return;
    setLoading(true);
    setResult(null);
    setRevealed(0);
    try {
      const r = await api.analyzeProof({ notion_id: notionId, statement, proof });
      setResult(r);
    } catch (e) {
        setResult({ error: true, message: aiErrorMessage(e) });
    }
    setLoading(false);
  };

  return (
    <div className="grid lg:grid-cols-2 gap-6 items-start" data-testid="proof-editor">
      {/* Éditeur */}
      <div className="card-surface p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm text-[#94A3B8]">
          <Sparkles size={16} className="text-[#A855F7]" /> Rédigez votre démonstration
        </div>
        <div className="p-4 rounded-md bg-[#0B0F19] border border-white/10 text-sm text-[#F8FAFC] font-mono leading-relaxed">
          {statement}
        </div>
        <Textarea
          data-testid="proof-input"
          value={proof}
          onChange={(e) => setProof(e.target.value)}
          placeholder="Soit... On suppose que... Par conséquent..."
          className="min-h-[200px] bg-[#0B0F19] border-white/10 font-mono text-sm resize-y focus:ring-2 focus:ring-blue-500"
        />
        <div className="flex items-center gap-3">
          <Button data-testid="analyze-proof-btn" onClick={analyze} disabled={loading || proof.trim().length < 10}
            className="bg-[#3B82F6] hover:bg-[#60A5FA] text-white">
            {loading ? <Loader2 size={16} className="mr-2 animate-spin" /> : <Send size={16} className="mr-2" />}
            {loading ? "Analyse en cours…" : "Soumettre au chargé de TD"}
          </Button>
          {hint && (
            <button data-testid="method-hint-btn" onClick={() => setShowHint((s) => !s)}
              className="text-sm text-[#94A3B8] hover:text-[#F59E0B] flex items-center gap-1.5 transition-colors">
              <Lightbulb size={15} /> Indice méthodo
            </button>
          )}
        </div>
        <AnimatePresence>
          {showHint && hint && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
              className="text-sm text-[#F59E0B] bg-[#F59E0B]/10 border border-[#F59E0B]/20 rounded-md p-3">
              {hint}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Panneau IA */}
      <div className="card-surface p-6 min-h-[300px]" data-testid="ai-feedback-panel">
        <div className="flex items-center gap-2 text-sm text-[#94A3B8] mb-4 pb-4 border-b border-white/10">
          <div className="w-6 h-6 rounded bg-[#A855F7]/20 flex items-center justify-center text-[#A855F7] font-head text-xs">TD</div>
          Retour du chargé de TD IA
        </div>

        {!result && !loading && <p className="text-sm text-[#64748B]">Le chargé de TD analysera vos hypothèses implicites, raisonnements circulaires et erreurs logiques, puis vous guidera par indices progressifs.</p>}
        {loading && <div className="flex items-center gap-2 text-[#94A3B8] text-sm"><Loader2 size={16} className="animate-spin" /> Lecture attentive de votre copie…</div>}

        {result?.error && <p className="text-sm text-[#EF4444]">{result.message}</p>}

        {result && !result.error && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#94A3B8]">Évaluation</span>
              <span className={`font-head text-2xl ${result.score >= 70 ? "text-[#10B981]" : result.score >= 40 ? "text-[#F59E0B]" : "text-[#EF4444]"}`}>{result.score}/100</span>
            </div>
            <p className="text-sm text-[#F8FAFC] italic">« {result.verdict} »</p>

            {result.strengths?.length > 0 && (
              <div>
                <div className="text-xs text-[#10B981] mb-2 flex items-center gap-1.5"><CheckCircle2 size={14} /> Points solides</div>
                <ul className="space-y-1">{result.strengths.map((s, i) => <li key={i} className="text-sm text-[#94A3B8]">• {s}</li>)}</ul>
              </div>
            )}

            {result.issues?.length > 0 && (
              <div>
                <div className="text-xs text-[#EF4444] mb-2 flex items-center gap-1.5"><AlertCircle size={14} /> À corriger</div>
                <div className="space-y-2">
                  {result.issues.map((iss, i) => (
                    <div key={i} className="text-sm p-3 rounded-md bg-[#0B0F19] border-l-2" style={{ borderColor: issueColor[iss.type] || "#94A3B8" }}>
                      <span className="font-mono text-xs uppercase tracking-wide" style={{ color: issueColor[iss.type] || "#94A3B8" }}>{iss.type}</span>
                      <p className="text-[#F8FAFC] mt-1">{iss.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.hints?.length > 0 && (
              <div>
                <div className="text-xs text-[#F59E0B] mb-2 flex items-center gap-1.5"><Lightbulb size={14} /> Indices progressifs</div>
                <div className="space-y-2">
                  {result.hints.slice(0, revealed).map((h, i) => (
                    <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                      className="text-sm text-[#F8FAFC] bg-[#F59E0B]/10 border border-[#F59E0B]/20 rounded-md p-3">
                      <span className="text-[#F59E0B] font-mono text-xs mr-2">#{i + 1}</span>{h}
                    </motion.div>
                  ))}
                  {revealed < result.hints.length && (
                    <button data-testid="reveal-hint-btn" onClick={() => setRevealed((r) => r + 1)}
                      className="text-sm text-[#F59E0B] hover:text-[#FBBF24] flex items-center gap-1.5 transition-colors">
                      <Lightbulb size={14} /> Révéler l'indice {revealed + 1} / {result.hints.length}
                    </button>
                  )}
                </div>
              </div>
            )}

            {result.next_step && (
              <div className="pt-3 border-t border-white/10">
                <div className="text-xs text-[#3B82F6] mb-1">Prochaine étape</div>
                <p className="text-sm text-[#94A3B8]">{result.next_step}</p>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}
