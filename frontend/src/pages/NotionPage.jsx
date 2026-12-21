import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Lightbulb, BookText, ListChecks, XOctagon, Eye, AlertTriangle,
  PencilRuler, PenLine, ScrollText, CheckSquare, FileText, Sparkles,
  ChevronLeft, Loader2, Plus, Repeat,
} from "lucide-react";
import { api } from "../lib/api";
import { Button } from "../components/ui/button";
import { toast } from "sonner";
import MathViz from "../components/MathViz";
import ProofEditor from "../components/ProofEditor";
import Quiz from "../components/Quiz";
import { aiErrorMessage } from "../lib/aiError";

const SECTIONS = [
  { key: "intro", label: "Introduction", icon: Lightbulb },
  { key: "definition", label: "Définition", icon: BookText },
  { key: "examples", label: "Exemples", icon: ListChecks },
  { key: "counterexamples", label: "Contre-exemples", icon: XOctagon },
  { key: "visualization", label: "Visualisation", icon: Eye },
  { key: "pitfalls", label: "Pièges fréquents", icon: AlertTriangle },
  { key: "guided_exercises", label: "Exercices guidés", icon: PencilRuler },
  { key: "autonomous_exercises", label: "Exercices autonomes", icon: PenLine },
  { key: "proof", label: "Démonstration", icon: ScrollText },
  { key: "quiz", label: "Quiz de validation", icon: CheckSquare },
  { key: "summary", label: "Résumé", icon: FileText },
];

function Card({ children, testid }) {
  return <div className="card-surface p-6 sm:p-8 space-y-4" data-testid={testid}>{children}</div>;
}

function GuidedExercise({ ex, idx }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-md bg-[#0B0F19] border border-white/10 p-4" data-testid={`guided-ex-${idx}`}>
      <p className="text-[#F8FAFC] mb-3">{ex.question}</p>
      <ol className="space-y-2 mb-3">
        {ex.steps.map((s, i) => (
          <li key={i} className="text-sm text-[#94A3B8] flex gap-2">
            <span className="text-[#3B82F6] font-mono">{i + 1}.</span> {s}
          </li>
        ))}
      </ol>
      <button onClick={() => setOpen((o) => !o)} className="text-sm text-[#10B981] hover:underline" data-testid={`guided-sol-${idx}`}>
        {open ? "Masquer" : "Voir"} la solution
      </button>
      {open && <p className="text-sm text-[#10B981] mt-2 font-mono">{ex.solution}</p>}
    </div>
  );
}

