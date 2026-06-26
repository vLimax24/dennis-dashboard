"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { Card, CardTitle } from "@/components/ui/Card";
import { AddButton } from "@/components/ui/AddButton";
import { Tabs } from "@/components/ui/Tabs";
import { EmptyState } from "@/components/ui/EmptyState";
import * as DB from "@/lib/db";
import type { ExamPlan } from "@/lib/types";
import { GraduationCap, Timer, Lightbulb, Trash2 } from "lucide-react";

interface Props {
  onAddExam: () => void;
  onToast: (msg: string) => void;
  refreshKey: number;
}

const FOCUS_TIPS = [
  {
    color: "var(--purple)",
    title: "🔕 Handy weg & umgedreht",
    desc: "Lege dein Handy außer Sichtweite und stelle es stumm. Schon der Anblick des Handys kostet kognitive Kapazität.",
  },
  {
    color: "#2DD4BF",
    title: "🎧 Fokus-Musik oder Stille",
    desc: "Lofi, Naturgeräusche oder Stille helfen. Vermeide Musik mit Texten beim Lesen und Schreiben.",
  },
  {
    color: "var(--green-bright)",
    title: "✍️ Aufschreiben statt ablenken",
    desc: "Kommt dir ein Gedanke? Schreib ihn auf einem Zettel auf, dann weg damit. Weiterarbeiten.",
  },
  {
    color: "var(--orange)",
    title: "📐 Zwei-Minuten-Regel",
    desc: "Wenn der Anfang schwer ist: Sage dir 'Nur 2 Minuten'. Der Start ist das Schwierigste — danach läuft's.",
  },
];

