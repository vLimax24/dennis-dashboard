import { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

interface CardProps {
  children: ReactNode;
  className?: string;
  glow?: boolean;
}

export function Card({ children, className = "", glow = false }: CardProps) {
  return (
    <div
      className={`rounded-[18px] p-4 mb-3 ${className}`}
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
        boxShadow: glow
          ? "0 0 0 1px var(--border-green), 0 0 20px var(--green-glow)"
          : "0 1px 3px rgba(0,0,0,0.4)",
      }}
    >
      {children}
    </div>
  );
}

interface CardTitleProps {
  children: ReactNode;
  icon?: LucideIcon;
  iconColor?: string;
}

export function CardTitle({ children, icon: Icon, iconColor }: CardTitleProps) {
  return (
    <div
      className="flex items-center gap-2 mb-3"
      style={{
        color: "var(--text-secondary)",
        fontSize: "11px",
        fontWeight: 600,
        letterSpacing: "0.7px",
        textTransform: "uppercase",
      }}
    >
      {Icon && (
        <div
          className="w-[22px] h-[22px] rounded-[7px] flex items-center justify-center"
          style={{
            background: iconColor ? `${iconColor}22` : "var(--green-soft)",
          }}
        >
          <Icon
            size={12}
            strokeWidth={2.5}
            style={{ color: iconColor ?? "var(--green-bright)" }}
          />
        </div>
      )}
      {children}
    </div>
  );
}
