"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AudioLines,
  ArrowUpRight,
  Bell,
  CalendarDays,
  ChevronDown,
  Clock3,
  FileText,
  LayoutDashboard,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  Sparkles,
  Video,
} from "lucide-react";

type Meeting = {
  id: string;
  title: string;
  transcript: string;
  meeting_notes: {
    meeting_summary?: string;
  };
  source: string;
  duration_seconds: number;
  created_at: string;
};

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "0m";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
}

function formatDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function Home() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [activeNav, setActiveNav] = useState("Overview");
  const [notice, setNotice] = useState("");
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loadingMeetings, setLoadingMeetings] = useState(true);
  const [meetingError, setMeetingError] = useState("");

  useEffect(() => {
    const fetchMeetings = async () => {
      try {
        setLoadingMeetings(true);
        setMeetingError("");

        const response = await fetch("http://127.0.0.1:8000/api/meetings");

        if (!response.ok) {
          throw new Error("Could not fetch meetings.");
        }

        const data = await response.json();
        setMeetings(data.meetings || []);
      } catch (error) {
        console.error("Dashboard meetings error:", error);
        setMeetingError(
          error instanceof Error ? error.message : "Something went wrong."
        );
      } finally {
        setLoadingMeetings(false);
      }
    };

    fetchMeetings();
  }, []);

  const filteredMeetings = useMemo(
    () =>
      meetings.filter((meeting) =>
        meeting.title.toLowerCase().includes(search.toLowerCase())
      ),
    [meetings, search]
  );
  const formatMeetingDate = (date: string) => {
  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatDuration = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}m ${remainingSeconds}s`;
};

  const stats = useMemo(() => {
    const totalSeconds = meetings.reduce(
      (acc, m) => acc + (m.duration_seconds || 0),
      0
    );
    const totalHours = (totalSeconds / 3600).toFixed(1);
    const notesCount = meetings.filter(
      (m) => Boolean(m.meeting_notes?.meeting_summary)
    ).length;

    return [
      {
        label: "Total meetings",
        value: String(meetings.length),
        detail: "Across your workspace",
        icon: Video,
      },
      {
        label: "Hours recorded",
        value: totalHours,
        detail: "Time saved with Vinxa",
        icon: Clock3,
      },
      {
        label: "AI notes generated",
        value: String(notesCount),
        detail: "Ready to revisit",
        icon: Sparkles,
      },
    ];
  }, [meetings]);

  return (
    <main className="min-h-screen bg-[#09090b] text-zinc-100">
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-white/[0.07] bg-[#0d0d10] px-5 py-7 md:flex md:flex-col">
          <div className="mb-12 flex items-center gap-3 px-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500">
              <AudioLines size={23} className="text-white" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">vinxa</h1>
              <p className="text-[11px] tracking-widest text-zinc-500">
                MEETINGS, UNDERSTOOD.
              </p>
            </div>
          </div>

          <p className="mb-4 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-600">
            Workspace
          </p>

          <nav className="space-y-1">
            {[
              { name: "Overview", icon: LayoutDashboard },
              { name: "My Meetings", icon: Video, path: "/history" },
              { name: "AI Notes", icon: FileText },
              { name: "Calendar", icon: CalendarDays },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.name;

              return (
                <button
                  key={item.name}
                  onClick={() => {
                    setActiveNav(item.name);
                    if (item.path) {
                      router.push(item.path);
                    }
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
                    active
                      ? "bg-violet-500/10 text-violet-300"
                      : "text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-200"
                  }`}
                >
                  <Icon size={18} />
                  {item.name}
                </button>
              );
            })}
          </nav>

          <div className="mt-auto space-y-1">
            <button
              onClick={() => setActiveNav("Settings")}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-zinc-500 hover:bg-white/[0.04] hover:text-white"
            >
              <Settings size={18} />
              Settings
            </button>
            <div className="mt-5 flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-500/20 text-sm font-semibold text-violet-300">
                H
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">My Workspace</p>
                <p className="text-xs text-zinc-500">Free plan</p>
              </div>
              <ChevronDown size={15} className="text-zinc-500" />
            </div>
          </div>
        </aside>

        {/* Main content */}
        <section className="min-w-0 flex-1 px-5 py-6 md:px-10 md:py-9">
          {/* Top bar */}
          <header className="mb-12 flex items-center justify-between">
            <div className="md:hidden">
              <h1 className="text-xl font-semibold">vinxa</h1>
            </div>
            <div className="hidden text-sm text-zinc-500 md:block">
              Workspace <span className="mx-2">/</span>
              <span className="text-zinc-200">{activeNav}</span>
            </div>
            <div className="flex items-center gap-4">
              <button
                aria-label="Notifications"
                className="rounded-xl border border-white/[0.08] p-2.5 text-zinc-400 hover:bg-white/[0.05]"
              >
                <Bell size={18} />
              </button>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-500/20 text-sm font-semibold text-violet-300">
                H
              </div>
            </div>
          </header>

          {/* Welcome */}
          <div className="mb-9 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 text-sm text-violet-300">
                Sunday, November 29, 2026
              </p>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Your meetings, <span className="text-zinc-500">understood.</span>
              </h2>
              <p className="mt-3 text-sm text-zinc-500">
                Capture conversations. Let AI handle the notes.
              </p>
            </div>

            <button
              onClick={() => router.push("/recording")}
              className="flex items-center justify-center gap-2 rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/10 transition hover:bg-violet-400"
            >
              <Plus size={18} />
              Start Recording
            </button>
          </div>

          {notice && (
            <div className="mb-6 flex items-center justify-between rounded-xl border border-violet-500/20 bg-violet-500/10 px-4 py-3 text-sm text-violet-200">
              {notice}
              <button
                onClick={() => setNotice("")}
                className="ml-4 text-violet-300 hover:text-white"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Stats */}
          <div className="mb-10 grid gap-4 sm:grid-cols-3">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/[0.07] bg-[#111114] p-5"
                >
                  <div className="mb-5 flex items-center justify-between">
                    <p className="text-sm text-zinc-500">{stat.label}</p>
                    <Icon size={18} className="text-violet-300" />
                  </div>
                  <p className="text-3xl font-semibold tracking-tight">
                    {stat.value}
                  </p>
                  <p className="mt-2 text-xs text-zinc-600">{stat.detail}</p>
                </div>
              );
            })}
          </div>

          {/* Recording banner */}
          <div className="relative mb-10 overflow-hidden rounded-2xl border border-violet-500/20 bg-gradient-to-r from-violet-950/60 via-[#171126] to-[#111114] p-6 sm:p-8">
            <div className="relative z-10 max-w-lg">
              <div className="mb-4 flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-violet-300">
                <Sparkles size={14} />
                Meet your AI meeting assistant
              </div>
              <h3 className="text-2xl font-semibold">
                Be present in every conversation.
              </h3>
              <p className="mt-3 text-sm leading-6 text-zinc-400">
                Vinxa transcribes your meetings, identifies speakers, and
                transforms conversations into clear summaries and action items.
              </p>
              <button
                onClick={() =>
                  setNotice("Audio recording will be implemented in Phase 2.")
                }
                className="mt-6 flex items-center gap-2 text-sm font-medium text-violet-300 hover:text-white"
              >
                Explore recording <ArrowUpRight size={16} />
              </button>
            </div>
            <div className="absolute -right-10 -top-16 h-64 w-64 rounded-full bg-violet-500/10 blur-3xl" />
            <div className="absolute -bottom-24 right-24 h-48 w-48 rounded-full bg-indigo-500/10 blur-3xl" />
          </div>

          {/* Meetings */}
          <div>
            <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
  <h3 className="text-lg font-semibold">Recent meetings</h3>
  <p className="mt-1 text-sm text-zinc-500">
    Your latest conversations in one place.
  </p>