function AutoExercise({ ex, idx, notionId }) {
  const [open, setOpen] = useState(false);
  const addToNotebook = async () => {
    await api.addError({ notion_id: notionId, kind: "exercice", text: ex.question, source: "à refaire" });
    toast.success("Ajouté au carnet d'erreurs");
  };
  return (
    <div className="rounded-md bg-[#0B0F19] border border-white/10 p-4" data-testid={`auto-ex-${idx}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[#F8FAFC]">{ex.question}</p>
        <button onClick={addToNotebook} title="À refaire" className="text-[#94A3B8] hover:text-[#F59E0B] shrink-0" data-testid={`auto-ex-add-${idx}`}>
          <Plus size={16} />
        </button>
      </div>
      <button onClick={() => setOpen((o) => !o)} className="text-sm text-[#10B981] hover:underline mt-2">
        {open ? "Masquer" : "Afficher"} la réponse
      </button>
      {open && <p className="text-sm text-[#10B981] mt-2 font-mono">{ex.answer}</p>}
    </div>
  );
}

function Section({ sk, refs, setActive, children }) {
    const s = SECTIONS.find((x) => x.key === sk);
    return (
        <motion.section
            ref={(el) => (refs.current[sk] = el)}
            initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }}
            onViewportEnter={() => setActive(sk)}
            className="scroll-mt-24" data-testid={`section-${sk}`}
        >
            <div className="flex items-center gap-2 mb-4">
                <s.icon size={20} className="text-[#3B82F6]" strokeWidth={1.75} />
                <h2 className="text-2xl font-head font-medium text-[#F8FAFC]">{s.label}</h2>
            </div>
            {children}
        </motion.section>
    );
}

export default function NotionPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const [searchParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [active, setActive] = useState("intro");
  const refs = useRef({});

  const load = () => api.notion(id).then(setData);
  useEffect(() => { setData(null); load(); }, [id]);

  useEffect(() => {
    const focus = searchParams.get("focus");
    if (data && focus && refs.current[focus]) {
      setTimeout(() => {
        refs.current[focus]?.scrollIntoView({ behavior: "smooth", block: "start" });
        setActive(focus);
        api.completeSection({ notion_id: id, section: focus }).catch(() => {});
      }, 400);
    }
  }, [data, searchParams, id]);

  const generate = async () => {
    setGenerating(true);
    try {
      await api.generate(id);
      await load();
      toast.success("Contenu généré par l'IA");
    } catch (e) {
      toast.error(aiErrorMessage(e));
    }
    setGenerating(false);
  };

  const scrollTo = (key) => {
    refs.current[key]?.scrollIntoView({ behavior: "smooth", block: "start" });
    setActive(key);
    api.completeSection({ notion_id: id, section: key }).catch(() => {});
  };

  if (!data) return <div className="text-[#94A3B8] flex items-center gap-2"><Loader2 className="animate-spin" size={16} /> Chargement…</div>;

  const { meta, content } = data;

  if (data.needs_generation && !content) {
    return (
      <div className="max-w-2xl">
        <button onClick={() => nav("/parcours")} className="text-sm text-[#94A3B8] hover:text-[#F8FAFC] flex items-center gap-1 mb-6">
          <ChevronLeft size={16} /> Retour au parcours
        </button>
        <div className="card-surface p-10 text-center space-y-5">
          <Sparkles size={32} className="mx-auto text-[#A855F7]" />
          <h1 className="text-2xl font-head text-[#F8FAFC]">{meta.title}</h1>
          <p className="text-[#94A3B8]">Cette notion est générée à la demande par le professeur IA, en suivant la structure pédagogique complète.</p>
          <Button onClick={generate} disabled={generating} className="bg-[#3B82F6] hover:bg-[#60A5FA] text-white" data-testid="generate-notion-btn">
            {generating ? <><Loader2 size={16} className="mr-2 animate-spin" /> Génération…</> : <><Sparkles size={16} className="mr-2" /> Générer le cours</>}
          </Button>
        </div>
      </div>
    );
  }

  const available = SECTIONS.filter((s) => {
    const v = content[s.key];
    return v && !(Array.isArray(v) && v.length === 0);
  });

  return (
    <div className="flex gap-10">
      {/* Sommaire */}
      <aside className="hidden xl:block w-52 shrink-0 sticky top-24 self-start">
        <div className="text-xs uppercase tracking-wide text-[#64748B] mb-3">Sommaire</div>
        <nav className="space-y-0.5 border-l border-white/10">
          {available.map((s) => (
            <button key={s.key} onClick={() => scrollTo(s.key)} data-testid={`toc-${s.key}`}
              className={`block w-full text-left pl-4 py-1.5 text-sm -ml-px border-l transition-colors ${
                active === s.key ? "border-[#3B82F6] text-[#3B82F6]" : "border-transparent text-[#94A3B8] hover:text-[#F8FAFC]"
              }`}>
              {s.label}
            </button>
          ))}
        </nav>
      </aside>

      {/* Contenu */}
      <div className="flex-1 min-w-0 space-y-14">
        <div>
          <button onClick={() => nav("/parcours")} className="text-sm text-[#94A3B8] hover:text-[#F8FAFC] flex items-center gap-1 mb-4">
            <ChevronLeft size={16} /> {meta.week_title}
          </button>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#0B0F19] text-[#94A3B8]">{meta.domain}</span>
            <span className="text-xs text-[#64748B]">≈ {meta.duration} min</span>
            <span className="text-xs font-mono text-[#3B82F6]">Maîtrise {data.mastery}%</span>
            {data.generated && <span className="text-xs text-[#A855F7] flex items-center gap-1"><Sparkles size={11} /> IA</span>}
          </div>
          <h1 className="text-4xl sm:text-5xl font-head font-light tracking-tight text-[#F8FAFC] mt-3">{meta.title}</h1>
        </div>

        {content.intro && <Section sk="intro"><Card testid="card-intro"><p className="text-lg text-[#F8FAFC] leading-relaxed">{content.intro}</p></Card></Section>}

        {content.definition && (
          <Section sk="definition">
            <Card testid="card-definition">
              <p className="text-[#F8FAFC] leading-relaxed font-mono text-[15px]">{content.definition}</p>
            </Card>
          </Section>
        )}

        {content.examples?.length > 0 && (
          <Section sk="examples">
            <div className="space-y-3">
              {content.examples.map((e, i) => (
                <div key={i} className="card-surface p-4 flex gap-3">
                  <span className="text-[#10B981] font-mono text-sm shrink-0">Ex {i + 1}</span>
                  <p className="text-[#F8FAFC] font-mono text-sm leading-relaxed">{e}</p>
                </div>
              ))}
            </div>
          </Section>
        )}

        {content.counterexamples?.length > 0 && (
          <Section sk="counterexamples">
            <div className="space-y-3">
              {content.counterexamples.map((e, i) => (
                <div key={i} className="card-surface p-4 flex gap-3 border-l-2 border-l-[#EF4444]">
                  <XOctagon size={16} className="text-[#EF4444] shrink-0 mt-0.5" />
                  <p className="text-[#F8FAFC] font-mono text-sm leading-relaxed">{e}</p>
                </div>
              ))}
            </div>
          </Section>
        )}

        {content.visualization && content.visualization.type !== "none" && (
          <Section sk="visualization"><MathViz viz={content.visualization} /></Section>
        )}

        {content.pitfalls?.length > 0 && (
          <Section sk="pitfalls">
            <div className="space-y-3">
              {content.pitfalls.map((p, i) => (
                <div key={i} className="card-surface p-4 flex gap-3 border-l-2 border-l-[#F59E0B]">
                  <AlertTriangle size={16} className="text-[#F59E0B] shrink-0 mt-0.5" />
                  <p className="text-[#F8FAFC] text-sm leading-relaxed">{p}</p>
                </div>
              ))}
            </div>
          </Section>
        )}

        {content.guided_exercises?.length > 0 && (
          <Section sk="guided_exercises">
            <div className="space-y-4">
              {content.guided_exercises.map((ex, i) => <GuidedExercise key={i} ex={ex} idx={i} />)}
            </div>
          </Section>
        )}

        {content.autonomous_exercises?.length > 0 && (
          <Section sk="autonomous_exercises">
            <div className="space-y-4">
              {content.autonomous_exercises.map((ex, i) => <AutoExercise key={i} ex={ex} idx={i} notionId={id} />)}
            </div>
          </Section>
        )}

        {content.proof && (
          <Section sk="proof">
            <ProofEditor notionId={id} statement={content.proof.statement} hint={content.proof.hint} />
          </Section>
        )}

        {content.quiz?.length > 0 && (
          <Section sk="quiz">
            <Quiz notionId={id} questions={content.quiz} onDone={load} />
          </Section>
        )}

        {content.summary && (
          <Section sk="summary">
            <Card testid="card-summary">
              <p className="text-[#F8FAFC] leading-relaxed">{content.summary}</p>
              <div className="flex items-center gap-2 text-xs text-[#64748B] pt-3 border-t border-white/10">
                <Repeat size={13} /> Cette notion réapparaîtra automatiquement en révision espacée selon votre maîtrise.
              </div>
            </Card>
          </Section>
        )}
      </div>
    </div>
  );
}
