
"use client";

import { useMemo, useState } from "react";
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
  Mic,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  Sparkles,
  Users,
  Video,
} from "lucide-react";

const meetings = [
  {
    title: "Product Strategy & Roadmap",
    date: "Today, 10:30 AM",
    duration: "42 min",
    people: 4,
    category: "Work",
    color: "bg-violet-500/15 text-violet-300",
  },
  {
    title: "Weekly Team Standup",
    date: "Yesterday, 2:00 PM",
    duration: "28 min",
    people: 6,
    category: "Team",
    color: "bg-blue-500/15 text-blue-300",
  },
  {
    title: "Client Onboarding Discussion",
    date: "Nov 27, 11:00 AM",
    duration: "56 min",
    people: 3,
    category: "Client",
    color: "bg-emerald-500/15 text-emerald-300",
  },
  {
    title: "Marketing Campaign Review",
    date: "Nov 26, 4:30 PM",
    duration: "35 min",
    people: 5,
    category: "Work",
    color: "bg-orange-500/15 text-orange-300",
  },
];

export default function Home() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [activeNav, setActiveNav] = useState("Overview");
  const [notice, setNotice] = useState("");

  const filteredMeetings = useMemo(
    () =>
      meetings.filter((meeting) =>
        meeting.title.toLowerCase().includes(search.toLowerCase())
      ),
    [search]
  );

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
              { name: "My Meetings", icon: Video },
              { name: "AI Notes", icon: FileText },
              { name: "Calendar", icon: CalendarDays },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.name;

              return (
                <button
                  key={item.name}
                  onClick={() => setActiveNav(item.name)}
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
            {[
              {
                label: "Total meetings",
                value: "24",
                detail: "Across your workspace",
                icon: Video,
              },
              {
                label: "Hours recorded",
                value: "18.5",
                detail: "Time saved with Vinxa",
                icon: Clock3,
              },
              {
                label: "AI notes generated",
                value: "21",
                detail: "Ready to revisit",
                icon: Sparkles,
              },
            ].map((stat) => {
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
              {filteredMeetings.length > 0 ? (
                filteredMeetings.map((meeting, index) => (
                  <div
                    key={meeting.title}
                    className={`flex flex-col justify-between gap-4 px-5 py-5 transition hover:bg-white/[0.025] sm:flex-row sm:items-center ${
                      index !== filteredMeetings.length - 1
                        ? "border-b border-white/[0.06]"
                        : ""
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
                        <AudioLines size={20} />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{meeting.title}</p>
                        <p className="mt-1 text-xs text-zinc-500">
                          {meeting.date}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-5 pl-14 sm:pl-0">
                      <span
                        className={`rounded-lg px-2.5 py-1 text-xs ${meeting.color}`}
                      >
                        {meeting.category}
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-zinc-500">
                        <Clock3 size={14} /> {meeting.duration}
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-zinc-500">
                        <Users size={14} /> {meeting.people}
                      </span>
                      <button
                        aria-label={`More options for ${meeting.title}`}
                        className="text-zinc-600 hover:text-white"
                      >
                        <MoreHorizontal size={19} />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="px-5 py-10 text-center text-sm text-zinc-500">
                  No meetings match your search.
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
