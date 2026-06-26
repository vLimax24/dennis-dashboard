"use client";
import { useEffect, useState } from "react";
import { getStreakGridData, computeStreakGridData } from "@/lib/streaks";

interface StreakGridProps {
  prefix: string;
  target: number;
  color: string;
  prefetchedMap?: Record<string, number>;
}

export function StreakGrid({
  prefix,
  target,
  color,
  prefetchedMap,
}: StreakGridProps) {
  const [cells, setCells] = useState<{ val: number; date: string }[]>([]);

  useEffect(() => {
    if (prefetchedMap) {
      setCells(computeStreakGridData(prefetchedMap, prefix));
    } else {
      getStreakGridData(prefix, target).then(setCells);
    }
  }, [prefix, target, prefetchedMap]);

  if (!cells.length)
    return (
      <div
        style={{
          height: 48,
          background: "var(--bg-card2)",
          borderRadius: "var(--radius-sm)",
          animation: "pulse 1.5s ease-in-out infinite",
        }}
      />
    );

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(13, 1fr)",
        gap: 4,
      }}
    >
      {cells.map(({ val, date }) => {
        const isDone = val >= target;
        const isPartial = val > 0 && !isDone;
        return (
          <div
            key={date}
            title={`${date}: ${isDone ? "✓" : `${val}/${target}`}`}
            style={{
              aspectRatio: "1",
              borderRadius: 5,
              background: isDone
                ? color
                : isPartial
                  ? color + "44"
                  : "var(--bg-pill)",
              cursor: "pointer",
              transition: "transform 0.15s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "scale(1.2)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "scale(1)";
            }}
          />
        );
      })}
    </div>
  );
}
