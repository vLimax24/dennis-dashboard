import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon?: LucideIcon;
  text: string;
}

export function EmptyState({ icon: Icon, text }: EmptyStateProps) {
  return (
    <div
      className="flex flex-col items-center justify-center py-6 gap-2"
      style={{ color: "var(--text-tertiary)" }}
    >
      {Icon && <Icon size={22} strokeWidth={1.5} />}
      <p style={{ fontSize: 13, fontWeight: 500 }}>{text}</p>
    </div>
  );
}
