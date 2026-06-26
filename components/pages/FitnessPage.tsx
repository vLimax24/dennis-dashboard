"use client";
import { useState, useEffect, useCallback, useMemo } from "react";
import { Card, CardTitle } from "@/components/ui/Card";
import { AddButton } from "@/components/ui/AddButton";
import { Tabs } from "@/components/ui/Tabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { StreakGrid } from "@/components/ui/StreakGrid";
import * as DB from "@/lib/db";
import { computeStreak } from "@/lib/streaks";
import type {
  Workout,
  FootballEntry,
  FootballGoal,
  FoodEntry,
} from "@/lib/types";
import {
  Dumbbell,
  TrendingUp,
  Goal,
  Apple,
  Info,
  Trash2,
  Zap,
  Flame,
  Activity,
  Trophy,
  Footprints,
  Bike,
} from "lucide-react";

interface StravaActivity {
  id: number;
  name: string;
  distance: number;
  moving_time: number;
  type: string;
  start_date: string;
  average_speed: number; // Added for Pace calculation
  pr_count?: number; // Native Strava field for segment PRs
}

interface Props {
  onAddWorkout: () => void;
  onAddFootball: () => void;
  onAddFootballGoal: () => void;
  onAddFood: () => void;
  onToast: (msg: string) => void;
  refreshKey: number;
}

const NUTRITION_TIPS = [
  {
    color: "#2DD4BF",
    title: "🧠 Gehirnfood fürs Lernen",
    desc: "Nüsse, Beeren, Eier, Fisch und dunkle Schokolade verbessern Konzentration und Gedächtnis.",
  },
  {
    color: "var(--green-bright)",
    title: "⚽ Pre-Game Nutrition",
    desc: "3-4h vor dem Spiel: kohlenhydratreiche Mahlzeit (Pasta, Reis). 1h vorher: leichter Snack mit Banane.",
  },
];

// Helper to calculate pace (min/km) from m/s
function formatPace(metersPerSecond: number): string {
  if (!metersPerSecond || metersPerSecond === 0) return "--:--";
  const totalSecondsPerKm = 1000 / metersPerSecond;
  const minutes = Math.floor(totalSecondsPerKm / 60);
  const seconds = Math.floor(totalSecondsPerKm % 60);
  return `${minutes}:${seconds < 10 ? "0" : ""}${seconds} /km`;
}

