"use client";
import { ReactNode } from "react";
import { Plus } from "lucide-react";

interface AddButtonProps {
  onClick: () => void;
  children?: ReactNode;
  className?: string;
}

export function AddButton({
  onClick,
  children,
  className = "",
}: AddButtonProps) {
  return (
    <button
      onClick={onClick}
      className={className}
      style={{
        width: "100%",
        padding: "12px 16px",
        background: "transparent",
        border: "1.5px dashed var(--border)",
        borderRadius: "var(--radius-md)",
        color: "var(--text-tertiary)",
        fontSize: 14,
        fontWeight: 500,
        fontFamily: "var(--font)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        cursor: "pointer",
        transition: "all 0.2s",
      }}
      onMouseEnter={(e) => {
        const t = e.currentTarget;
        t.style.borderColor = "var(--green-primary)";
        t.style.color = "var(--green-bright)";
        t.style.background = "var(--green-soft)";
      }}
      onMouseLeave={(e) => {
        const t = e.currentTarget;
        t.style.borderColor = "var(--border)";
        t.style.color = "var(--text-tertiary)";
        t.style.background = "transparent";
      }}
    >
      <Plus size={14} strokeWidth={2.5} />
      {children}
    </button>
  );
}
