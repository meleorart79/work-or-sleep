import React, { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, eachHourOfInterval,
  format, addMonths, addDays, isSameDay, isSameMonth, parseISO, isToday,
} from "date-fns";
import { fr } from "date-fns/locale";
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Trash2, Clock, Bell } from "lucide-react";
import { api } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "../components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { toast } from "sonner";

const CATEGORIES = {
  etude: { label: "Étude", color: "#3B82F6" },
  revision: { label: "Révision", color: "#10B981" },
  examen: { label: "Examen", color: "#EF4444" },
  pause: { label: "Pause", color: "#A855F7" },
  perso: { label: "Perso", color: "#F59E0B" },
};

const VIEWS = [{ k: "month", l: "Mois" }, { k: "week", l: "Semaine" }, { k: "day", l: "Jour" }];

const emptyEvent = (date) => ({
  title: "", description: "", date: format(date, "yyyy-MM-dd"),
  start: "09:00", end: "10:00", category: "etude", color: CATEGORIES.etude.color, reminders: [],
});

export default function Calendar() {
  const [cursor, setCursor] = useState(new Date());
  const [view, setView] = useState("month");
  const [events, setEvents] = useState([]);
  const [dialog, setDialog] = useState(null); // event being created/edited

  const load = () => api.events().then(setEvents);
  useEffect(() => { load(); }, []);

  const eventsByDay = useMemo(() => {
    const map = {};
    events.forEach((e) => { (map[e.date] = map[e.date] || []).push(e); });
    Object.values(map).forEach((list) => list.sort((a, b) => a.start.localeCompare(b.start)));
    return map;
  }, [events]);

  const move = (dir) => {
    if (view === "month") setCursor(addMonths(cursor, dir));
    else if (view === "week") setCursor(addDays(cursor, dir * 7));
    else setCursor(addDays(cursor, dir));
  };

  const openNew = (date) => setDialog(emptyEvent(date || cursor));
  const openEdit = (ev) => setDialog({ ...ev });

  const save = async () => {
    if (!dialog.title.trim()) { toast.error("Titre requis"); return; }
    const payload = { ...dialog, color: CATEGORIES[dialog.category]?.color || dialog.color };
    if (dialog.id) await api.updateEvent(dialog.id, payload);
    else await api.createEvent(payload);
    setDialog(null);
    load();
    toast.success("Événement enregistré");
  };

  const remove = async () => {
    if (dialog.id) { await api.deleteEvent(dialog.id); toast.success("Supprimé"); }
    setDialog(null);
    load();
  };

  const title = view === "month"
    ? format(cursor, "MMMM yyyy", { locale: fr })
    : view === "week"
      ? `Semaine du ${format(startOfWeek(cursor, { weekStartsOn: 1 }), "d MMM", { locale: fr })}`
      : format(cursor, "EEEE d MMMM yyyy", { locale: fr });

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-4xl sm:text-5xl font-head font-light tracking-tight text-[#F8FAFC] flex items-center gap-3">
            <CalendarDays className="text-[#3B82F6]" size={36} strokeWidth={1.5} /> Calendrier
          </h1>
          <p className="text-[#94A3B8] mt-2">Planifie tes séances, révisions et examens.</p>
        </div>
        <Button onClick={() => openNew()} className="bg-[#3B82F6] hover:bg-[#60A5FA] text-white" data-testid="new-event-btn">
          <Plus size={16} className="mr-1" /> Nouvel événement
        </Button>
      </div>

      {/* Barre de navigation */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => move(-1)} className="border-white/10 text-[#94A3B8]" data-testid="cal-prev"><ChevronLeft size={16} /></Button>
          <Button variant="outline" size="icon" onClick={() => move(1)} className="border-white/10 text-[#94A3B8]" data-testid="cal-next"><ChevronRight size={16} /></Button>
          <Button variant="outline" onClick={() => setCursor(new Date())} className="border-white/10 text-[#94A3B8]" data-testid="cal-today">Aujourd'hui</Button>
          <span className="font-head text-lg text-[#F8FAFC] capitalize ml-2">{title}</span>
        </div>
        <div className="flex gap-1 p-1 rounded-md bg-[#0B0F19] border border-white/10">
          {VIEWS.map((v) => (
            <button key={v.k} onClick={() => setView(v.k)} data-testid={`cal-view-${v.k}`}
              className={`text-sm px-3 py-1.5 rounded transition-colors ${view === v.k ? "bg-[#3B82F6] text-white" : "text-[#94A3B8] hover:text-[#F8FAFC]"}`}>
              {v.l}
            </button>
          ))}
        </div>
      </div>

      {view === "month" && <MonthView cursor={cursor} eventsByDay={eventsByDay} onDay={openNew} onEvent={openEdit} />}
      {view === "week" && <WeekView cursor={cursor} eventsByDay={eventsByDay} onDay={openNew} onEvent={openEdit} />}
      {view === "day" && <DayView cursor={cursor} events={eventsByDay[format(cursor, "yyyy-MM-dd")] || []} onNew={() => openNew(cursor)} onEvent={openEdit} />}

      <EventDialog dialog={dialog} setDialog={setDialog} save={save} remove={remove} />
    </div>
  );
}

