import React from "react";
import { Play, Pause, SkipBack, SkipForward, Volume2, Music2 } from "lucide-react";
import { usePlayer } from "../contexts/PlayerContext";
import { Slider } from "./ui/slider";

function fmt(s) {
  if (!s || isNaN(s)) return "0:00";
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, "0")}`;
}

export default function MusicBar() {
  const player = usePlayer();
  if (!player || !player.current) return null;
  const { current, isPlaying, progress, duration, volume, toggle, next, prev, seek, setVolume } = player;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 glass px-4 py-3" data-testid="music-bar"
      style={{ borderTop: "1px solid rgba(255,255,255,0.1)" }}>
      <div className="max-w-6xl mx-auto flex items-center gap-4">
        {/* Track info */}
        <div className="flex items-center gap-3 min-w-0 w-56 shrink-0">
          {current.thumbnail
            ? <img src={current.thumbnail} alt="" className="w-11 h-11 rounded object-cover" />
            : <div className="w-11 h-11 rounded bg-[#1E293B] flex items-center justify-center"><Music2 size={18} className="text-[#94A3B8]" /></div>}
          <div className="min-w-0">
            <div className="text-sm text-[#F8FAFC] truncate" data-testid="music-title">{current.title}</div>
            <div className="text-xs text-[#94A3B8] truncate">{current.artist}</div>
          </div>
        </div>

        {/* Controls + progress */}
        <div className="flex-1 flex flex-col gap-1.5 min-w-0">
          <div className="flex items-center justify-center gap-4">
            <button onClick={prev} data-testid="music-prev" className="text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"><SkipBack size={18} /></button>
            <button onClick={toggle} data-testid="music-toggle"
              className="w-9 h-9 rounded-full bg-[#F8FAFC] text-[#0B0F19] flex items-center justify-center hover:scale-105 transition-transform">
              {isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-0.5" />}
            </button>
            <button onClick={next} data-testid="music-next" className="text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"><SkipForward size={18} /></button>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-[#94A3B8] w-8 text-right">{fmt(progress)}</span>
            <Slider value={[progress]} min={0} max={duration || 1} step={1}
              onValueChange={(v) => seek(v[0])} className="flex-1" data-testid="music-seek" />
            <span className="text-[10px] font-mono text-[#94A3B8] w-8">{fmt(duration)}</span>
          </div>
        </div>

        {/* Volume */}
        <div className="hidden sm:flex items-center gap-2 w-32 shrink-0">
          <Volume2 size={16} className="text-[#94A3B8]" />
          <Slider value={[volume]} min={0} max={100} step={1} onValueChange={(v) => setVolume(v[0])} data-testid="music-volume" />
        </div>
      </div>
    </div>
  );
}
