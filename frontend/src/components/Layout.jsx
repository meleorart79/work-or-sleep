import React, { useEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { LayoutDashboard, BookOpen, NotebookPen, GraduationCap, ChevronRight, CalendarDays, Music2, Timer } from "lucide-react";
import { api } from "../lib/api";
import { usePlayer } from "../contexts/PlayerContext";
import PomodoroPill from "./PomodoroPill";
import MusicBar from "./MusicBar";
import NotifyToggle from "./NotifyToggle";
import useReminders from "../hooks/useReminders";

const nav = [
  { to: "/", label: "Tableau de bord", icon: LayoutDashboard, end: true },
  { to: "/parcours", label: "Parcours", icon: BookOpen },
  { to: "/calendrier", label: "Calendrier", icon: CalendarDays },
  { to: "/musique", label: "Musique", icon: Music2 },
  { to: "/pomodoro", label: "Pomodoro", icon: Timer },
  { to: "/carnet", label: "Carnet d'erreurs", icon: NotebookPen },
  { to: "/examen", label: "Examen blanc", icon: GraduationCap },
];

export default function Layout({ children }) {
  const location = useLocation();
  const lastPing = useRef(Date.now());
  const player = usePlayer();
  const hasMusic = player && player.current;
  useReminders();

  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        const elapsed = Math.round((Date.now() - lastPing.current) / 1000);
        if (elapsed >= 30) {
          api.studyPing(elapsed).catch(() => {});
          lastPing.current = Date.now();
        }
      }
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-white/10 bg-[#0B0F19] sticky top-0 h-screen">
        <div className="px-6 py-6 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-md bg-[#3B82F6] flex items-center justify-center font-head font-semibold text-white">π</div>
            <div>
              <div className="font-head font-semibold text-[#F8FAFC] leading-tight">Prépa Maths</div>
              <div className="text-xs text-[#94A3B8] font-mono">L1 · Sorbonne</div>
            </div>
          </div>
        </div>
        <nav className="flex-1 px-3 py-6 space-y-1">
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              data-testid={`nav-${n.label.replace(/\s+/g, "-").toLowerCase()}`}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors ${
                  isActive ? "bg-[#1E293B] text-[#F8FAFC]" : "text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#131B2C]"
                }`
              }
            >
              <n.icon size={18} strokeWidth={1.75} />
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="px-6 py-5 border-t border-white/10 text-xs text-[#94A3B8]">
          Compréhension profonde<br />plutôt que mémorisation.
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0">
        <header className="glass sticky top-0 z-30 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-[#94A3B8]">
            <span className="font-head text-[#F8FAFC]">Prépa Maths L1</span>
            <ChevronRight size={14} />
            <span className="capitalize">{location.pathname === "/" ? "Tableau de bord" : location.pathname.split("/")[1]}</span>
          </div>
          <div className="flex items-center gap-3">
            <NotifyToggle />
            <PomodoroPill />
            <div className="md:hidden flex gap-3">
              {nav.map((n) => (
                <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => isActive ? "text-[#3B82F6]" : "text-[#94A3B8]"}>
                  <n.icon size={20} />
                </NavLink>
              ))}
            </div>
          </div>
        </header>
        <main className={`p-6 lg:p-10 max-w-6xl ${hasMusic ? "pb-32" : ""}`}>{children}</main>
      </div>
      <MusicBar />
    </div>
  );
}
