"use client";
import { ReactNode, useEffect } from "react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

export function Modal({ open, onClose, title, children }: ModalProps) {
  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center"
      style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(8px)" }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-[430px] max-h-[88dvh] overflow-y-auto animate-slide-up"
        style={{
          background: "var(--bg-card2)",
          borderRadius: "24px 24px 0 0",
          padding: "20px 20px 40px",
          border: "1px solid var(--border)",
          borderBottom: "none",
        }}
      >
        {/* Handle */}
        <div
          className="mx-auto mb-5"
          style={{
            width: 36,
            height: 4,
            borderRadius: 2,
            background: "var(--bg-pill)",
          }}
        />
        <h2
          style={{
            fontSize: 20,
            fontWeight: 700,
            marginBottom: 20,
            color: "var(--text-primary)",
          }}
        >
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}

interface FormGroupProps {
  label: string;
  children: ReactNode;
}

export function FormGroup({ label, children }: FormGroupProps) {
  return (
    <div className="mb-4">
      <label
        style={{
          display: "block",
          fontSize: 13,
          color: "var(--text-secondary)",
          marginBottom: 8,
          fontWeight: 500,
        }}
      >
        {label}
      </label>
      {children}
    </div>
  );
}

const inputStyle = {
  width: "100%",
  background: "var(--bg-input)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-md)",
  color: "var(--text-primary)",
  padding: "12px 14px",
  fontSize: "15px",
  fontFamily: "var(--font)",
  outline: "none",
  transition: "border-color 0.2s",
} as const;

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}
export function FormInput({ className = "", style: s, ...props }: InputProps) {
  return (
    <input
      {...props}
      style={{ ...inputStyle, ...s }}
      onFocus={(e) => {
        e.currentTarget.style.borderColor = "var(--green-primary)";
        props.onFocus?.(e);
      }}
      onBlur={(e) => {
        e.currentTarget.style.borderColor = "var(--border)";
        props.onBlur?.(e);
      }}
    />
  );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {}
export function FormSelect({
  className = "",
  children,
  ...props
}: SelectProps) {
  return (
    <select {...props} style={{ ...inputStyle, appearance: "none" }}>
      {children}
    </select>
  );
}

interface SubmitBtnProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}
export function SubmitButton({
  children,
  className = "",
  ...props
}: SubmitBtnProps) {
  return (
    <button
      {...props}
      style={{
        width: "100%",
        padding: "16px",
        background: "var(--green-primary)",
        border: "none",
        borderRadius: "var(--radius-md)",
        color: "#fff",
        fontSize: 16,
        fontWeight: 700,
        fontFamily: "var(--font)",
        cursor: "pointer",
        marginTop: 4,
        transition: "all 0.15s",
        letterSpacing: "-0.1px",
      }}
      onMouseDown={(e) => {
        (e.currentTarget as HTMLElement).style.transform = "scale(0.98)";
      }}
      onMouseUp={(e) => {
        (e.currentTarget as HTMLElement).style.transform = "scale(1)";
      }}
    >
      {children}
    </button>
  );
}

export function CancelButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: "100%",
        padding: "14px",
        background: "transparent",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-md)",
        color: "var(--text-secondary)",
        fontSize: 15,
        fontFamily: "var(--font)",
        cursor: "pointer",
        marginTop: 10,
        fontWeight: 500,
      }}
    >
      Abbrechen
    </button>
  );
}
