import { useEffect } from "react";
import { format, addDays } from "date-fns";
import { api } from "../lib/api";
import { notify, notifyPermission } from "../lib/notify";

const FIRED_KEY = "firedReminders";
const RECAP_KEY = "lastRecapNotify";

function loadFired() {
  try { return new Set(JSON.parse(localStorage.getItem(FIRED_KEY) || "[]")); } catch { return new Set(); }
}
function saveFired(set) {
  localStorage.setItem(FIRED_KEY, JSON.stringify([...set].slice(-200)));
}

// Vérifie les rappels d'événements et déclenche des notifications système
export default function useReminders() {
  useEffect(() => {
    let stopped = false;

    const checkEvents = async () => {
      if (notifyPermission() !== "granted" || stopped) return;
      const now = new Date();
      const today = format(now, "yyyy-MM-dd");
      const tomorrow = format(addDays(now, 1), "yyyy-MM-dd");
      let events = [];
      try { events = await api.events(today, tomorrow); } catch { return; }
      const fired = loadFired();
      events.forEach((ev) => {
        (ev.reminders || []).forEach((r) => {
          const offset = r.offset_min || 0;
          const evTime = new Date(`${ev.date}T${(ev.start || "09:00")}:00`);
          if (isNaN(evTime)) return;
          const remindAt = new Date(evTime.getTime() - offset * 60000);
          const key = `${ev.id}-${offset}`;
          if (!fired.has(key) && now >= remindAt && now.getTime() < evTime.getTime() + 60000) {
            notify(`Rappel : ${ev.title}`, offset > 0 ? `Commence à ${ev.start} (dans ~${offset} min)` : `C'est l'heure : ${ev.start}`, { tag: key });
            fired.add(key);
            saveFired(fired);
          }
        });
      });
    };

    const checkRecap = async () => {
      if (notifyPermission() !== "granted") return;
      const last = localStorage.getItem(RECAP_KEY);
      const now = Date.now();
      if (last && now - Number(last) < 7 * 864e5) return;
      try {
        const r = await api.recap();
        notify("Récapitulatif hebdomadaire 📊",
          `${r.study_minutes} min étudiées · ${r.notions_mastered} notion(s) maîtrisée(s) · série de ${r.streak} j.`,
          { tag: "weekly-recap" });
        localStorage.setItem(RECAP_KEY, String(now));
      } catch { /* ignore */ }
    };

    checkEvents();
    checkRecap();
    const t = setInterval(checkEvents, 30000);
    return () => { stopped = true; clearInterval(t); };
  }, []);
}
