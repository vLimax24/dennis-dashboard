"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import { Card, CardTitle } from "@/components/ui/Card";
import { AddButton } from "@/components/ui/AddButton";
import { EmptyState } from "@/components/ui/EmptyState";
import * as DB from "@/lib/db";
import { computeStreak } from "@/lib/streaks";
import type { DailyGoal, Event, ExamPlan } from "@/lib/types";
import {
  Droplets,
  Flame,
  CalendarDays,
  CheckSquare,
  CalendarClock,
  BookOpen,
  Trash2,
  Zap,
  Plus,
  Minus,
} from "lucide-react";

const QUOTES = [
  "Disziplin ist die Brücke zwischen Zielen und Erfolg.",
  "Kleine Schritte täglich führen zu großen Ergebnissen.",
  "Nicht Talent, sondern Konsequenz entscheidet über Erfolg.",
  "Jeder Tag ist eine neue Chance, besser zu werden.",
  "Die Investition in Wissen bringt immer die besten Zinsen.",
];

interface HomeworkItem {
  id: number;
  text: string;
  subject?: string;
  dueDate?: string;
  done: boolean;
  createdAt: string;
}

const SUBJECT_MAP: Record<string, string> = {
  math: "Mathe",
  mathe: "Mathe",
  deutsch: "Deutsch",
  de: "Deutsch",
  englisch: "Englisch",
  en: "Englisch",
  physik: "Physik",
  ph: "Physik",
  chemie: "Chemie",
  bio: "Biologie",
  biologie: "Biologie",
  geo: "Geografie",
  geschichte: "Geschichte",
  sport: "Sport",
  kunst: "Kunst",
};
const WEEKDAY_MAP: Record<string, number> = {
  montag: 1,
  mo: 1,
  dienstag: 2,
  di: 2,
  mittwoch: 3,
  mi: 3,
  donnerstag: 4,
  do: 4,
  freitag: 5,
  fr: 5,
  samstag: 6,
  sa: 6,
};

function parseHomework(raw: string): Partial<HomeworkItem> {
  const parts = raw.trim().split(/\s+/);
  let subject: string | undefined, dueDate: string | undefined;
  const rest: string[] = [];
  for (const p of parts) {
    const l = p.toLowerCase().replace(/[.,!?]$/, "");
    if (SUBJECT_MAP[l]) subject = SUBJECT_MAP[l];
    else if (WEEKDAY_MAP[l] !== undefined) {
      const target = WEEKDAY_MAP[l],
        now = new Date();
      const diff = (target - now.getDay() + 7) % 7 || 7;
      const d = new Date(now);
      d.setDate(d.getDate() + diff);
      dueDate = d.toISOString().split("T")[0];
    } else rest.push(p);
  }
  return { subject, dueDate, text: rest.join(" ") || raw };
}