export function LearnPage({ onAddExam, onToast, refreshKey }: Props) {
  const today = DB.getToday();
  const [tab, setTab] = useState("plan");
  const [exams, setExams] = useState<ExamPlan[]>([]);
  const [timerMins, setTimerMins] = useState(25);
  const [timerSecs, setTimerSecs] = useState(0);
  const [running, setRunning] = useState(false);
  const [preset, setPreset] = useState(25);
  const [sessions, setSessions] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [prepDone, setPrepDone] = useState<Record<string, boolean>>({});

  const loadExams = useCallback(async () => {
    const [all, sessionsVal] = await Promise.all([
      DB.get<ExamPlan[]>("exam_plans", []),
      DB.get<number>("timer_sessions_" + today, 0),
    ]);
    const filtered = all.filter((e) => e.date >= today);
    setExams(filtered);
    setSessions(sessionsVal);
    const allKeys = filtered.flatMap((exam) =>
      exam.plan.map((p) => "prep_done_" + exam.id + "_" + p.date),
    );
    const batch = await DB.getMany<boolean>(allKeys, false);
    setPrepDone(batch);
  }, [today]);

  useEffect(() => {
    loadExams();
  }, [loadExams, refreshKey]);

  const stopTimer = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setRunning(false);
  };
  const setTimerPreset = (mins: number) => {
    if (running) stopTimer();
    setPreset(mins);
    setTimerMins(mins);
    setTimerSecs(0);
  };

  const startTimer = () => {
    setRunning(true);
    intervalRef.current = setInterval(async () => {
      setTimerMins((m) => {
        setTimerSecs((prevS) => {
          if (prevS === 0) {
            if (m === 0) {
              stopTimer();
              (async () => {
                const cnt =
                  (await DB.get<number>("timer_sessions_" + today, 0)) + 1;
                await DB.set("timer_sessions_" + today, cnt);
                await DB.set("study_" + today, 1);
                setSessions(cnt);
                onToast("🎉 Session abgeschlossen! +1 Streak");
              })();
              return 0;
            }
            return 59;
          }
          return prevS - 1;
        });
        return m;
      });
      setTimerSecs((prevS) => {
        if (prevS === 0) {
          setTimerMins((m) => (m > 0 ? m - 1 : m));
        }
        return prevS;
      });
    }, 1000);
  };

  const resetTimer = () => {
    stopTimer();
    setTimerMins(preset);
    setTimerSecs(0);
  };

  const togglePrepDone = async (examId: number, date: string) => {
    const key = "prep_done_" + examId + "_" + date;
    const was = await DB.get<boolean>(key, false);
    await DB.set(key, !was);
    if (!was) {
      await DB.set("study_" + date, 1);
      onToast("✅ Super! Lerntag abgehakt!");
    }
    setPrepDone((prev) => ({ ...prev, [key]: !was }));
  };

  const deleteExam = async (id: number) => {
    if (!confirm("Lernplan löschen?")) return;
    const all = await DB.get<ExamPlan[]>("exam_plans", []);
    await DB.set(
      "exam_plans",
      all.filter((e) => e.id !== id),
    );
    loadExams();
    onToast("Lernplan gelöscht");
  };

  const pad = (n: number) => String(n).padStart(2, "0");
  const timerPct = (preset * 60 - (timerMins * 60 + timerSecs)) / (preset * 60);
  const R = 52,
    circ = 2 * Math.PI * R;

  return (
    <div style={{ paddingTop: 4, paddingBottom: 8 }}>
      <h1
        style={{
          fontSize: 22,
          fontWeight: 800,
          letterSpacing: "-0.5px",
          marginBottom: 14,
          marginTop: 4,
        }}
      >
        Lernen & Fokus
      </h1>
      <Tabs
        tabs={[
          { id: "plan", label: "Lernplan" },
          { id: "timer", label: "Fokus-Timer" },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === "plan" && (
        <Card>
          <CardTitle icon={GraduationCap}>Prüfungen & Tests</CardTitle>
          {exams.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              text="Keine Prüfungen eingetragen"
            />
          ) : (
            exams.map((exam) => {
              const d = new Date(exam.date + "T12:00:00");
              const diff = Math.ceil((d.getTime() - Date.now()) / 86400000);
              return (
                <div key={exam.id} style={{ marginBottom: 20 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: 10,
                    }}
                  >
                    <div>
                      <p
                        style={{
                          fontSize: 15,
                          fontWeight: 700,
                          letterSpacing: "-0.2px",
                        }}
                      >
                        {exam.subject}
                      </p>
                      <p
                        style={{
                          fontSize: 11,
                          color: "var(--text-secondary)",
                          marginTop: 2,
                        }}
                      >
                        {exam.type === "klausur" ? "Klausur" : "Test"} ·{" "}
                        {d.toLocaleDateString("de-DE")} · noch {diff}d
                      </p>
                    </div>
                    <button
                      onClick={() => deleteExam(exam.id)}
                      style={{
                        color: "var(--text-secondary)",
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        padding: 6,
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div
                    style={{ display: "flex", flexDirection: "column", gap: 6 }}
                  >
                    {exam.plan.map((p) => {
                      const key = "prep_done_" + exam.id + "_" + p.date;
                      const isDone = prepDone[key] ?? false;
                      const isToday = p.date === today;
                      const isPast = p.date < today;
                      return (
                        <div
                          key={p.date}
                          style={{
                            display: "flex",
                            gap: 12,
                            padding: "10px 12px",
                            background: isToday
                              ? "rgba(29,185,84,0.08)"
                              : "var(--bg-card2)",
                            borderRadius: "var(--radius-sm)",
                            border: `1px solid ${isToday ? "rgba(48,209,88,0.2)" : "var(--border-subtle)"}`,
                            alignItems: "flex-start",
                          }}
                        >
                          <div
                            style={{
                              width: 34,
                              height: 34,
                              borderRadius: "50%",
                              flexShrink: 0,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 13,
                              fontWeight: 700,
                              background: isToday
                                ? "var(--green-primary)"
                                : isDone && isPast
                                  ? "rgba(48,209,88,0.15)"
                                  : "var(--bg-pill)",
                              color: isToday
                                ? "white"
                                : isDone && isPast
                                  ? "var(--green-bright)"
                                  : "var(--text-secondary)",
                            }}
                          >
                            {p.dayNum}
                          </div>
                          <div style={{ flex: 1 }}>
                            <p style={{ fontSize: 13, fontWeight: 600 }}>
                              {p.title}
                            </p>
                            <p
                              style={{
                                fontSize: 11,
                                color: "var(--text-secondary)",
                                marginTop: 2,
                              }}
                            >
                              {p.date} · {p.desc}
                            </p>
                          </div>
                          <button
                            onClick={() => togglePrepDone(exam.id, p.date)}
                            style={{
                              width: 22,
                              height: 22,
                              borderRadius: "50%",
                              flexShrink: 0,
                              marginTop: 2,
                              border: `2px solid ${isDone ? "var(--green-bright)" : "var(--border)"}`,
                              background: isDone
                                ? "var(--green-bright)"
                                : "transparent",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            {isDone && (
                              <span
                                style={{
                                  color: "#000",
                                  fontSize: 10,
                                  fontWeight: 700,
                                }}
                              >
                                ✓
                              </span>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
          <AddButton onClick={onAddExam}>Klausur / Test eintragen</AddButton>
        </Card>
      )}

      {tab === "timer" && (
        <>
          <Card>
            <CardTitle icon={Timer}>Pomodoro-Timer</CardTitle>
            {/* Presets */}
            <div
              style={{
                display: "flex",
                gap: 8,
                marginBottom: 20,
                flexWrap: "wrap",
              }}
            >
              {[25, 45, 90, 5].map((m) => (
                <button
                  key={m}
                  onClick={() => setTimerPreset(m)}
                  style={{
                    padding: "7px 14px",
                    borderRadius: 100,
                    fontSize: 13,
                    fontWeight: 600,
                    border: `1.5px solid ${preset === m ? "var(--green-primary)" : "var(--border)"}`,
                    background:
                      preset === m ? "var(--green-soft)" : "transparent",
                    color:
                      preset === m
                        ? "var(--green-bright)"
                        : "var(--text-secondary)",
                    cursor: "pointer",
                    transition: "all 0.2s",
                  }}
                >
                  {m === 5 ? "5 Pause" : `${m} Min`}
                </button>
              ))}
            </div>
            {/* Ring Timer */}
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                marginBottom: 20,
              }}
            >
              <div style={{ position: "relative", width: 130, height: 130 }}>
                <svg width="130" height="130" viewBox="0 0 130 130">
                  <circle
                    cx="65"
                    cy="65"
                    r={R}
                    fill="none"
                    stroke="var(--bg-pill)"
                    strokeWidth="7"
                  />
                  <circle
                    cx="65"
                    cy="65"
                    r={R}
                    fill="none"
                    stroke={
                      running ? "var(--green-bright)" : "var(--green-primary)"
                    }
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={circ}
                    strokeDashoffset={circ * (1 - timerPct)}
                    transform="rotate(-90 65 65)"
                    style={{ transition: "stroke-dashoffset 0.9s linear" }}
                  />
                </svg>
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <span
                    style={{
                      fontSize: 30,
                      fontWeight: 800,
                      letterSpacing: "-1px",
                      color: running
                        ? "var(--green-bright)"
                        : "var(--text-primary)",
                    }}
                  >
                    {pad(timerMins)}:{pad(timerSecs)}
                  </span>
                  {running && (
                    <span
                      style={{
                        fontSize: 10,
                        color: "var(--green-bright)",
                        marginTop: 2,
                      }}
                      className="animate-pulse-green"
                    >
                      ● FOKUS
                    </span>
                  )}
                </div>
              </div>
            </div>
            {/* Controls */}
            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={running ? stopTimer : startTimer}
                style={{
                  flex: 1,
                  padding: "14px 0",
                  background: running
                    ? "rgba(255,69,58,0.15)"
                    : "var(--green-primary)",
                  border: `1px solid ${running ? "rgba(255,69,58,0.3)" : "transparent"}`,
                  borderRadius: "var(--radius-md)",
                  color: running ? "var(--red)" : "white",
                  fontSize: 15,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {running ? "⏸ Pause" : "▶ Start"}
              </button>
              <button
                onClick={resetTimer}
                style={{
                  flex: 1,
                  padding: "14px 0",
                  background: "var(--bg-card2)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-md)",
                  color: "var(--text-secondary)",
                  fontSize: 15,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                ↺ Reset
              </button>
            </div>
            <p
              style={{
                fontSize: 12,
                color: "var(--text-secondary)",
                textAlign: "center",
                marginTop: 12,
              }}
            >
              Sessions heute:{" "}
              <strong style={{ color: "var(--green-bright)" }}>
                {sessions}
              </strong>
            </p>
          </Card>
          <Card>
            <CardTitle icon={Lightbulb} iconColor="var(--yellow)">
              Fokus-Tipps
            </CardTitle>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {FOCUS_TIPS.map((t, i) => (
                <div
                  key={i}
                  style={{
                    background: "var(--bg-card2)",
                    borderRadius: "var(--radius-sm)",
                    padding: "12px 12px 12px 14px",
                    borderLeft: `3px solid ${t.color}`,
                    border: "1px solid var(--border-subtle)",
                    borderLeftWidth: 3,
                    borderLeftStyle: "solid",
                    borderLeftColor: t.color,
                  }}
                >
                  <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
                    {t.title}
                  </p>
                  <p
                    style={{
                      fontSize: 12,
                      color: "var(--text-secondary)",
                      lineHeight: 1.6,
                    }}
                  >
                    {t.desc}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
