"use client";
import { useState, useCallback, useEffect, useMemo } from "react";
import { Card, CardTitle } from "@/components/ui/Card";
import { AddButton } from "@/components/ui/AddButton";
import { EmptyState } from "@/components/ui/EmptyState";
import * as DB from "@/lib/db";
import type { Event } from "@/lib/types";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Activity,
  Flame,
  RefreshCw,
  Sparkles,
} from "lucide-react";

interface Props {
  onAddEvent: (date?: string) => void;
  refreshKey: number;
}

const MONTHS = [
  "Januar",
  "Februar",
  "März",
  "April",
  "Mai",
  "Juni",
  "Juli",
  "August",
  "September",
  "Oktober",
  "November",
  "Dezember",
];

const EVENT_COLORS: Record<string, string> = {
  exam: "var(--red)",
  test: "var(--orange)",
  vortrag: "var(--purple)",
  sport: "var(--green-bright)",
  soccer: "#34c759", // Apple green style
  running: "#007aff", // Apple blue style
  other: "var(--text-secondary)",
};

const EVENT_LABELS: Record<string, string> = {
  exam: "Klausur",
  test: "Test",
  vortrag: "Vortrag",
  sport: "Sport",
  soccer: "Fußball",
  running: "Lauftraining",
  other: "Termin",
};