export function FitnessPage({
  onAddWorkout,
  onAddFootball,
  onAddFootballGoal,
  onAddFood,
  onToast,
  refreshKey,
}: Props) {
  const today = DB.getToday();
  const [tab, setTab] = useState("training");
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [fbEntries, setFbEntries] = useState<FootballEntry[]>([]);
  const [fbGoals, setFbGoals] = useState<FootballGoal[]>([]);
  const [foods, setFoods] = useState<FoodEntry[]>([]);
  const [workoutStreak, setWorkoutStreak] = useState(0);
  const [workoutMap, setWorkoutMap] = useState<Record<string, number>>({});
  const [profileKcal, setProfileKcal] = useState(2500);
  const [profileProt, setProfileProt] = useState(150);
  const [pushupStreak, setPushupStreak] = useState(0);
  const [pushupAllTime, setPushupAllTime] = useState(0);
  const [pushupMap, setPushupMap] = useState<Record<string, number>>({});

  // Fixed and expanded Strava State variables
  const [stravaActivities, setStravaActivities] = useState<StravaActivity[]>(
    [],
  );
  const [ytdRunDistance, setYtdRunDistance] = useState(0);
  const [ytdRideDistance, setYtdRideDistance] = useState(0);
  const [loadingStrava, setLoadingStrava] = useState(false);

  // Compute dynamic weekly distances derived from live strava data context
  const { currentWeeklyRunKm, currentWeeklyRideKm } = useMemo(() => {
    const startOfWeek = new Date();
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1); // Adjust to find Monday
    startOfWeek.setDate(diff);
    startOfWeek.setHours(0, 0, 0, 0);

    let runMeters = 0;
    let rideMeters = 0;

    stravaActivities.forEach((act) => {
      const actDate = new Date(act.start_date);
      if (actDate >= startOfWeek) {
        if (act.type === "Run") {
          runMeters += act.distance;
        } else if (act.type === "Ride") {
          rideMeters += act.distance;
        }
      }
    });

    return {
      currentWeeklyRunKm: parseFloat((runMeters / 1000).toFixed(2)),
      currentWeeklyRideKm: parseFloat((rideMeters / 1000).toFixed(2)),
    };
  }, [stravaActivities]);

  const load = useCallback(async () => {
    const scalarKeys = [
      "workouts_" + today,
      "football_entries",
      "football_goals",
      "food_" + today,
      "profile_kcal",
      "profile_protein",
    ];
    const [scalars, wMap, pMap] = await Promise.all([
      DB.getMany<unknown>(scalarKeys, null),
      DB.getByPrefix<number>("workout_"),
      DB.getByPrefix<number>("pushups_"),
    ]);
    setWorkouts((scalars["workouts_" + today] as Workout[]) ?? []);
    setFbEntries((scalars["football_entries"] as FootballEntry[]) ?? []);
    setFbGoals((scalars["football_goals"] as FootballGoal[]) ?? []);
    setFoods((scalars["food_" + today] as FoodEntry[]) ?? []);
    setWorkoutMap(wMap);
    setWorkoutStreak(computeStreak(wMap, "workout_", 1));
    setProfileKcal((scalars["profile_kcal"] as number) ?? 2500);
    setProfileProt((scalars["profile_protein"] as number) ?? 150);
    setPushupMap(pMap);
    setPushupAllTime(
      Object.values(pMap).reduce((s, v) => s + (v as number), 0),
    );
    const goalMap: Record<string, number> = {};
    for (const [k, v] of Object.entries(pMap))
      goalMap[k] = (v as number) >= 100 ? 1 : 0;
    setPushupStreak(computeStreak(goalMap, "pushups_", 1));
  }, [today]);

  const loadStrava = useCallback(async () => {
    setLoadingStrava(true);
    try {
      const res = await fetch("/api/strava");
      if (res.ok) {
        const data = await res.json();
        if (data && data.activities) {
          setStravaActivities(data.activities);
          setYtdRunDistance(data.ytdRunDistance ?? 0);
          setYtdRideDistance(data.ytdRideDistance ?? 0);
        } else if (Array.isArray(data)) {
          setStravaActivities(data);
        }
      }
    } catch (e) {
      console.error("Fehler beim Laden der Strava Daten", e);
    } finally {
      setLoadingStrava(false);
    }
  }, []);

  useEffect(() => {
    load();
    loadStrava();
  }, [load, loadStrava, refreshKey]);

  const deleteWorkout = async (id: number) => {
    const updated = workouts.filter((w) => w.id !== id);
    await DB.set("workouts_" + today, updated);
    if (!updated.length) await DB.set("workout_" + today, 0);
    setWorkouts(updated);
  };

  const deleteFood = async (id: number) => {
    const updated = foods.filter((f) => f.id !== id);
    await DB.set("food_" + today, updated);
    setFoods(updated);
  };

  const toggleFbGoal = async (id: number) => {
    const updated = fbGoals.map((g) =>
      g.id === id ? { ...g, done: !g.done } : g,
    );
    await DB.set("football_goals", updated);
    setFbGoals(updated);
  };

  const deleteFbGoal = async (id: number) => {
    const updated = fbGoals.filter((g) => g.id !== id);
    await DB.set("football_goals", updated);
    setFbGoals(updated);
  };

  const macros = {
    kcal: {
      val: foods.reduce((s, f) => s + f.kcal, 0),
      goal: profileKcal,
      color: "var(--orange)",
      label: "Kalorien",
      unit: "",
    },
    prot: {
      val: foods.reduce((s, f) => s + f.prot, 0),
      goal: profileProt,
      color: "var(--blue)",
      label: "Protein",
      unit: "g",
    },
    carb: {
      val: foods.reduce((s, f) => s + f.carb, 0),
      goal: 300,
      color: "var(--yellow)",
      label: "Kohlenhydrate",
      unit: "g",
    },
    fat: {
      val: foods.reduce((s, f) => s + f.fat, 0),
      goal: 80,
      color: "var(--pink)",
      label: "Fett",
      unit: "g",
    },
  };

  const games = fbEntries.filter((e) => e.type === "Spiel");
  const trainings = fbEntries.filter((e) => e.type === "Training");

  const statRow = (label: string, val: React.ReactNode) => (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "10px 0",
        borderBottom: "1px solid var(--border-subtle)",
      }}
    >
      <span style={{ fontSize: 14 }}>{label}</span>
      <span
        style={{ fontSize: 14, fontWeight: 700, color: "var(--green-bright)" }}
      >
        {val}
      </span>
    </div>
  );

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
        Fitness & Sport
      </h1>
      <Tabs
        tabs={[
          { id: "training", label: "Training" },
          { id: "fussball", label: "Fußball" },
          { id: "nutrition", label: "Ernährung" },
          { id: "strava", label: "Strava" },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === "training" && (
        <>
          <Card>
            <CardTitle icon={Dumbbell}>Heutiges Training</CardTitle>
            {workouts.length === 0 ? (
              <EmptyState icon={Dumbbell} text="Noch kein Training heute" />
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  marginBottom: 10,
                }}
              >
                {workouts.map((w) => (
                  <div
                    key={w.id}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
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
                        background: "var(--green-bright)",
                        flexShrink: 0,
                        marginTop: 5,
                      }}
                    />
                    <div style={{ flex: 1 }}>
                      <p style={{ fontSize: 13, fontWeight: 500 }}>{w.type}</p>
                      <p
                        style={{
                          fontSize: 11,
                          color: "var(--text-secondary)",
                          marginTop: 2,
                        }}
                      >
                        {w.dur} Min{w.note ? ` · ${w.note}` : ""}
                      </p>
                    </div>
                    <button
                      onClick={() => deleteWorkout(w.id)}
                      style={{
                        color: "var(--text-tertiary)",
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        padding: 4,
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <AddButton onClick={onAddWorkout}>Training loggen</AddButton>
          </Card>

          <Card>
            <CardTitle icon={TrendingUp}>Trainingsstreak</CardTitle>
            <StreakGrid
              prefix="workout_"
              target={1}
              color="#30D158"
              prefetchedMap={workoutMap}
            />
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginTop: 10,
              }}
            >
              <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                Aktueller Streak
              </span>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: "var(--green-bright)",
                }}
              >
                {workoutStreak} Tage
              </span>
            </div>
          </Card>

          <Card>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 12,
              }}
            >
              <CardTitle icon={Zap}>Liegestütze</CardTitle>
              {pushupStreak > 0 && (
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
                  <Flame size={12} /> {pushupStreak}d
                </span>
              )}
            </div>
            <StreakGrid
              prefix="pushups_"
              target={100}
              color="#FF9F0A"
              prefetchedMap={pushupMap}
            />
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 10,
                marginTop: 12,
              }}
            >
              {[
                { val: pushupAllTime.toLocaleString(), label: "All-Time" },
                { val: pushupStreak, label: "Streak (Tage)" },
              ].map(({ val, label }) => (
                <div
                  key={label}
                  style={{
                    background: "var(--bg-card2)",
                    borderRadius: "var(--radius-sm)",
                    padding: 12,
                    textAlign: "center",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <p
                    style={{
                      fontSize: 22,
                      fontWeight: 800,
                      color: "var(--orange)",
                    }}
                  >
                    {val}
                  </p>
                  <p
                    style={{
                      fontSize: 10,
                      color: "var(--text-tertiary)",
                      marginTop: 4,
                    }}
                  >
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}

      {tab === "fussball" && (
        <>
          <Card>
            <CardTitle icon={Goal}>Saison-Stats</CardTitle>
            {statRow("Spiele", games.length)}
            {statRow(
              "Tore",
              games.reduce((s, e) => s + e.goals, 0),
            )}
            {statRow(
              "Assists",
              games.reduce((s, e) => s + e.assists, 0),
            )}
            {statRow("Trainingseinheiten", trainings.length)}
            {fbEntries
              .slice(-3)
              .reverse()
              .map((e) => (
                <div
                  key={e.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 0",
                    borderBottom: "1px solid var(--border-subtle)",
                  }}
                >
                  <span
                    style={{ fontSize: 12, color: "var(--text-secondary)" }}
                  >
                    {e.date} · {e.type}
                  </span>
                  <span
                    style={{ fontSize: 12, color: "var(--text-secondary)" }}
                  >
                    {e.goals}T {e.assists}A{e.note ? ` · ${e.note}` : ""}
                  </span>
                </div>
              ))}
            <div style={{ marginTop: 10 }}>
              <AddButton onClick={onAddFootball}>
                Spiel/Training eintragen
              </AddButton>
            </div>
          </Card>

          <Card>
            <CardTitle icon={Goal}>Fußball-Ziele</CardTitle>
            {fbGoals.length === 0 ? (
              <EmptyState icon={Goal} text="Noch keine Ziele" />
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  marginBottom: 10,
                }}
              >
                {fbGoals.map((g) => (
                  <div
                    key={g.id}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 12,
                      padding: "10px 12px",
                      borderRadius: "var(--radius-sm)",
                      background: "var(--bg-card2)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <button
                      onClick={() => toggleFbGoal(g.id)}
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: 6,
                        flexShrink: 0,
                        border: `2px solid ${g.done ? "var(--green-bright)" : "var(--border)"}`,
                        background: g.done
                          ? "var(--green-bright)"
                          : "transparent",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {g.done && (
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
                    <p
                      style={{
                        flex: 1,
                        fontSize: 13,
                        textDecoration: g.done ? "line-through" : "none",
                        color: g.done
                          ? "var(--text-tertiary)"
                          : "var(--text-primary)",
                      }}
                    >
                      {g.text}
                    </p>
                    <button
                      onClick={() => deleteFbGoal(g.id)}
                      style={{
                        color: "var(--text-tertiary)",
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        padding: 4,
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <AddButton onClick={onAddFootballGoal}>Ziel hinzufügen</AddButton>
          </Card>
        </>
      )}

      {tab === "nutrition" && (
        <>
          <Card>
            <CardTitle icon={Apple} iconColor="var(--green-bright)">
              Makros heute
            </CardTitle>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 10,
                marginBottom: 16,
              }}
            >
              {Object.entries(macros).map(
                ([key, { val, goal, color, label, unit }]) => (
                  <div
                    key={key}
                    style={{ display: "flex", alignItems: "center", gap: 10 }}
                  >
                    <span
                      style={{
                        fontSize: 12,
                        width: 100,
                        color: "var(--text-secondary)",
                        flexShrink: 0,
                      }}
                    >
                      {label}
                    </span>
                    <div
                      style={{
                        flex: 1,
                        height: 6,
                        background: "var(--bg-pill)",
                        borderRadius: 3,
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width:
                            Math.min(100, Math.round((val / goal) * 100)) + "%",
                          background: color,
                          borderRadius: 3,
                          transition: "width 0.5s",
                        }}
                      />
                    </div>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        color: "var(--text-secondary)",
                        width: 72,
                        textAlign: "right",
                        flexShrink: 0,
                      }}
                    >
                      {val}/{goal}
                      {unit}
                    </span>
                  </div>
                ),
              )}
            </div>
            {foods.length === 0 ? (
              <EmptyState icon={Apple} text="Noch keine Mahlzeiten" />
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  marginBottom: 10,
                }}
              >
                {foods.map((f) => (
                  <div
                    key={f.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "10px 12px",
                      borderRadius: "var(--radius-sm)",
                      background: "var(--bg-card2)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 500 }}>{f.name}</p>
                      <p
                        style={{
                          fontSize: 11,
                          color: "var(--text-secondary)",
                          marginTop: 2,
                        }}
                      >
                        {f.kcal}kcal · P:{f.prot}g K:{f.carb}g F:{f.fat}g
                      </p>
                    </div>
                    <button
                      onClick={() => deleteFood(f.id)}
                      style={{
                        color: "var(--text-tertiary)",
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        padding: 4,
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <AddButton onClick={onAddFood}>Mahlzeit eintragen</AddButton>
          </Card>

          <Card>
            <CardTitle icon={Info} iconColor="var(--yellow)">
              Ernährungs-Tipps
            </CardTitle>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {NUTRITION_TIPS.map((t, i) => (
                <div
                  key={i}
                  style={{
                    background: "var(--bg-card2)",
                    borderRadius: "var(--radius-sm)",
                    padding: "12px 12px 12px 14px",
                    border: "1px solid var(--border-subtle)",
                    borderLeft: `3px solid ${t.color}`,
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

      {tab === "strava" && (
        <Card>
          <CardTitle icon={Activity} iconColor="#FC4C02">
            Strava Dashboard
          </CardTitle>

          {/* Connected YTD Stats Banner */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 10,
              marginBottom: 16,
              background: "var(--bg-card2)",
              padding: 10,
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <div style={{ textAlign: "center" }}>
              <span
                style={{
                  fontSize: 10,
                  color: "var(--text-tertiary)",
                  display: "block",
                }}
              >
                Laufen {new Date().getFullYear()}
              </span>
              <span
                style={{
                  fontSize: 16,
                  fontWeight: 800,
                  color: "var(--green-bright)",
                }}
              >
                {(ytdRunDistance / 1000).toFixed(0)} km
              </span>
            </div>
            <div style={{ textAlign: "center" }}>
              <span
                style={{
                  fontSize: 10,
                  color: "var(--text-tertiary)",
                  display: "block",
                }}
              >
                Rad {new Date().getFullYear()}
              </span>
              <span
                style={{ fontSize: 16, fontWeight: 800, color: "var(--blue)" }}
              >
                {(ytdRideDistance / 1000).toFixed(0)} km
              </span>
            </div>
          </div>

          {/* Wochenziele / Micro Progress Bars */}
          <div
            style={{
              marginBottom: 20,
              padding: 12,
              background: "var(--bg-card2)",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border-subtle)",
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: "var(--text-secondary)",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
              }}
            >
              Wochenziele
            </span>

            {/* Laufen Goal */}
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 12,
                  marginBottom: 4,
                }}
              >
                <span
                  style={{
                    fontWeight: 500,
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Footprints
                    size={14}
                    className="text-orange-500"
                    style={{ color: "#FC4C02" }}
                  />
                  Laufen
                </span>
                <span
                  style={{ fontWeight: 600, color: "var(--text-secondary)" }}
                >
                  {currentWeeklyRunKm}{" "}
                  <span style={{ fontSize: 11, fontWeight: 400 }}>/ 20 km</span>
                </span>
              </div>
              <div
                style={{
                  height: 6,
                  background: "var(--bg-pill)",
                  borderRadius: 3,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${Math.min(100, (currentWeeklyRunKm / 20) * 100)}%`,
                    background: "#FC4C02",
                    borderRadius: 3,
                    transition: "width 0.4s ease-out",
                  }}
                />
              </div>
            </div>

            {/* Radfahren Goal */}
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 12,
                  marginBottom: 4,
                }}
              >
                <span
                  style={{
                    fontWeight: 500,
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Bike
                    size={14}
                    className="text-blue-500"
                    style={{ color: "var(--blue)" }}
                  />
                  Radfahren
                </span>
                <span
                  style={{ fontWeight: 600, color: "var(--text-secondary)" }}
                >
                  {currentWeeklyRideKm}{" "}
                  <span style={{ fontSize: 11, fontWeight: 400 }}>/ 50 km</span>
                </span>
              </div>
              <div
                style={{
                  height: 6,
                  background: "var(--bg-pill)",
                  borderRadius: 3,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${Math.min(100, (currentWeeklyRideKm / 50) * 100)}%`,
                    background: "var(--blue)",
                    borderRadius: 3,
                    transition: "width 0.4s ease-out",
                  }}
                />
              </div>
            </div>
          </div>

          {loadingStrava ? (
            <p
              style={{
                fontSize: 13,
                color: "var(--text-secondary)",
                textAlign: "center",
                padding: "20px 0",
              }}
            >
              Lade letzte Aktivitäten...
            </p>
          ) : stravaActivities.length === 0 ? (
            <EmptyState
              icon={Activity}
              text="Keine Strava Aktivitäten gefunden"
            />
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
                marginBottom: 10,
              }}
            >
              {stravaActivities.map((act) => {
                const isPr = act.pr_count && act.pr_count > 0;

                return (
                  <div
                    key={act.id}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      padding: "12px",
                      borderRadius: "var(--radius-sm)",
                      background: "var(--bg-card2)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: 4,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: "#FC4C02",
                        }}
                      >
                        {act.type}
                      </span>
                      <span
                        style={{ fontSize: 11, color: "var(--text-tertiary)" }}
                      >
                        {new Date(act.start_date).toLocaleDateString("de-DE")}
                      </span>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        marginBottom: 6,
                        flexWrap: "wrap",
                      }}
                    >
                      <p style={{ fontSize: 14, fontWeight: 600, margin: 0 }}>
                        {act.name}
                      </p>

                      {/* Dynamic PR Badge rendering without layout trailing zero leakages */}
                      {isPr ? (
                        <span
                          style={{
                            background: "rgba(252, 76, 2, 0.15)",
                            color: "#FC4C02",
                            padding: "1px 6px",
                            borderRadius: 4,
                            fontSize: 10,
                            fontWeight: 700,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 3,
                          }}
                        >
                          <Trophy size={10} />
                          {act.pr_count} PR{act.pr_count! > 1 ? "s" : ""}
                        </span>
                      ) : null}
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr 1fr",
                        gap: 4,
                      }}
                    >
                      <div>
                        <span
                          style={{
                            fontSize: 10,
                            color: "var(--text-tertiary)",
                            display: "block",
                          }}
                        >
                          Distanz
                        </span>
                        <span
                          style={{
                            fontSize: 13,
                            fontWeight: 700,
                            color: "var(--green-bright)",
                          }}
                        >
                          {(act.distance / 1000).toFixed(2)} km
                        </span>
                      </div>
                      <div>
                        <span
                          style={{
                            fontSize: 10,
                            color: "var(--text-tertiary)",
                            display: "block",
                          }}
                        >
                          Pace
                        </span>
                        <span
                          style={{
                            fontSize: 13,
                            fontWeight: 700,
                            color: "var(--orange)",
                          }}
                        >
                          {formatPace(act.average_speed)}
                        </span>
                      </div>
                      <div>
                        <span
                          style={{
                            fontSize: 10,
                            color: "var(--text-tertiary)",
                            display: "block",
                          }}
                        >
                          Dauer
                        </span>
                        <span
                          style={{
                            fontSize: 13,
                            fontWeight: 700,
                            color: "var(--blue)",
                          }}
                        >
                          {Math.round(act.moving_time / 60)} Min
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
