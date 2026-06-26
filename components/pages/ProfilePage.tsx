"use client";
import { useState, useEffect, useCallback } from "react";
import { Card, CardTitle } from "@/components/ui/Card";
import { AddButton } from "@/components/ui/AddButton";
import { EmptyState } from "@/components/ui/EmptyState";
import * as DB from "@/lib/db";
import { computeStreak } from "@/lib/streaks";
import type { LongGoal } from "@/lib/types";
import { User, BarChart2, Trophy, Trash2 } from "lucide-react";

interface Props {
  onAddLongGoal: () => void;
  onToast: (msg: string) => void;
  refreshKey: number;
}

export function ProfilePage({ onAddLongGoal, onToast, refreshKey }: Props) {
  const [name, setName] = useState("");
  const [klass, setKlass] = useState("11. Klasse");
  const [kcal, setKcal] = useState("2500");
  const [protein, setProtein] = useState("150");
  const [longGoals, setLongGoals] = useState<LongGoal[]>([]);
  const [stats, setStats] = useState({
    trainStreak: 0,
    waterStreak: 0,
    studyDays: 0,
    events: 0,
  });

  const load = useCallback(async () => {
    const scalarKeys = [
      "profile_name",
      "profile_class",
      "profile_kcal",
      "profile_protein",
      "long_goals",
      "events",
    ];
    const [scalars, workoutMap, waterMap, studyMap] = await Promise.all([
      DB.getMany<unknown>(scalarKeys, null),
      DB.getByPrefix<number>("workout_"),
      DB.getByPrefix<number>("water_"),
      DB.getByPrefix<number>("study_"),
    ]);
    setName((scalars["profile_name"] as string) ?? "");
    setKlass((scalars["profile_class"] as string) ?? "11. Klasse");
    setKcal(String((scalars["profile_kcal"] as number) ?? 2500));
    setProtein(String((scalars["profile_protein"] as number) ?? 150));
    setLongGoals((scalars["long_goals"] as LongGoal[]) ?? []);
    const evs = (scalars["events"] as unknown[]) ?? [];
    let studyDays = 0;
    for (let i = 0; i < 30; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = "study_" + d.toISOString().split("T")[0];
      if (studyMap[key]) studyDays++;
    }
    setStats({
      trainStreak: computeStreak(workoutMap, "workout_", 1),
      waterStreak: computeStreak(waterMap, "water_", 8),
      studyDays,
      events: evs.length,
    });
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const save = async () => {
    await Promise.all([
      DB.set("profile_kcal", parseInt(kcal) || 2500),
      DB.set("profile_protein", parseInt(protein) || 150),
    ]);
    onToast("✅ Profil gespeichert!");
  };

  const toggleLongGoal = async (id: number) => {
    const updated = longGoals.map((g) =>
      g.id === id ? { ...g, done: !g.done } : g,
    );
    await DB.set("long_goals", updated);
    setLongGoals(updated);
  };

  const deleteLongGoal = async (id: number) => {
    const updated = longGoals.filter((g) => g.id !== id);
    await DB.set("long_goals", updated);
    setLongGoals(updated);
  };

  const inputStyle = {
    width: "100%",
    background: "var(--bg-input)",
    border: "1px solid var(--border)",
    borderRadius: "var(--radius-sm)",
    color: "var(--text-primary)",
    padding: "10px 13px",
    fontSize: 14,
    fontFamily: "var(--font)",
    outline: "none",
  } as const;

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
        Mein Profil
      </h1>

      <Card>
        <CardTitle icon={User}>Einstellungen</CardTitle>
        {/* Avatar row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            marginBottom: 18,
            padding: "12px 14px",
            background: "var(--bg-card2)",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--border-subtle)",
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: "50%",
              background:
                "linear-gradient(135deg, var(--green-primary), var(--green-deep))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontWeight: 800,
              fontSize: 20,
              flexShrink: 0,
            }}
          >
            {name.charAt(0).toUpperCase() || "?"}
          </div>
          <div>
            <p style={{ fontSize: 15, fontWeight: 700 }}>
              {name || "Unbekannt"}
            </p>
            <p
              style={{
                fontSize: 12,
                color: "var(--text-secondary)",
                marginTop: 2,
              }}
            >
              {klass}
            </p>
          </div>
        </div>
        {/* Macro settings */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div>
            <label
              style={{
                display: "block",
                fontSize: 12,
                color: "var(--text-secondary)",
                marginBottom: 7,
                fontWeight: 500,
              }}
            >
              Kalorienziel
            </label>
            <input
              type="number"
              placeholder="2500"
              value={kcal}
              onChange={(e) => setKcal(e.target.value)}
              style={inputStyle}
            />
          </div>
          <div>
            <label
              style={{
                display: "block",
                fontSize: 12,
                color: "var(--text-secondary)",
                marginBottom: 7,
                fontWeight: 500,
              }}
            >
              Protein (g/Tag)
            </label>
            <input
              type="number"
              placeholder="150"
              value={protein}
              onChange={(e) => setProtein(e.target.value)}
              style={inputStyle}
            />
          </div>
        </div>
        <button
          onClick={save}
          style={{
            width: "100%",
            padding: "13px 0",
            background: "var(--green-primary)",
            border: "none",
            borderRadius: "var(--radius-md)",
            color: "white",
            fontSize: 15,
            fontWeight: 700,
            cursor: "pointer",
            fontFamily: "var(--font)",
          }}
        >
          Speichern
        </button>
      </Card>

      <Card>
        <CardTitle icon={BarChart2}>Gesamtübersicht</CardTitle>
        {[
          { label: "Trainings-Streak", val: `${stats.trainStreak} Tage 🔥` },
          { label: "Wasser-Streak", val: `${stats.waterStreak} Tage 💧` },
          { label: "Gelernte Tage (30T)", val: `${stats.studyDays} / 30` },
          { label: "Eingetragene Termine", val: stats.events },
        ].map(({ label, val }, i, arr) => (
          <div
            key={label}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "11px 0",
              borderBottom:
                i < arr.length - 1 ? "1px solid var(--border-subtle)" : "none",
            }}
          >
            <span style={{ fontSize: 14 }}>{label}</span>
            <span
              style={{
                fontSize: 14,
                fontWeight: 700,
                color: "var(--green-bright)",
              }}
            >
              {val}
            </span>
          </div>
        ))}
      </Card>

      <Card>
        <CardTitle icon={Trophy} iconColor="var(--yellow)">
          Langzeitziele
        </CardTitle>
        {longGoals.length === 0 ? (
          <EmptyState icon={Trophy} text="Noch keine Langzeitziele" />
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 6,
              marginBottom: 10,
            }}
          >
            {longGoals.map((g) => (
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
                  onClick={() => toggleLongGoal(g.id)}
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 6,
                    flexShrink: 0,
                    border: `2px solid ${g.done ? "var(--green-bright)" : "var(--border)"}`,
                    background: g.done ? "var(--green-bright)" : "transparent",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {g.done && (
                    <span
                      style={{ color: "#000", fontSize: 10, fontWeight: 700 }}
                    >
                      ✓
                    </span>
                  )}
                </button>
                <div style={{ flex: 1 }}>
                  <p
                    style={{
                      fontSize: 13,
                      textDecoration: g.done ? "line-through" : "none",
                      color: g.done
                        ? "var(--text-tertiary)"
                        : "var(--text-primary)",
                    }}
                  >
                    {g.text}
                  </p>
                  <p
                    style={{
                      fontSize: 11,
                      color: "var(--text-tertiary)",
                      marginTop: 2,
                    }}
                  >
                    {g.cat}
                  </p>
                </div>
                <button
                  onClick={() => deleteLongGoal(g.id)}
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
        <AddButton onClick={onAddLongGoal}>Langzeitziel hinzufügen</AddButton>
      </Card>

      <div style={{ textAlign: "center", padding: "8px 0 4px" }}>
        <p
          style={{
            fontSize: 12,
            color: "var(--text-tertiary)",
            lineHeight: 1.7,
          }}
        >
          Daten werden lokal auf deinem Gerät gespeichert (IndexedDB).
        </p>
      </div>
    </div>
  );
}
