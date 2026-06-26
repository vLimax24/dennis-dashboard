"use client";
import { useState, useCallback } from "react";
import { Toast } from "@/components/ui/Toast";
import { useToast } from "@/hooks/useToast";
import { HomePage } from "@/components/pages/HomePage";
import { CalendarPage } from "@/components/pages/CalendarPage";
import { LearnPage } from "@/components/pages/LearnPage";
import { FitnessPage } from "@/components/pages/FitnessPage";
import { ProfilePage } from "@/components/pages/ProfilePage";
import { EventModal } from "@/components/modals/EventModal";
import { GoalModal } from "@/components/modals/GoalModal";
import { ExamModal } from "@/components/modals/ExamModal";
import { WorkoutModal } from "@/components/modals/WorkoutModal";
import {
  FootballModal,
  FootballGoalModal,
  FoodModal,
  LongGoalModal,
} from "@/components/modals/ExtraModals";
import type { NavPage } from "@/lib/types";

// Inline SVG icons (Apple SF-style)
function IconHome({ active }: { active: boolean }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path
        d="M3 9.5L12 3L21 9.5V20C21 20.55 20.55 21 20 21H15V15H9V21H4C3.45 21 3 20.55 3 20V9.5Z"
        fill={active ? "var(--green-bright)" : "none"}
        stroke={active ? "var(--green-bright)" : "var(--text-secondary)"}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function IconCal({ active }: { active: boolean }) {
  const c = active ? "var(--green-bright)" : "var(--text-secondary)";
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <rect
        x="3"
        y="5"
        width="18"
        height="16"
        rx="3"
        stroke={c}
        strokeWidth="1.8"
        fill={active ? `${c}22` : "none"}
      />
      <path d="M3 10H21" stroke={c} strokeWidth="1.8" />
      <path
        d="M8 3V7M16 3V7"
        stroke={c}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="8.5" cy="14.5" r="1" fill={c} />
      <circle cx="12" cy="14.5" r="1" fill={c} />
      <circle cx="15.5" cy="14.5" r="1" fill={c} />
    </svg>
  );
}
function IconLearn({ active }: { active: boolean }) {
  const c = active ? "var(--green-bright)" : "var(--text-secondary)";
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path
        d="M12 3L2 8L12 13L22 8L12 3Z"
        stroke={c}
        strokeWidth="1.8"
        strokeLinejoin="round"
        fill={active ? `${c}22` : "none"}
      />
      <path d="M2 8V16" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M6 10.5V16C8 18 16 18 18 16V10.5"
        stroke={c}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
function IconFit({ active }: { active: boolean }) {
  const c = active ? "var(--green-bright)" : "var(--text-secondary)";
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path
        d="M6.5 6.5H4C3.45 6.5 3 6.95 3 7.5V9C3 9.55 3.45 10 4 10H6.5V14H4C3.45 14 3 14.45 3 15V16.5C3 17.05 3.45 17.5 4 17.5H6.5C6.5 18.33 7.17 19 8 19C8.83 19 9.5 18.33 9.5 17.5H14.5C14.5 18.33 15.17 19 16 19C16.83 19 17.5 18.33 17.5 17.5H20C20.55 17.5 21 17.05 21 16.5V15C21 14.45 20.55 14 20 14H17.5V10H20C20.55 10 21 9.55 21 9V7.5C21 6.95 20.55 6.5 20 6.5H17.5C17.5 5.67 16.83 5 16 5C15.17 5 14.5 5.67 14.5 6.5H9.5C9.5 5.67 8.83 5 8 5C7.17 5 6.5 5.67 6.5 6.5Z"
        stroke={c}
        strokeWidth="1.5"
        fill={active ? `${c}22` : "none"}
      />
    </svg>
  );
}
function IconProfile({ active }: { active: boolean }) {
  const c = active ? "var(--green-bright)" : "var(--text-secondary)";
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <circle
        cx="12"
        cy="8"
        r="4"
        stroke={c}
        strokeWidth="1.8"
        fill={active ? `${c}22` : "none"}
      />
      <path
        d="M4 20C4 16.69 7.58 14 12 14C16.42 14 20 16.69 20 20"
        stroke={c}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

const NAV_ITEMS: {
  id: NavPage;
  label: string;
  Icon: React.FC<{ active: boolean }>;
}[] = [
  { id: "home", label: "Home", Icon: IconHome },
  { id: "cal", label: "Kalender", Icon: IconCal },
  { id: "learn", label: "Lernen", Icon: IconLearn },
  { id: "fit", label: "Fitness", Icon: IconFit },
  { id: "profile", label: "Profil", Icon: IconProfile },
];

export default function Dashboard() {
  const [page, setPage] = useState<NavPage>("home");
  const [refreshKey, setRefreshKey] = useState(0);
  const { message, toast } = useToast();

  const [modals, setModals] = useState({
    event: false,
    goal: false,
    exam: false,
    workout: false,
    football: false,
    footballGoal: false,
    food: false,
    longGoal: false,
  });
  const [eventDate, setEventDate] = useState<string | undefined>();

  const openModal = (name: keyof typeof modals, date?: string) => {
    if (name === "event" && date) setEventDate(date);
    setModals((m) => ({ ...m, [name]: true }));
  };
  const closeModal = (name: keyof typeof modals) =>
    setModals((m) => ({ ...m, [name]: false }));

  const saved = useCallback(
    (msg: string) => {
      toast(msg);
      setRefreshKey((k) => k + 1);
    },
    [toast],
  );

  const now = new Date();
  const days = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
  const months = [
    "Jan",
    "Feb",
    "Mär",
    "Apr",
    "Mai",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Okt",
    "Nov",
    "Dez",
  ];
  const dateLabel = `${days[now.getDay()]}, ${now.getDate()}. ${months[now.getMonth()]}`;

  return (
    <div
      className="flex flex-col max-w-[430px] mx-auto relative"
      style={{ height: "100svh" }}
    >
      {/* ── Top Bar ── */}
      <div
        className="flex items-center justify-between shrink-0 z-10"
        style={{
          padding: "14px 20px 12px",
          background: "rgba(10,10,11,0.92)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <div className="flex items-center gap-2">
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background:
                "linear-gradient(135deg, var(--green-primary), var(--green-deep))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M8 2L14 5.5V10.5L8 14L2 10.5V5.5L8 2Z"
                fill="white"
                opacity="0.9"
              />
              <circle cx="8" cy="8" r="2.5" fill="white" />
            </svg>
          </div>
          <span
            style={{
              fontSize: 17,
              fontWeight: 700,
              color: "var(--text-primary)",
              letterSpacing: "-0.4px",
            }}
          >
            Life Dashboard
          </span>
        </div>
        <div
          style={{
            fontSize: 12,
            fontWeight: 500,
            color: "var(--text-secondary)",
            background: "var(--bg-card2)",
            padding: "5px 11px",
            borderRadius: 100,
            border: "1px solid var(--border)",
            letterSpacing: "0.1px",
          }}
        >
          {dateLabel}
        </div>
      </div>

      {/* ── Content ── */}
      <div
        className="flex-1 overflow-y-auto overflow-x-hidden scroll-smooth"
        style={{ padding: "0 16px 96px" }}
      >
        <div className="animate-fade-up pt-2">
          {page === "home" && (
            <HomePage
              onAddEvent={() => openModal("event")}
              onAddGoal={() => openModal("goal")}
              refreshKey={refreshKey}
            />
          )}
          {page === "cal" && (
            <CalendarPage
              onAddEvent={(d) => openModal("event", d)}
              refreshKey={refreshKey}
            />
          )}
          {page === "learn" && (
            <LearnPage
              onAddExam={() => openModal("exam")}
              onToast={toast}
              refreshKey={refreshKey}
            />
          )}
          {page === "fit" && (
            <FitnessPage
              onAddWorkout={() => openModal("workout")}
              onAddFootball={() => openModal("football")}
              onAddFootballGoal={() => openModal("footballGoal")}
              onAddFood={() => openModal("food")}
              onToast={toast}
              refreshKey={refreshKey}
            />
          )}
          {page === "profile" && (
            <ProfilePage
              onAddLongGoal={() => openModal("longGoal")}
              onToast={toast}
              refreshKey={refreshKey}
            />
          )}
        </div>
      </div>

      {/* ── Bottom Nav ── */}
      <nav
        className="flex shrink-0 z-10"
        style={{
          background: "rgba(10,10,11,0.94)",
          backdropFilter: "blur(20px)",
          borderTop: "1px solid var(--border-subtle)",
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
        }}
      >
        {NAV_ITEMS.map((item) => {
          const isActive = page === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setPage(item.id)}
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 2,
                paddingTop: 12,
                paddingBottom: 10,
                background: "transparent",
                border: "none",
                cursor: "pointer",
                transition: "opacity 0.15s",
              }}
            >
              <item.Icon active={isActive} />
              <span
                style={{
                  fontSize: 10,
                  fontWeight: isActive ? 600 : 400,
                  color: isActive
                    ? "var(--green-bright)"
                    : "var(--text-secondary)",
                  letterSpacing: "0.2px",
                }}
              >
                {item.label}
              </span>
              {isActive && <div className="nav-active-dot" />}
            </button>
          );
        })}
      </nav>

      <Toast message={message} />

      {/* Modals */}
      <EventModal
        open={modals.event}
        onClose={() => closeModal("event")}
        onSaved={saved}
        initialDate={eventDate}
      />
      <GoalModal
        open={modals.goal}
        onClose={() => closeModal("goal")}
        onSaved={saved}
      />
      <ExamModal
        open={modals.exam}
        onClose={() => closeModal("exam")}
        onSaved={saved}
      />
      <WorkoutModal
        open={modals.workout}
        onClose={() => closeModal("workout")}
        onSaved={saved}
      />
      <FootballModal
        open={modals.football}
        onClose={() => closeModal("football")}
        onSaved={saved}
      />
      <FootballGoalModal
        open={modals.footballGoal}
        onClose={() => closeModal("footballGoal")}
        onSaved={saved}
      />
      <FoodModal
        open={modals.food}
        onClose={() => closeModal("food")}
        onSaved={saved}
      />
      <LongGoalModal
        open={modals.longGoal}
        onClose={() => closeModal("longGoal")}
        onSaved={saved}
      />
    </div>
  );
}
