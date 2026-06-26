"use client";

interface Tab {
  id: string;
  label: string;
}

interface TabsProps {
  tabs: Tab[];
  active: string;
  onChange: (id: string) => void;
}

export function Tabs({ tabs, active, onChange }: TabsProps) {
  return (
    <div
      className="flex gap-1 mb-4 p-1"
      style={{
        background: "var(--bg-card2)",
        borderRadius: "var(--radius-md)",
        border: "1px solid var(--border-subtle)",
      }}
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          style={{
            flex: 1,
            padding: "8px 6px",
            borderRadius: 10,
            fontSize: 13,
            fontWeight: 600,
            fontFamily: "var(--font)",
            border: "none",
            cursor: "pointer",
            transition: "all 0.2s",
            background: active === tab.id ? "var(--bg-card)" : "transparent",
            color:
              active === tab.id
                ? "var(--text-primary)"
                : "var(--text-secondary)",
            boxShadow: active === tab.id ? "0 1px 4px rgba(0,0,0,0.3)" : "none",
          }}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