function EventChip({ ev, onClick }) {
  return (
    <button onClick={(e) => { e.stopPropagation(); onClick(ev); }} data-testid={`event-chip-${ev.id}`}
      className="w-full text-left text-xs px-1.5 py-0.5 rounded truncate hover:opacity-80 transition-opacity"
      style={{ background: `${ev.color}22`, color: ev.color, borderLeft: `2px solid ${ev.color}` }}>
      <span className="font-mono">{ev.start}</span> {ev.title}
    </button>
  );
}

function MonthView({ cursor, eventsByDay, onDay, onEvent }) {
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 }),
  });
  const dow = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
  return (
    <div className="card-surface overflow-hidden" data-testid="month-view">
      <div className="grid grid-cols-7 border-b border-white/10">
        {dow.map((d) => <div key={d} className="p-2 text-center text-xs text-[#94A3B8] uppercase tracking-wide">{d}</div>)}
      </div>
      <div className="grid grid-cols-7">
        {days.map((day) => {
          const key = format(day, "yyyy-MM-dd");
          const list = eventsByDay[key] || [];
          return (
            <div key={key} onClick={() => onDay(day)} role="button" tabIndex={0} data-testid={`day-cell-${key}`}
              className={`min-h-[96px] p-1.5 border-b border-r border-white/5 text-left align-top hover:bg-[#1E293B]/40 transition-colors cursor-pointer ${!isSameMonth(day, cursor) ? "opacity-40" : ""}`}>
              <div className={`text-xs mb-1 font-mono w-6 h-6 flex items-center justify-center rounded-full ${isToday(day) ? "bg-[#3B82F6] text-white" : "text-[#94A3B8]"}`}>{format(day, "d")}</div>
              <div className="space-y-0.5">
                {list.slice(0, 3).map((ev) => <EventChip key={ev.id} ev={ev} onClick={onEvent} />)}
                {list.length > 3 && <div className="text-[10px] text-[#94A3B8] pl-1">+{list.length - 3}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WeekView({ cursor, eventsByDay, onDay, onEvent }) {
  const days = eachDayOfInterval({ start: startOfWeek(cursor, { weekStartsOn: 1 }), end: endOfWeek(cursor, { weekStartsOn: 1 }) });
  return (
    <div className="grid grid-cols-1 sm:grid-cols-7 gap-3" data-testid="week-view">
      {days.map((day) => {
        const key = format(day, "yyyy-MM-dd");
        const list = eventsByDay[key] || [];
        return (
          <div key={key} onClick={() => onDay(day)} role="button" tabIndex={0}
            className="card-surface p-3 min-h-[160px] text-left hover:border-[#3B82F6]/40 transition-colors cursor-pointer">
            <div className={`text-sm mb-2 ${isToday(day) ? "text-[#3B82F6]" : "text-[#F8FAFC]"}`}>
              <span className="capitalize">{format(day, "EEE", { locale: fr })}</span> <span className="font-mono">{format(day, "d")}</span>
            </div>
            <div className="space-y-1">{list.map((ev) => <EventChip key={ev.id} ev={ev} onClick={onEvent} />)}</div>
          </div>
        );
      })}
    </div>
  );
}

function DayView({ cursor, events, onNew, onEvent }) {
  const hours = eachHourOfInterval({ start: new Date(cursor).setHours(6, 0, 0, 0), end: new Date(cursor).setHours(23, 0, 0, 0) });
  return (
    <div className="card-surface p-4" data-testid="day-view">
      <div className="space-y-1">
        {hours.map((h) => {
          const hh = format(h, "HH:mm");
          const list = events.filter((e) => e.start.slice(0, 2) === format(h, "HH"));
          return (
            <div key={hh} className="flex gap-3 border-b border-white/5 py-1.5 min-h-[44px]">
              <div className="w-14 text-xs font-mono text-[#94A3B8] pt-1 shrink-0">{hh}</div>
              <div className="flex-1 space-y-1">
                {list.map((ev) => (
                  <button key={ev.id} onClick={() => onEvent(ev)} data-testid={`event-chip-${ev.id}`}
                    className="w-full text-left p-2 rounded" style={{ background: `${ev.color}22`, borderLeft: `3px solid ${ev.color}` }}>
                    <div className="text-sm text-[#F8FAFC]">{ev.title}</div>
                    <div className="text-xs text-[#94A3B8] font-mono">{ev.start} – {ev.end}</div>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function EventDialog({ dialog, setDialog, save, remove }) {
  if (!dialog) return null;
  const upd = (k, v) => setDialog({ ...dialog, [k]: v });
  return (
    <Dialog open={!!dialog} onOpenChange={(o) => !o && setDialog(null)}>
      <DialogContent className="bg-[#131B2C] border-white/10 text-[#F8FAFC]" data-testid="event-dialog">
        <DialogHeader><DialogTitle className="font-head font-light text-2xl">{dialog.id ? "Modifier" : "Nouvel"} événement</DialogTitle>
          <DialogDescription className="text-[#94A3B8]">Renseigne les détails de ton événement.</DialogDescription></DialogHeader>
        <div className="space-y-4 py-2">
          <Input value={dialog.title} onChange={(e) => upd("title", e.target.value)} placeholder="Titre"
            data-testid="event-title-input" className="bg-[#0B0F19] border-white/10 focus:ring-2 focus:ring-blue-500" />
          <Textarea value={dialog.description} onChange={(e) => upd("description", e.target.value)} placeholder="Description (optionnelle)"
            data-testid="event-desc-input" className="bg-[#0B0F19] border-white/10 min-h-[70px] focus:ring-2 focus:ring-blue-500" />
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-[#94A3B8] mb-1 block">Date</label>
              <Input type="date" value={dialog.date} onChange={(e) => upd("date", e.target.value)} data-testid="event-date-input" className="bg-[#0B0F19] border-white/10" />
            </div>
            <div>
              <label className="text-xs text-[#94A3B8] mb-1 block">Début</label>
              <Input type="time" value={dialog.start} onChange={(e) => upd("start", e.target.value)} data-testid="event-start-input" className="bg-[#0B0F19] border-white/10" />
            </div>
            <div>
              <label className="text-xs text-[#94A3B8] mb-1 block">Fin</label>
              <Input type="time" value={dialog.end} onChange={(e) => upd("end", e.target.value)} data-testid="event-end-input" className="bg-[#0B0F19] border-white/10" />
            </div>
          </div>
          <div>
            <label className="text-xs text-[#94A3B8] mb-1 block">Catégorie</label>
            <Select value={dialog.category} onValueChange={(v) => upd("category", v)}>
              <SelectTrigger className="bg-[#0B0F19] border-white/10" data-testid="event-category-select"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(CATEGORIES).map(([k, v]) => (
                  <SelectItem key={k} value={k}><span className="inline-flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ background: v.color }} />{v.label}</span></SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-[#94A3B8] mb-1 block flex items-center gap-1.5"><Bell size={13} /> Rappel (notification)</label>
            <Select
              value={String(dialog.reminders?.[0]?.offset_min ?? "none")}
              onValueChange={(v) => upd("reminders", v === "none" ? [] : [{ type: "notification", offset_min: Number(v) }])}>
              <SelectTrigger className="bg-[#0B0F19] border-white/10" data-testid="event-reminder-select"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Aucun</SelectItem>
                <SelectItem value="0">À l'heure</SelectItem>
                <SelectItem value="5">5 min avant</SelectItem>
                <SelectItem value="10">10 min avant</SelectItem>
                <SelectItem value="30">30 min avant</SelectItem>
                <SelectItem value="60">1 h avant</SelectItem>
                <SelectItem value="1440">1 jour avant</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter className="flex sm:justify-between gap-2">
          {dialog.id ? <Button variant="outline" onClick={remove} className="border-[#EF4444]/40 text-[#EF4444] hover:bg-[#EF4444]/10" data-testid="event-delete-btn"><Trash2 size={15} className="mr-1" /> Supprimer</Button> : <span />}
          <Button onClick={save} className="bg-[#3B82F6] hover:bg-[#60A5FA] text-white" data-testid="event-save-btn">Enregistrer</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
