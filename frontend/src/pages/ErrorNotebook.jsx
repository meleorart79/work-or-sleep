import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { NotebookPen, Plus, Check, Trash2, Sparkles, RefreshCw, Brain } from "lucide-react";
import { api } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { toast } from "sonner";

const KIND = {
  confusion: { label: "Confusion", color: "#A855F7", icon: Brain },
  exercice: { label: "Exercice à refaire", color: "#F59E0B", icon: RefreshCw },
  ia: { label: "Commentaire IA", color: "#3B82F6", icon: Sparkles },
};

export default function ErrorNotebook() {
  const [items, setItems] = useState([]);
  const [text, setText] = useState("");
  const [kind, setKind] = useState("confusion");
  const [filter, setFilter] = useState("all");

  const load = () => api.errors().then(setItems);
  useEffect(() => { load(); }, []);

  const add = async () => {
    if (!text.trim()) return;
    await api.addError({ notion_id: "libre", kind, text, source: "manuel" });
    setText("");
    load();
    toast.success("Ajouté au carnet");
  };

  const toggle = async (id) => { await api.toggleError(id); load(); };
  const remove = async (id) => { await api.deleteError(id); load(); };

  const filtered = items.filter((i) => filter === "all" || i.kind === filter);
  const active = items.filter((i) => !i.resolved).length;

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-4xl sm:text-5xl font-head font-light tracking-tight text-[#F8FAFC] flex items-center gap-3">
          <NotebookPen className="text-[#3B82F6]" size={36} strokeWidth={1.5} /> Carnet d'erreurs
        </h1>
        <p className="text-[#94A3B8] mt-2">Vos confusions, exercices à refaire et remarques du chargé de TD IA. {active} en cours.</p>
      </div>

      {/* Ajout */}
      <div className="card-surface p-5 space-y-3" data-testid="add-error-form">
        <div className="flex gap-3 flex-col sm:flex-row">
          <Select value={kind} onValueChange={setKind}>
            <SelectTrigger className="w-full sm:w-52 bg-[#0B0F19] border-white/10" data-testid="error-kind-select"><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.entries(KIND).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Input data-testid="error-text-input" value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
            placeholder="Ex : je confonds injection et surjection…"
            className="flex-1 bg-[#0B0F19] border-white/10 focus:ring-2 focus:ring-blue-500" />
          <Button onClick={add} data-testid="add-error-btn" className="bg-[#3B82F6] hover:bg-[#60A5FA] text-white">
            <Plus size={16} className="mr-1" /> Ajouter
          </Button>
        </div>
      </div>

      {/* Filtres */}
      <div className="flex gap-2 flex-wrap">
        {["all", ...Object.keys(KIND)].map((f) => (
          <button key={f} onClick={() => setFilter(f)} data-testid={`filter-${f}`}
            className={`text-sm px-3 py-1.5 rounded-md border transition-colors ${
              filter === f ? "border-[#3B82F6] text-[#3B82F6] bg-[#3B82F6]/10" : "border-white/10 text-[#94A3B8] hover:text-[#F8FAFC]"
            }`}>
            {f === "all" ? "Tout" : KIND[f].label}
          </button>
        ))}
      </div>

      {/* Liste */}
      <div className="space-y-3">
        {filtered.length === 0 && <p className="text-[#64748B] text-sm">Aucune entrée. Ajoutez vos points de confusion pour les retravailler.</p>}
        {filtered.map((it, i) => {
          const meta = KIND[it.kind] || KIND.confusion;
          return (
            <motion.div key={it.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
              className={`card-surface p-4 flex items-start gap-3 ${it.resolved ? "opacity-50" : ""}`} data-testid={`error-item-${it.id}`}>
              <button onClick={() => toggle(it.id)} data-testid={`toggle-error-${it.id}`}
                className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                  it.resolved ? "bg-[#10B981] border-[#10B981]" : "border-white/20 hover:border-[#10B981]"
                }`}>
                {it.resolved && <Check size={13} className="text-white" />}
              </button>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <meta.icon size={13} style={{ color: meta.color }} />
                  <span className="text-xs font-mono" style={{ color: meta.color }}>{meta.label}</span>
                  {it.source && it.source !== "manuel" && <span className="text-xs text-[#64748B]">· {it.source}</span>}
                </div>
                <p className={`text-sm text-[#F8FAFC] ${it.resolved ? "line-through" : ""}`}>{it.text}</p>
              </div>
              <button onClick={() => remove(it.id)} data-testid={`delete-error-${it.id}`} className="text-[#64748B] hover:text-[#EF4444] shrink-0">
                <Trash2 size={15} />
              </button>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