// ── Pushup Tracker ─────────────────────────────────────────────────────────
function PushupTracker({ refreshKey }: { refreshKey: number }) {
  const today = DB.getToday();
  const GOAL = 100;
  const [count, setCount] = useState(0);
  const [adding, setAdding] = useState(10);
  const [streak, setStreak] = useState(0);
  const [pop, setPop] = useState(false);

  const load = useCallback(async () => {
    const [val, map] = await Promise.all([
      DB.get<number>("pushups_" + today, 0),
      DB.getByPrefix<number>("pushups_"),
    ]);
    setCount(val);
    const goalMap: Record<string, number> = {};
    for (const [k, v] of Object.entries(map)) goalMap[k] = v >= GOAL ? 1 : 0;
    setStreak(computeStreak(goalMap, "pushups_", 1));
  }, [today]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const add = async (n: number) => {
    const newVal = Math.max(0, Math.min(999, count + n));
    setCount(newVal);
    setPop(true);
    setTimeout(() => setPop(false), 300);
    await DB.set("pushups_" + today, newVal);
  };

  const pct = Math.min(1, count / GOAL);
  const done = count >= GOAL;
  const R = 44,
    circ = 2 * Math.PI * R;

  return (
    <Card glow={done}>
      <div className="flex items-center justify-between mb-4">
        <CardTitle icon={Zap}>Liegestütze</CardTitle>
        {streak > 0 && (
          <span
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: "var(--orange)",
              display: "flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            <Flame size={12} /> {streak}d
          </span>
        )}
      </div>
      <div className="flex items-center gap-5">
        {/* Ring */}
        <div className="relative shrink-0" style={{ width: 110, height: 110 }}>
          <svg width="110" height="110" viewBox="0 0 110 110">
            <circle
              cx="55"
              cy="55"
              r={R}
              fill="none"
              stroke="var(--bg-pill)"
              strokeWidth="8"
            />
            <circle
              cx="55"
              cy="55"
              r={R}
              fill="none"
              stroke={done ? "var(--green-bright)" : "var(--green-primary)"}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={circ * (1 - pct)}
              transform="rotate(-90 55 55)"
              style={{
                transition:
                  "stroke-dashoffset 0.5s cubic-bezier(0.4,0,0.2,1), stroke 0.3s",
              }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              style={{
                fontSize: 26,
                fontWeight: 800,
                color: done ? "var(--green-bright)" : "var(--text-primary)",
                transform: pop ? "scale(1.2)" : "scale(1)",
                transition: "transform 0.25s cubic-bezier(0.34,1.56,0.64,1)",
              }}
            >
              {count}
            </span>
            <span style={{ fontSize: 10, color: "var(--text-tertiary)" }}>
              / {GOAL}
            </span>
            {done && (
              <span
                style={{
                  fontSize: 9,
                  color: "var(--green-bright)",
                  fontWeight: 700,
                  marginTop: 2,
                }}
              >
                DONE ✓
              </span>
            )}
          </div>
        </div>
        {/* Controls */}
        <div style={{ flex: 1 }}>
          <div className="flex gap-1.5 flex-wrap mb-3">
            {[5, 10, 15, 20, 25].map((n) => (
              <button
                key={n}
                onClick={() => setAdding(n)}
                style={{
                  padding: "5px 10px",
                  borderRadius: 100,
                  fontSize: 12,
                  fontWeight: 600,
                  border: "none",
                  cursor: "pointer",
                  background:
                    adding === n ? "var(--green-primary)" : "var(--bg-pill)",
                  color: adding === n ? "white" : "var(--text-secondary)",
                  transition: "all 0.15s",
                }}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => add(adding)}
              style={{
                flex: 1,
                padding: "11px 0",
                background: "var(--green-primary)",
                border: "none",
                borderRadius: "var(--radius-md)",
                color: "white",
                fontSize: 15,
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                cursor: "pointer",
              }}
            >
              <Plus size={14} /> {adding}
            </button>
            <button
              onClick={() => add(-adding)}
              style={{
                width: 42,
                background: "var(--bg-pill)",
                border: "none",
                borderRadius: "var(--radius-md)",
                color: "var(--text-secondary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <Minus size={14} />
            </button>
          </div>
          <p
            style={{
              fontSize: 12,
              color: "var(--text-secondary)",
              marginTop: 8,
            }}
          >
            {done
              ? count > GOAL
                ? `+${count - GOAL} extra 🔥`
                : "Ziel erreicht! 💪"
              : `Noch ${GOAL - count} übrig`}
          </p>
        </div>
      </div>
      {/* Progress bar */}
      <div
        style={{
          height: 4,
          background: "var(--bg-pill)",
          borderRadius: 2,
          overflow: "hidden",
          marginTop: 14,
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${pct * 100}%`,
            background: done ? "var(--green-bright)" : "var(--green-primary)",
            borderRadius: 2,
            transition: "width 0.5s cubic-bezier(0.4,0,0.2,1)",
          }}
        />
      </div>
    </Card>
  );
}

// ── Water Tracker ──────────────────────────────────────────────────────────
function WaterTracker({
  water,
  onToggle,
  streak,
}: {
  water: number;
  onToggle: (i: number) => void;
  streak: number;
}) {
  const pct = Math.min(1, water / 8);
  const done = water >= 8;
  return (
    <Card glow={done}>
      <div className="flex items-center justify-between mb-3">
        <CardTitle icon={Droplets} iconColor="#0A84FF">
          Wasser
        </CardTitle>
        <div className="flex items-center gap-2">
          {streak > 0 && (
            <span
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: "#0A84FF",
                display: "flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              <Flame size={12} /> {streak}d
            </span>
          )}
          <span
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: done ? "#0A84FF" : "var(--text-secondary)",
            }}
          >
            {water}/8
          </span>
        </div>
      </div>
      {/* Progress */}
      <div
        style={{
          height: 4,
          background: "var(--bg-pill)",
          borderRadius: 2,
          overflow: "hidden",
          marginBottom: 14,
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${pct * 100}%`,
            background: done ? "#0A84FF" : "#34AADC",
            borderRadius: 2,
            transition: "width 0.5s cubic-bezier(0.4,0,0.2,1)",
          }}
        />
      </div>
      {/* Bottles */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(8, 1fr)",
          gap: 6,
        }}
      >
        {Array.from({ length: 8 }, (_, i) => (
          <button
            key={i}
            onClick={() => onToggle(i)}
            style={{
              aspectRatio: "0.55",
              borderRadius: "7px 7px 10px 10px",
              border: `1.5px solid ${i < water ? "#0A84FF" : "var(--border)"}`,
              background:
                i < water
                  ? "linear-gradient(180deg, #5AC8FA 0%, #007AFF 100%)"
                  : "var(--bg-pill)",
              cursor: "pointer",
              transition: "all 0.2s",
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
              paddingBottom: 4,
              transform: "scale(1)",
            }}
            onMouseDown={(e) => {
              e.currentTarget.style.transform = "scale(0.9)";
            }}
            onMouseUp={(e) => {
              e.currentTarget.style.transform = "scale(1)";
            }}
          >
            <Droplets
              size={8}
              style={{
                color:
                  i < water ? "rgba(255,255,255,0.9)" : "var(--text-tertiary)",
              }}
            />
          </button>
        ))}
      </div>
      <p
        style={{
          fontSize: 11,
          textAlign: "center",
          marginTop: 10,
          color: done ? "#0A84FF" : "var(--text-tertiary)",
        }}
      >
        {done
          ? `✓ ${water * 250} ml — Tagesziel erreicht!`
          : `${water * 250} ml · noch ${(8 - water) * 250} ml`}
      </p>
    </Card>
  );
}

// ── Props & Main ────────────────────────────────────────────────────────────
interface Props {
  onAddEvent: () => void;
  onAddGoal: () => void;
  refreshKey: number;
}

export function HomePage({ onAddEvent, onAddGoal, refreshKey }: Props) {
  const today = DB.getToday();
  const [water, setWater] = useState(0);
  const [quote, setQuote] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [greeting, setGreeting] = useState("");
  const [goals, setGoals] = useState<DailyGoal[]>([]);
  const [goalDone, setGoalDone] = useState<Record<number, boolean>>({});
  const [events, setEvents] = useState<Event[]>([]);
  const [activePlan, setActivePlan] = useState<ExamPlan | null>(null);
  const [streaks, setStreaks] = useState<
    { label: string; val: number; color: string; icon: string }[]
  >([]);
  const [waterStreak, setWaterStreak] = useState(0);
  const [homework, setHomework] = useState<HomeworkItem[]>([]);
  const [hwInput, setHwInput] = useState("");
  const hwRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const scalarKeys = [
      "profile_name",
      "daily_goals",
      "events",
      "exam_plans",
      "homework",
    ];
    const [scalars, waterMap, studyMap, workoutMap] = await Promise.all([
      DB.getMany<unknown>(scalarKeys, null),
      DB.getByPrefix<number>("water_"),
      DB.getByPrefix<number>("study_"),
      DB.getByPrefix<number>("workout_"),
    ]);
    setName((scalars["profile_name"] as string) ?? "");
    setWater((waterMap["water_" + today] ?? 0) as number);
    const ws = computeStreak(waterMap, "water_", 8);
    setWaterStreak(ws);
    setStreaks([
      { label: "Wasser", val: ws, color: "#0A84FF", icon: "💧" },
      {
        label: "Lernen",
        val: computeStreak(studyMap, "study_", 1),
        color: "#BF5AF2",
        icon: "📚",
      },
      {
        label: "Training",
        val: computeStreak(workoutMap, "workout_", 1),
        color: "var(--green-bright)",
        icon: "💪",
      },
    ]);
    const allGoals = (scalars["daily_goals"] as DailyGoal[]) ?? [];
    const filtered = allGoals.filter(
      (g) => g.repeat === "daily" || g.date === today,
    );
    setGoals(filtered);
    const doneBatch = await DB.getMany<boolean>(
      filtered.map((g) => `goal_done_${g.id}_${today}`),
      false,
    );
    const doneMap: Record<number, boolean> = {};
    for (const g of filtered)
      doneMap[g.id] = doneBatch[`goal_done_${g.id}_${today}`] ?? false;
    setGoalDone(doneMap);
    const ev = (scalars["events"] as Event[]) ?? [];
    setEvents(ev.filter((e) => e.date >= today).slice(0, 5));
    const exams = (scalars["exam_plans"] as ExamPlan[]) ?? [];
    setActivePlan(exams.filter((e) => e.date >= today)[0] || null);
    setHomework((scalars["homework"] as HomeworkItem[]) ?? []);
  }, [today]);

  useEffect(() => {
    setQuote(QUOTES[Math.floor(Math.random() * QUOTES.length)]);
    const h = new Date().getHours();
    setGreeting(h < 12 ? "Guten Morgen" : h < 17 ? "Hey" : "Guten Abend");
  }, []);
  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const toggleWater = async (idx: number) => {
    const newVal = idx < water ? idx : idx + 1;
    await DB.set("water_" + today, newVal);
    setWater(newVal);
  };

  const toggleGoal = async (id: number) => {
    const was = goalDone[id] ?? false;
    await DB.set(`goal_done_${id}_${today}`, !was);
    setGoalDone((p) => ({ ...p, [id]: !was }));
  };

  const deleteGoal = async (id: number) => {
    const all = await DB.get<DailyGoal[]>("daily_goals", []);
    await DB.set(
      "daily_goals",
      all.filter((g) => g.id !== id),
    );
    load();
  };

  const addHomework = async () => {
    if (!hwInput.trim()) return;
    const parsed = parseHomework(hwInput);
    const item: HomeworkItem = {
      id: Date.now(),
      text: parsed.text || hwInput,
      subject: parsed.subject,
      dueDate: parsed.dueDate,
      done: false,
      createdAt: new Date().toISOString(),
    };
    const updated = [item, ...homework];
    setHomework(updated);
    await DB.set("homework", updated);
    setHwInput("");
  };

  const toggleHomework = async (id: number) => {
    const updated = homework.map((i) =>
      i.id === id ? { ...i, done: !i.done } : i,
    );
    setHomework(updated);
    await DB.set("homework", updated);
  };

  const removeHomework = async (id: number) => {
    const updated = homework.filter((i) => i.id !== id);
    setHomework(updated);
    await DB.set("homework", updated);
  };

  const doneGoals = goals.filter((g) => goalDone[g.id]).length;
  const todayStep = activePlan?.plan.find((p) => p.date === today);
  const activeHw = homework.filter((h) => !h.done);
  const nextEvent = events[0];

  const eventColors: Record<string, string> = {
    exam: "var(--red)",
    test: "var(--orange)",
    vortrag: "var(--purple)",
    sport: "var(--green-bright)",
    other: "var(--text-secondary)",
  };
  const eventLabels: Record<string, string> = {
    exam: "Klausur",
    test: "Test",
    vortrag: "Vortrag",
    sport: "Sport",
    other: "Termin",
  };

  return (
    <div style={{ paddingTop: 4, paddingBottom: 8 }}>
      {/* ── Hero ── */}
      <div
        style={{
          borderRadius: 22,
          padding: "20px 20px 18px",
          marginBottom: 12,
          background:
            "linear-gradient(145deg, #0D2818 0%, #111712 50%, var(--bg-elevated) 100%)",
          border: "1px solid rgba(48,209,88,0.15)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* glow */}
        <div
          style={{
            position: "absolute",
            top: -40,
            right: -40,
            width: 160,
            height: 160,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(29,185,84,0.2) 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />
        <div style={{ position: "relative" }}>
          <p
            style={{
              fontSize: 13,
              fontWeight: 500,
              color: "var(--green-bright)",
              marginBottom: 4,
              opacity: 0.9,
            }}
          >
            {greeting}
            {name ? `, ${name}` : ""} 👋
          </p>
          <h1
            style={{
              fontSize: 26,
              fontWeight: 800,
              lineHeight: 1.2,
              color: "white",
              marginBottom: 18,
              letterSpacing: "-0.5px",
            }}
          >
            Was machst du
            <br />
            heute möglich?
          </h1>
          {/* Stats row */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 10,
            }}
          >
            {[
              {
                val: `${doneGoals}/${goals.length}`,
                label: "Ziele",
                color: "var(--green-bright)",
              },
              { val: `${water}/8`, label: "Wasser", color: "#34AADC" },
              {
                val: String(events.length),
                label: "Termine",
                color: "var(--yellow)",
              },
            ].map((s) => (
              <div
                key={s.label}
                style={{
                  background: "rgba(0,0,0,0.3)",
                  backdropFilter: "blur(10px)",
                  borderRadius: 14,
                  padding: "10px 8px",
                  textAlign: "center",
                  border: "1px solid rgba(255,255,255,0.06)",
                }}
              >
                <p
                  style={{
                    fontSize: 18,
                    fontWeight: 800,
                    color: s.color,
                    letterSpacing: "-0.3px",
                  }}
                >
                  {s.val}
                </p>
                <p
                  style={{
                    fontSize: 10,
                    color: "rgba(255,255,255,0.35)",
                    marginTop: 2,
                  }}
                >
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Quote ── */}
      {quote && (
        <div
          style={{
            marginBottom: 12,
            padding: "12px 16px",
            background: "var(--bg-card)",
            borderRadius: "var(--radius-lg)",
            border: "1px solid var(--border-subtle)",
            display: "flex",
            gap: 10,
            alignItems: "flex-start",
          }}
        >
          <span
            style={{
              fontSize: 22,
              color: "var(--green-primary)",
              lineHeight: 1,
              fontWeight: 200,
              marginTop: -3,
            }}
          >
            "
          </span>
          <p
            style={{
              fontSize: 12.5,
              color: "var(--text-secondary)",
              lineHeight: 1.6,
              fontStyle: "italic",
            }}
          >
            {quote}
          </p>
        </div>
      )}

      {/* ── Streaks ── */}
      <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
        {streaks.map((s) => (
          <div
            key={s.label}
            style={{
              flex: 1,
              background: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "var(--radius-md)",
              padding: "12px 8px",
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: 11, marginBottom: 4 }}>{s.icon}</div>
            <span
              style={{
                fontSize: 22,
                fontWeight: 800,
                color: s.color,
                display: "block",
                lineHeight: 1,
                letterSpacing: "-0.5px",
              }}
            >
              {s.val}
            </span>
            <span
              style={{
                fontSize: 10,
                color: "var(--text-tertiary)",
                display: "block",
                marginTop: 4,
                lineHeight: 1.3,
              }}
            >
              {s.label}
              <br />
              Streak
            </span>
          </div>
        ))}
      </div>

      {/* ── Water ── */}
      <WaterTracker water={water} onToggle={toggleWater} streak={waterStreak} />

      {/* ── Pushups ── */}
      <PushupTracker refreshKey={refreshKey} />

      {/* ── Next Event Banner ── */}
      {nextEvent &&
        (() => {
          const d = new Date(nextEvent.date + "T12:00:00");
          const diff = Math.ceil((d.getTime() - Date.now()) / 86400000);
          const urgent = diff <= 2;
          return (
            <div
              style={{
                marginBottom: 12,
                padding: "12px 14px",
                borderRadius: "var(--radius-md)",
                background: urgent ? "rgba(255,69,58,0.07)" : "var(--bg-card)",
                border: `1px solid ${urgent ? "rgba(255,69,58,0.25)" : "var(--border)"}`,
                display: "flex",
                alignItems: "center",
                gap: 12,
              }}
            >
              <div
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: eventColors[nextEvent.type],
                  flexShrink: 0,
                }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {nextEvent.title}
                </p>
                <p
                  style={{
                    fontSize: 11,
                    color: "var(--text-secondary)",
                    marginTop: 2,
                  }}
                >
                  {diff === 0
                    ? "Heute"
                    : diff === 1
                      ? "Morgen"
                      : `in ${diff} Tagen`}
                </p>
              </div>
              <span
                className={`badge-${nextEvent.type}`}
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  padding: "4px 8px",
                  borderRadius: 100,
                }}
              >
                {eventLabels[nextEvent.type]}
              </span>
            </div>
          );
        })()}

      {/* ── Goals ── */}
      <Card>
        <div className="flex items-center justify-between mb-2">
          <CardTitle icon={CheckSquare}>Tagesziele</CardTitle>
          <span
            style={{
              fontSize: 12,
              color: "var(--text-tertiary)",
              fontWeight: 500,
            }}
          >
            {doneGoals}/{goals.length}
          </span>
        </div>
        {goals.length > 0 && (
          <div
            style={{
              height: 3,
              background: "var(--bg-pill)",
              borderRadius: 2,
              overflow: "hidden",
              marginBottom: 12,
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${goals.length > 0 ? (doneGoals / goals.length) * 100 : 0}%`,
                background:
                  doneGoals === goals.length
                    ? "var(--green-bright)"
                    : "var(--green-primary)",
                borderRadius: 2,
                transition: "width 0.5s",
              }}
            />
          </div>
        )}
        {goals.length === 0 ? (
          <EmptyState icon={CheckSquare} text="Keine Tagesziele" />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {goals.map((g) => {
              const done = goalDone[g.id] ?? false;
              return (
                <div
                  key={g.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "10px 12px",
                    borderRadius: "var(--radius-sm)",
                    background: done
                      ? "rgba(48,209,88,0.06)"
                      : "var(--bg-card2)",
                    border: `1px solid ${done ? "rgba(48,209,88,0.15)" : "var(--border-subtle)"}`,
                    transition: "all 0.2s",
                  }}
                >
                  <button
                    onClick={() => toggleGoal(g.id)}
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 6,
                      border: `2px solid ${done ? "var(--green-bright)" : "var(--text-tertiary)"}`,
                      background: done ? "var(--green-bright)" : "transparent",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      flexShrink: 0,
                      transition: "all 0.2s",
                    }}
                  >
                    {done && (
                      <span
                        style={{ color: "#000", fontSize: 11, fontWeight: 700 }}
                      >
                        ✓
                      </span>
                    )}
                  </button>
                  <p
                    style={{
                      flex: 1,
                      fontSize: 13,
                      lineHeight: 1.4,
                      textDecoration: done ? "line-through" : "none",
                      color: done
                        ? "var(--text-tertiary)"
                        : "var(--text-primary)",
                    }}
                  >
                    {g.text}
                  </p>
                  <button
                    onClick={() => deleteGoal(g.id)}
                    style={{
                      color: "var(--text-tertiary)",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      padding: 4,
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
        <div style={{ marginTop: 10 }}>
          <AddButton onClick={onAddGoal}>Ziel hinzufügen</AddButton>
        </div>
      </Card>

      {/* ── Homework ── */}
      <Card>
        <CardTitle icon={Zap}>Hausaufgaben</CardTitle>
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          <input
            ref={hwRef}
            value={hwInput}
            onChange={(e) => setHwInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addHomework()}
            placeholder='"Mathe S.42 Freitag"'
            style={{
              flex: 1,
              background: "var(--bg-input)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-sm)",
              color: "var(--text-primary)",
              padding: "10px 13px",
              fontSize: 14,
              fontFamily: "var(--font)",
              outline: "none",
            }}
          />
          <button
            onClick={addHomework}
            disabled={!hwInput.trim()}
            style={{
              width: 42,
              background: "var(--green-primary)",
              border: "none",
              borderRadius: "var(--radius-sm)",
              color: "white",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              opacity: hwInput.trim() ? 1 : 0.35,
            }}
          >
            <Plus size={16} />
          </button>
        </div>
        {activeHw.length === 0 ? (
          <p
            style={{
              fontSize: 12,
              color: "var(--text-tertiary)",
              textAlign: "center",
              padding: "4px 0",
            }}
          >
            Alle erledigt ✓
          </p>
        ) : (
          <div>
            {activeHw.map((item) => (
              <div
                key={item.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 0",
                  borderBottom: "1px solid var(--border-subtle)",
                }}
              >
                <button
                  onClick={() => toggleHomework(item.id)}
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: 4,
                    border: "1.5px solid var(--border)",
                    background: "transparent",
                    cursor: "pointer",
                    flexShrink: 0,
                    transition: "border-color 0.2s",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = "var(--green-primary)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = "var(--border)";
                  }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 13 }}>{item.text}</p>
                  <div style={{ display: "flex", gap: 8, marginTop: 3 }}>
                    {item.subject && (
                      <span style={{ fontSize: 10, color: "#34AADC" }}>
                        {item.subject}
                      </span>
                    )}
                    {item.dueDate && (
                      <span style={{ fontSize: 10, color: "var(--orange)" }}>
                        {new Date(
                          item.dueDate + "T12:00:00",
                        ).toLocaleDateString("de-DE", {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => removeHomework(item.id)}
                  style={{
                    color: "var(--text-tertiary)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: 4,
                  }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
        {homework.filter((h) => h.done).length > 0 && (
          <p
            style={{
              fontSize: 10,
              color: "var(--text-tertiary)",
              textAlign: "center",
              marginTop: 8,
            }}
          >
            {homework.filter((h) => h.done).length} erledigt
          </p>
        )}
      </Card>

      {/* ── Exam Plan ── */}
      {activePlan && (
        <Card>
          <CardTitle icon={BookOpen}>Aktiver Lernplan</CardTitle>
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 12,
              background: "var(--bg-card2)",
              borderRadius: "var(--radius-sm)",
              padding: 12,
              border: "1px solid var(--border-subtle)",
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                background: "var(--green-primary)",
                color: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 13,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {todayStep ? todayStep.dayNum : "—"}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 13, fontWeight: 600 }}>
                {activePlan.subject}
              </p>
              {todayStep ? (
                <>
                  <p style={{ fontSize: 13, fontWeight: 500, marginTop: 2 }}>
                    {todayStep.title}
                  </p>
                  <p
                    style={{
                      fontSize: 11,
                      color: "var(--text-secondary)",
                      marginTop: 2,
                    }}
                  >
                    {todayStep.desc}
                  </p>
                </>
              ) : (
                <p
                  style={{
                    fontSize: 12,
                    color: "var(--text-secondary)",
                    marginTop: 2,
                  }}
                >
                  Noch{" "}
                  {Math.ceil(
                    (new Date(activePlan.date + "T12:00:00").getTime() -
                      Date.now()) /
                      86400000,
                  )}{" "}
                  Tage
                </p>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* ── Events ── */}
      <Card>
        <div className="flex items-center justify-between mb-2">
          <CardTitle icon={CalendarClock}>Termine</CardTitle>
          <button
            onClick={onAddEvent}
            style={{
              fontSize: 12,
              color: "var(--green-primary)",
              fontWeight: 600,
              background: "none",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            <Plus size={12} /> Neu
          </button>
        </div>
        {events.length === 0 ? (
          <EmptyState icon={CalendarDays} text="Keine Termine" />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {events.map((e) => {
              const diff = Math.ceil(
                (new Date(e.date + "T12:00:00").getTime() - Date.now()) /
                  86400000,
              );
              return (
                <div
                  key={e.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "10px 12px",
                    borderRadius: "var(--radius-sm)",
                    background: "var(--bg-card2)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <div
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: "50%",
                      background: eventColors[e.type],
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p
                      style={{
                        fontSize: 13,
                        fontWeight: 500,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {e.title}
                      {e.subject ? ` · ${e.subject}` : ""}
                    </p>
                    <p
                      style={{
                        fontSize: 11,
                        color: "var(--text-secondary)",
                        marginTop: 2,
                      }}
                    >
                      {diff === 0
                        ? "Heute"
                        : diff === 1
                          ? "Morgen"
                          : `in ${diff} Tagen`}
                    </p>
                  </div>
                  <span
                    className={`badge-${e.type}`}
                    style={{
                      fontSize: 10,
                      fontWeight: 600,
                      padding: "3px 8px",
                      borderRadius: 100,
                    }}
                  >
                    {eventLabels[e.type]}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