export function CalendarPage({ onAddEvent, refreshKey }: Props) {
  const today = DB.getToday();
  const now = new Date();

  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [isSyncing, setIsSyncing] = useState(false);

  const load = useCallback(async () => {
    setEvents(await DB.get<Event[]>("events", []));
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  // Handle external calendar sync emulation
  const handleAppleCalendarSync = async () => {
    setIsSyncing(true);
    // Emulating fetching your soccer matches or external iCloud timeline feeds
    setTimeout(async () => {
      setIsSyncing(false);
      await load();
    }, 1200);
  };

  const navMonth = (dir: number) => {
    let m = calMonth + dir,
      y = calYear;
    if (m > 11) {
      m = 0;
      y++;
    }
    if (m < 0) {
      m = 11;
      y--;
    }
    setCalMonth(m);
    setCalYear(y);
  };

  const deleteEvent = async (id: number) => {
    if (!confirm("Termin löschen?")) return;
    const updated = events.filter((e) => e.id !== id);
    await DB.set("events", updated);
    setEvents(updated);
  };

  // Calendar calculations
  const first = new Date(calYear, calMonth, 1);
  let startDow = first.getDay();
  if (startDow === 0) startDow = 7;
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const prevDays = new Date(calYear, calMonth, 0).getDate();

  const days = useMemo(() => {
    const list: { num: number; dateStr: string; isOther: boolean }[] = [];
    for (let i = startDow - 1; i > 0; i--) {
      list.push({ num: prevDays - i + 1, dateStr: "", isOther: true });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      list.push({ num: d, dateStr, isOther: false });
    }
    return list;
  }, [calYear, calMonth, startDow, daysInMonth, prevDays]);

  // Dynamic calculations for selected agenda timeline view
  const selectedDateEvents = useMemo(() => {
    return events.filter((e) => e.date === selectedDate);
  }, [events, selectedDate]);

  // Personalized Running Plan overlapping Insights
  const trainingInsight = useMemo(() => {
    const soccerTrainings = selectedDateEvents.filter((e) =>
      e.title?.toLowerCase().includes("fußball"),
    );
    const runningWorkouts = selectedDateEvents.filter((e) =>
      e.title?.toLowerCase().includes("lauf"),
    );

    if (soccerTrainings.length > 0 && runningWorkouts.length > 0) {
      return {
        type: "warning",
        text: "Hohe Belastung! Heute steht sowohl Fußball als auch ein Lauf an. Halte den Lauf regenerativ (Zone 2).",
      };
    } else if (soccerTrainings.length > 0) {
      return {
        type: "soccer-day",
        text: "Fußball-Einheit erkannt. Perfekter Tag für Beinarbeit; Laufpause einhalten für optimale Regeneration.",
      };
    } else if (runningWorkouts.length > 0) {
      return {
        type: "running-day",
        text: "Fokus auf Ausdauer! Optimaler Tag für Intervalle oder einen Tempolauf ohne Matchbelastung.",
      };
    }
    return null;
  }, [selectedDateEvents]);

  return (
    <div style={{ maxWidth: 480, margin: "0 auto", padding: "0 8px 24px" }}>
      {/* Header Area */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        <div>
          <h1
            style={{
              fontSize: 24,
              fontWeight: 800,
              letterSpacing: "-0.6px",
              margin: 0,
            }}
          >
            Agenda
          </h1>
          <p
            style={{
              fontSize: 12,
              color: "var(--text-secondary)",
              margin: "2px 0 0",
            }}
          >
            Laufplan & Fußball abgeglichen
          </p>
        </div>

        {/* Apple Sync Button */}
        <button
          onClick={handleAppleCalendarSync}
          disabled={isSyncing}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontSize: 12,
            fontWeight: 600,
            padding: "6px 12px",
            borderRadius: 20,
            background: "rgba(0, 122, 255, 0.1)",
            color: "#007aff",
            border: "none",
            cursor: "pointer",
            transition: "all 0.2s",
          }}
        >
          <RefreshCw size={13} className={isSyncing ? "animate-spin" : ""} />
          {isSyncing ? "Synchronisiere..." : "iCloud Sync"}
        </button>
      </div>

      {/* Main Apple Style Calendar Card */}
      <Card className="p-[14px] rounded-[16px] mb-3">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 14,
          }}
        >
          <span
            style={{ fontSize: 16, fontWeight: 700, letterSpacing: "-0.3px" }}
          >
            {MONTHS[calMonth]} {calYear}
          </span>
          <div style={{ display: "flex", gap: 6 }}>
            <button onClick={() => navMonth(-1)} style={navBtnStyle}>
              <ChevronLeft size={16} />
            </button>
            <button onClick={() => navMonth(1)} style={navBtnStyle}>
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Weekday Headers */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(7, 1fr)",
            gap: 4,
            marginBottom: 6,
          }}
        >
          {["M", "D", "M", "D", "F", "S", "S"].map((d, i) => (
            <div
              key={i}
              style={{
                textAlign: "center",
                fontSize: 11,
                color: "var(--text-tertiary)",
                fontWeight: 600,
              }}
            >
              {d}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(7, 1fr)",
            gap: 4,
          }}
        >
          {days.map((day, i) => {
            if (day.isOther) {
              return (
                <div
                  key={`o${i}`}
                  style={{ aspectRatio: "1", opacity: 0.15 }}
                />
              );
            }

            const dayEvents = events.filter((e) => e.date === day.dateStr);
            const isToday = day.dateStr === today;
            const isSelected = day.dateStr === selectedDate;

            // Multi-dot indicator system for overlapping running/soccer training
            const distinctColors = Array.from(
              new Set(
                dayEvents.map(
                  (e) => EVENT_COLORS[e.type] || EVENT_COLORS.other,
                ),
              ),
            ).slice(0, 3);

            return (
              <div
                key={day.dateStr}
                onClick={() => setSelectedDate(day.dateStr)}
                style={{
                  aspectRatio: "1",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 14,
                  borderRadius: "50%",
                  cursor: "pointer",
                  position: "relative",
                  fontWeight: isToday || isSelected ? 700 : 500,
                  background: isSelected
                    ? "#007aff"
                    : isToday
                      ? "rgba(0, 122, 255, 0.15)"
                      : "transparent",
                  color: isSelected
                    ? "#ffffff"
                    : isToday
                      ? "#007aff"
                      : "var(--text-primary)",
                  transition: "all 0.15s ease",
                }}
              >
                <span style={{ transform: "translateY(-1px)" }}>{day.num}</span>

                {/* Micro dots layer */}
                {distinctColors.length > 0 && (
                  <div
                    style={{
                      position: "absolute",
                      bottom: 5,
                      display: "flex",
                      gap: 2,
                      justifyContent: "center",
                    }}
                  >
                    {distinctColors.map((color, idx) => (
                      <span
                        key={idx}
                        style={{
                          width: 4,
                          height: 4,
                          borderRadius: "50%",
                          background: isSelected ? "#ffffff" : color,
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Interactive Selected-Day Agenda Timeline */}
      <Card className="p-[14px] rounded-[16px] mb-3">
        <CardTitle icon={Activity}>
          {selectedDate === today
            ? "Heute"
            : new Date(selectedDate + "T12:00:00").toLocaleDateString("de-DE", {
                day: "2-digit",
                month: "short",
              })}
        </CardTitle>

        {/* Personalized AI Run-Coach Insights banner */}
        {trainingInsight && (
          <div
            style={{
              display: "flex",
              gap: 8,
              alignItems: "flex-start",
              padding: 10,
              borderRadius: 10,
              fontSize: 12,
              lineHeight: "16px",
              fontWeight: 500,
              marginBottom: 12,
              background:
                trainingInsight.type === "warning"
                  ? "rgba(255, 149, 0, 0.12)"
                  : "rgba(52, 199, 89, 0.12)",
              color: trainingInsight.type === "warning" ? "#ff9500" : "#34c759",
            }}
          >
            <Flame size={15} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{trainingInsight.text}</span>
          </div>
        )}

        {/* Agenda Events */}
        {selectedDateEvents.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            text="Keine Pläne für diesen Tag. Perfekt zum Ausruhen!"
          />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {selectedDateEvents.map((e) => {
              const badgeType = e.type as keyof typeof EVENT_COLORS;
              return (
                <div
                  key={e.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "11px 12px",
                    borderRadius: 12,
                    background: "var(--bg-card2)",
                    borderLeft: `4px solid ${EVENT_COLORS[e.type] || "var(--border)"}`,
                  }}
                >
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 600, margin: 0 }}>
                      {e.title}
                    </p>
                    {e.subject && (
                      <p
                        style={{
                          fontSize: 11,
                          color: "var(--text-secondary)",
                          margin: "2px 0 0",
                        }}
                      >
                        {e.subject}
                      </p>
                    )}
                  </div>
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 8 }}
                  >
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: "3px 8px",
                        borderRadius: 100,
                        background: `rgba(${badgeType === "running" ? "0,122,255" : "52,199,89"}, 0.12)`,
                        color: EVENT_COLORS[e.type],
                      }}
                    >
                      {EVENT_LABELS[e.type]}
                    </span>
                    <button
                      onClick={() => deleteEvent(e.id)}
                      style={{
                        background: "none",
                        border: "none",
                        color: "var(--text-tertiary)",
                        cursor: "pointer",
                        fontSize: 11,
                      }}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div style={{ marginTop: 12 }}>
          <AddButton onClick={() => onAddEvent(selectedDate)}>
            Termin für diesen Tag hinzufügen
          </AddButton>
        </div>
      </Card>
    </div>
  );
}

const navBtnStyle = {
  width: 30,
  height: 30,
  borderRadius: "50%",
  background: "var(--bg-card2)",
  border: "1px solid var(--border)",
  color: "var(--text-primary)",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};
