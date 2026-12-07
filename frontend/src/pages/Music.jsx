import React, { useState } from "react";
import { motion } from "framer-motion";
import { Search, Play, Loader2, Music2, ListMusic } from "lucide-react";
import { api } from "../lib/api";
import { usePlayer } from "../contexts/PlayerContext";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { toast } from "sonner";

const SUGGESTIONS = ["lofi study", "concentration deep focus", "classical study", "piano relaxant", "jazz café"];

export default function Music() {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("video");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const player = usePlayer();

  const search = async (query) => {
    const term = query ?? q;
    if (!term.trim()) return;
    setLoading(true);
    try {
      const d = await api.musicSearch(term, kind);
      setResults(d.results.filter((r) => r.videoId));
      if (d.results.length === 0) toast.info("Aucun résultat");
    } catch {
      toast.error("Recherche impossible (quota ou clé YouTube)");
    }
    setLoading(false);
  };

  const playAll = (start) => {
    const list = results.filter((r) => r.videoId);
    player.playTrack(list[start], list);
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-4xl sm:text-5xl font-head font-light tracking-tight text-[#F8FAFC] flex items-center gap-3">
          <Music2 className="text-[#3B82F6]" size={36} strokeWidth={1.5} /> Musique
        </h1>
        <p className="text-[#94A3B8] mt-2">Une ambiance sonore pour rester concentré. Le lecteur reste actif dans toute l'application.</p>
      </div>

      <div className="card-surface p-5 space-y-4" data-testid="music-search-form">
        <div className="flex gap-3 flex-col sm:flex-row">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && search()}
              placeholder="Rechercher un morceau, un artiste, une playlist…" data-testid="music-search-input"
              className="pl-9 bg-[#0B0F19] border-white/10 focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="flex gap-2">
            <Button variant={kind === "video" ? "default" : "outline"} onClick={() => setKind("video")}
              data-testid="music-kind-video" className={kind === "video" ? "bg-[#3B82F6] text-white" : "border-white/10 text-[#94A3B8]"}>
              <Music2 size={15} className="mr-1" /> Morceaux
            </Button>
            <Button variant={kind === "playlist" ? "default" : "outline"} onClick={() => setKind("playlist")}
              data-testid="music-kind-playlist" className={kind === "playlist" ? "bg-[#3B82F6] text-white" : "border-white/10 text-[#94A3B8]"}>
              <ListMusic size={15} className="mr-1" /> Playlists
            </Button>
            <Button onClick={() => search()} disabled={loading} data-testid="music-search-btn" className="bg-[#3B82F6] hover:bg-[#60A5FA] text-white">
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
            </Button>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          {SUGGESTIONS.map((s) => (
            <button key={s} onClick={() => { setQ(s); setKind("video"); search(s); }}
              className="text-xs px-3 py-1 rounded-full border border-white/10 text-[#94A3B8] hover:text-[#F8FAFC] hover:border-[#3B82F6]/50 transition-colors">
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {results.map((r, i) => {
          const active = player.current?.videoId === r.videoId;
          return (
            <motion.button key={r.videoId + i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.02 }}
              onClick={() => playAll(i)} data-testid={`music-result-${i}`}
              className={`w-full card-surface p-3 flex items-center gap-3 text-left group ${active ? "border-[#3B82F6]" : ""}`}>
              <div className="relative shrink-0">
                <img src={r.thumbnail} alt="" className="w-14 h-14 rounded object-cover" />
                <div className="absolute inset-0 rounded bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                  <Play size={18} className="text-white" fill="currentColor" />
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <div className={`text-sm truncate ${active ? "text-[#3B82F6]" : "text-[#F8FAFC]"}`}>{r.title}</div>
                <div className="text-xs text-[#94A3B8] truncate">{r.artist}</div>
              </div>
              {active && player.isPlaying && (
                <div className="flex items-end gap-0.5 h-4 mr-2">
                  {[0, 1, 2].map((b) => <span key={b} className="w-1 bg-[#3B82F6] animate-pulse" style={{ height: `${8 + b * 3}px`, animationDelay: `${b * 0.15}s` }} />)}
                </div>
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
