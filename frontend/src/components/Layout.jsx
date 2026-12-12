import React, { useEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { LayoutDashboard, BookOpen, NotebookPen, GraduationCap, ChevronRight, CalendarDays, Settings, Timer } from "lucide-react";
import { api } from "../lib/api";
import PomodoroPill from "./PomodoroPill";
import NotifyToggle from "./NotifyToggle";
import useReminders from "../hooks/useReminders";

const nav = [
  { to: "/", label: "Tableau de bord", icon: LayoutDashboard, end: true },
  { to: "/parcours", label: "Parcours", icon: BookOpen },
  { to: "/calendrier", label: "Calendrier", icon: CalendarDays },
  { to: "/pomodoro", label: "Pomodoro", icon: Timer },
  { to: "/carnet", label: "Carnet d'erreurs", icon: NotebookPen },
  { to: "/examen", label: "Examen blanc", icon: GraduationCap },
  { to: "/reglages", label: "Réglages", icon: Settings },
];

export default function Layout({ children }) {
  const location = useLocation();
  const lastPing = useRef(Date.now());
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
              <div className="font-head font-semibold text-[#F8FAFC] leading-tight">Work or Sleep</div>
              <div className="text-xs text-[#94A3B8] font-mono">Assistant d'études</div>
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
            <span className="font-head text-[#F8FAFC]">Work or Sleep</span>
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
       <main className="p-6 lg:p-10 max-w-6xl">{children}</main>
      </div>
    </div>
  );
}
