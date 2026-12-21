import React, { useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, XCircle, RotateCcw } from "lucide-react";
import { api } from "../lib/api";
import { Button } from "../components/ui/button";
import { toast } from "sonner";

export default function Quiz({ notionId, questions, onDone }) {
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState(null);
  const [answered, setAnswered] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [mastery, setMastery] = useState(null);
  const [results, setResults] = useState([]);

  const q = questions[idx];

  const choose = (i) => {
      if (answered) return;
      const ok = i === q.correct;
      setSelected(i); setAnswered(true);
      if (ok) setCorrectCount((c) => c + 1);
      setResults((r) => [...r, { item_id: `${notionId}:q${idx}`, correct: ok, selected: i, hints_used: 0 }]);
  };

  const next = async () => {
    if (idx + 1 < questions.length) {
      setIdx(idx + 1); setSelected(null); setAnswered(false);
    } else {
      const finalCorrect = correctCount;
      const r = await api.submitQuiz({ notion_id: notionId, correct: finalCorrect, total: questions.length, answers: results });
      await Promise.all(results.map((res, k) => res.correct ? null : api.addError({
          notion_id: notionId, kind: "confusion", source: "quiz",
          text: `Quiz : ${questions[k].question} (bonne réponse : ${questions[k].options[questions[k].correct]})`,
      }).catch(() => { })));
      setMastery(r);
      setFinished(true);
      onDone && onDone(r);
      // enregistrer les erreurs dans le carnet
      if (finalCorrect < questions.length) {
        toast.info(`Maîtrise mise à jour : ${r.mastery}% · prochaine révision dans ${r.next_review_days} j`);
      } else {
        toast.success(`Parfait ! Maîtrise : ${r.mastery}%`);
      }
    }
  };

  const restart = () => {
      setIdx(0); setSelected(null); setAnswered(false); setCorrectCount(0); setFinished(false); setMastery(null); setResults([]);
  };

  if (finished) {
    return (
      <div className="card-surface p-8 text-center space-y-4" data-testid="quiz-result">
        <div className="text-5xl font-head font-light text-[#3B82F6]">{correctCount}/{questions.length}</div>
        <p className="text-[#94A3B8]">Maîtrise mise à jour : <span className="text-[#F8FAFC] font-mono">{mastery?.mastery}%</span></p>
        <p className="text-sm text-[#64748B]">Prochaine révision espacée dans {mastery?.next_review_days} jour(s).</p>
        <Button data-testid="quiz-restart-btn" onClick={restart} variant="outline" className="border-white/10 text-[#94A3B8]">
          <RotateCcw size={15} className="mr-2" /> Recommencer
        </Button>
      </div>
    );
  }

  return (
    <div className="card-surface p-6 space-y-5" data-testid="quiz">
      <div className="flex items-center justify-between text-sm text-[#94A3B8]">
        <span>Question {idx + 1} / {questions.length}</span>
        <div className="flex gap-1">
          {questions.map((_, i) => (
            <div key={i} className={`w-6 h-1 rounded-full ${i < idx ? "bg-[#10B981]" : i === idx ? "bg-[#3B82F6]" : "bg-[#0B0F19]"}`} />
          ))}
        </div>
      </div>
      <h4 className="text-lg text-[#F8FAFC]">{q.question}</h4>
      <div className="space-y-2">
        {q.options.map((opt, i) => {
          const isCorrect = i === q.correct;
          const isSel = i === selected;
          let cls = "border-white/10 hover:border-[#3B82F6]/50";
          if (answered && isCorrect) cls = "border-[#10B981] bg-[#10B981]/10";
          else if (answered && isSel && !isCorrect) cls = "border-[#EF4444] bg-[#EF4444]/10";
          return (
            <button key={i} onClick={() => choose(i)} data-testid={`quiz-option-${i}`}
              className={`w-full text-left p-3 rounded-md border text-sm text-[#F8FAFC] flex items-center justify-between transition-colors ${cls}`}>
              {opt}
              {answered && isCorrect && <CheckCircle2 size={16} className="text-[#10B981]" />}
              {answered && isSel && !isCorrect && <XCircle size={16} className="text-[#EF4444]" />}
            </button>
          );
        })}
      </div>
      {answered && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="text-sm text-[#94A3B8] bg-[#0B0F19] rounded-md p-3 border border-white/10">
          {q.explanation}
        </motion.div>
      )}
      {answered && (
        <Button data-testid="quiz-next-btn" onClick={next} className="bg-[#3B82F6] hover:bg-[#60A5FA] text-white">
          {idx + 1 < questions.length ? "Question suivante" : "Terminer le quiz"}
        </Button>
      )}
    </div>
  );
}
