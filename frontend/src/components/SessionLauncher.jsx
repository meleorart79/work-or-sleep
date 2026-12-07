import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Clock, Loader2, Sparkles, Play } from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger,
} from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { api } from "../lib/api";
import { toast } from "sonner";

const OPTIONS = [
  { label: "30 min", value: 30 },
  { label: "45 min", value: 45 },
  { label: "60 min", value: 60 },
  { label: "90 min", value: 90 },
  { label: "2 h +", value: 120 },
];

export default function SessionLauncher({ trigger }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(null);
  const [custom, setCustom] = useState("");
  const nav = useNavigate();

  const start = async (minutes) => {
    if (!minutes || minutes < 10) return;
    setLoading(minutes);
    try {
      const session = await api.buildSession(minutes);
      setOpen(false);
      nav("/seance", { state: { session } });
    } catch {
      toast.error("Impossible de générer la séance");
    }
    setLoading(null);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="bg-[#131B2C] border-white/10 text-[#F8FAFC]" data-testid="session-dialog">
        <DialogHeader>
          <DialogTitle className="font-head text-2xl font-light flex items-center gap-2">
            <Clock size={22} className="text-[#3B82F6]" /> Combien de temps as-tu aujourd'hui ?
          </DialogTitle>
          <DialogDescription className="text-[#94A3B8]">
            Ton coach construit instantanément la meilleure séance possible selon ta progression, tes révisions et ton carnet d'erreurs.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
          {OPTIONS.map((o) => (
            <button key={o.value} onClick={() => start(o.value)} disabled={loading}
              data-testid={`duration-${o.value}`}
              className="card-surface p-4 text-center hover:border-[#3B82F6] hover:-translate-y-0.5 transition-all">
              {loading === o.value
                ? <Loader2 size={18} className="mx-auto animate-spin text-[#3B82F6]" />
                : <span className="font-head text-lg text-[#F8FAFC]">{o.label}</span>}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 pt-1">
          <Input type="number" min={10} max={300} value={custom} onChange={(e) => setCustom(e.target.value)}
            placeholder="Durée personnalisée (min)" data-testid="duration-custom-input"
            className="bg-[#0B0F19] border-white/10 focus:ring-2 focus:ring-blue-500" />
          <Button onClick={() => start(parseInt(custom, 10))} disabled={loading || !custom}
            data-testid="duration-custom-btn" className="bg-[#3B82F6] hover:bg-[#60A5FA] text-white shrink-0">
            <Sparkles size={15} className="mr-1" /> Générer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ContinueButton() {
  return (
    <SessionLauncher
      trigger={
        <button data-testid="continue-prep-btn"
          className="group flex items-center gap-3 px-6 py-4 rounded-lg bg-[#3B82F6] hover:bg-[#60A5FA] text-white font-head text-lg transition-colors shadow-[0_8px_32px_rgba(59,130,246,0.25)]">
          <Play size={20} fill="currentColor" className="group-hover:scale-110 transition-transform" />
          Continuer ma préparation
        </button>
      }
    />
  );
}