</div>

<button
  onClick={() => router.push("/history")}
  className="flex items-center gap-2 text-sm font-medium text-violet-300 transition hover:text-violet-200"
>
  View all meetings
  <ArrowUpRight size={16} />
</button>
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search meetings..."
                  className="w-full rounded-xl border border-white/[0.08] bg-[#111114] py-2.5 pl-10 pr-4 text-sm outline-none placeholder:text-zinc-600 focus:border-violet-500/50 sm:w-64"
                />
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111114]">
              {loadingMeetings ? (
                <p className="px-5 py-10 text-center text-sm text-zinc-500">
                  Loading meetings...
                </p>
              ) : meetingError ? (
                <p className="px-5 py-10 text-center text-sm text-red-400">
                  {meetingError}
                </p>
              ) : filteredMeetings.length > 0 ? (
                filteredMeetings.slice(0, 5).map((meeting, index) => (
                  <button
                    key={meeting.id}
                    onClick={() => router.push(`/history/${meeting.id}`)}
                    className={`flex w-full flex-col justify-between gap-4 px-5 py-5 text-left transition hover:bg-white/[0.025] sm:flex-row sm:items-center ${
                      index !== Math.min(filteredMeetings.length, 5) - 1
                        ? "border-b border-white/[0.06]"
                        : ""
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
                        <AudioLines size={20} />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{meeting.title}</p>
                        <p className="mt-1 text-xs text-zinc-500">
                          {formatDate(meeting.created_at)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-5 pl-14 sm:pl-0">
                      {meeting.source && (
                        <span className="rounded-lg bg-violet-500/10 px-2.5 py-1 text-xs capitalize text-violet-300">
                          {meeting.source}
                        </span>
                      )}

                      <span className="flex items-center gap-1.5 text-xs text-zinc-500">
                        <Clock3 size={14} />
                        {formatDuration(meeting.duration_seconds)}
                      </span>

                      <ArrowUpRight size={17} className="text-zinc-500" />
                    </div>
                  </button>
                ))
              ) : (
                <p className="px-5 py-10 text-center text-sm text-zinc-500">
                  {meetings.length === 0
                    ? "No meetings recorded yet."
                    : "No meetings match your search."}
                </p>
              )}
            </div>
          </div>

          <footer className="mt-10 border-t border-white/[0.06] pt-5 text-center text-xs text-zinc-600">
            Made for better conversations. © 2026 Vinxa.
          </footer>
        </section>
      </div>
    </main>
  );
}