"use client";

interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  if (!message) return null;
  return (
    <div
      className="fixed bottom-24 left-1/2 z-[200] animate-fade-up"
      style={{
        transform: "translateX(-50%)",
        background: "var(--bg-card2)",
        border: "1px solid var(--border-green)",
        borderRadius: 100,
        padding: "10px 18px",
        color: "var(--text-primary)",
        fontSize: 14,
        fontWeight: 600,
        boxShadow: "0 4px 24px rgba(0,0,0,0.5), 0 0 0 1px var(--border-green)",
        whiteSpace: "nowrap",
        display: "flex",
        alignItems: "center",
        gap: 8,
      }}
    >
      <span
        style={{
          width: 7,
          height: 7,
          borderRadius: "50%",
          background: "var(--green-bright)",
          display: "inline-block",
          flexShrink: 0,
        }}
      />
      {message}
    </div>
  );
}
