
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  FileText,
  Search,
  RefreshCw,
  Mic,
  Monitor,
  Trash2,
} from "lucide-react";

type Meeting = {
  id: string;
  title: string;
  transcript: string;
  meeting_notes: {
    meeting_summary?: string;
    key_points?: string[];
    decisions?: string[];
    action_items?: {
      task: string;
      owner?: string | null;
      deadline?: string | null;
    }[];
    conclusion?: string;
  };
  source: string;
  duration_seconds: number;
  created_at: string;
};

export default function HistoryPage() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchMeetings = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/meetings"
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Failed to fetch meetings.");
      }

      setMeetings(data.meetings || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

const deleteMeeting = async (meetingId: string) => {
  const confirmed = window.confirm(
    "Are you sure you want to delete this meeting? This action cannot be undone."
  );

  if (!confirmed) return;

  try {
    const response = await fetch(
      `http://127.0.0.1:8000/api/meetings/${meetingId}`,
      {
        method: "DELETE",
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Failed to delete meeting.");
    }

    setMeetings((previous) =>
      previous.filter((meeting) => meeting.id !== meetingId)
    );

  } catch (error) {
    console.error("Delete meeting error:", error);

    alert(
      error instanceof Error
        ? error.message
        : "Could not delete meeting."
    );
  }
};


  useEffect(() => {
    fetchMeetings();
  }, []);

const filteredMeetings = meetings.filter((meeting) => {
  const matchesSearch = meeting.title
    .toLowerCase()
    .includes(searchQuery.toLowerCase());

  const meetingDate = new Date(meeting.created_at);
  const now = new Date();

  const today = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  const matchesDate =
    dateFilter === "all" ||
    (dateFilter === "today" && meetingDate >= today) ||
    (dateFilter === "7days" &&
      meetingDate >= new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)) ||
    (dateFilter === "30days" &&
      meetingDate >= new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000));

  return matchesSearch && matchesDate;
});

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${minutes}m ${remainingSeconds}s`;
  };

  return (
    <main className="min-h-screen bg-[#09090b] px-6 py-10 text-white">
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <div className="mb-10">
          <Link
            href="/"
            className="mb-8 inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white"
          >
            <ArrowLeft size={16} />
            Back to Dashboard
          </Link>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                Meeting History
              </h1>
              <p className="mt-2 text-sm text-zinc-400">
                Access your previous meetings and AI-generated notes.
              </p>
            </div>

            <button
              onClick={fetchMeetings}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-zinc-700 px-4 py-2.5 text-sm text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="mb-6 flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3">
          <Search size={18} className="text-zinc-500" />

          <input
            type="text"
            placeholder="Search meetings by title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-zinc-500"
          />
        </div>
        
        <select
  value={dateFilter}
  onChange={(e) => setDateFilter(e.target.value)}
  className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm text-zinc-300 outline-none focus:border-violet-500/50"
>
  <option value="all">All time</option>
  <option value="today">Today</option>
  <option value="7days">Last 7 days</option>
  <option value="30days">Last 30 days</option>
</select>

        {/* Meeting count */}
        <div className="mb-5 text-sm text-zinc-400">
          {meetings.length} saved meeting{meetings.length !== 1 ? "s" : ""}
        </div>

        {/* Loading */}
        {loading && (
          <div className="py-16 text-center text-zinc-400">
            Loading your meetings...
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-5 text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && meetings.length === 0 && (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 px-6 py-16 text-center">
            <FileText
              size={36}
              className="mx-auto mb-4 text-zinc-600"
            />
            <h2 className="text-lg font-semibold">
              No meetings yet
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Your saved meetings will appear here.
            </p>
            <Link
              href="/recording"
              className="mt-6 inline-flex rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-400"
            >
              Start a Meeting
            </Link>
          </div>
        )}

        {/* Meeting list */}
        {!loading && !error && filteredMeetings.length > 0 && (
          <div className="space-y-4">
            {filteredMeetings.map((meeting) => (
              <Link
  key={meeting.id}
  href={`/history/${meeting.id}`}
  className="block rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 transition hover:border-violet-500/40 hover:bg-zinc-900"
>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <h2 className="break-words text-lg font-semibold">
                      {meeting.title}
                    </h2>

                    <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-zinc-400">
                      <span className="flex items-center gap-1.5">
                        <Clock size={14} />
                        {new Date(meeting.created_at).toLocaleString()}
                      </span>

                      <span className="flex items-center gap-1.5">
                        <Clock size={14} />
                        {formatDuration(meeting.duration_seconds || 0)}
                      </span>

                      <span className="flex items-center gap-1.5">
                        {meeting.source === "tab" ? (
                          <Monitor size={14} />
                        ) : (
                          <Mic size={14} />
                        )}
                        {meeting.source === "tab"
                          ? "Browser Tab"
                          : "Microphone"}
                      </span>
                    </div>
                  </div>

                  <span className="rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-xs text-violet-300">
                    AI Notes Ready
                  </span>

<button
  onClick={(e) => {
    e.preventDefault();
    e.stopPropagation();
    deleteMeeting(meeting.id);
  }}
  className="flex items-center gap-2 rounded-lg border border-red-500/20 px-3 py-2 text-xs text-red-400 transition hover:bg-red-500/10"
>
  <Trash2 size={14} />
  Delete
</button>

                </div>

                <p className="mt-4 line-clamp-2 text-sm leading-6 text-zinc-400">
                  {meeting.meeting_notes?.meeting_summary ||
                    "No meeting summary available."}
                </p>
             </Link>
            ))}
          </div>
        )}

        {/* No search results */}
        {!loading &&
          !error &&
          meetings.length > 0 &&
          filteredMeetings.length === 0 && (
            <div className="py-16 text-center text-zinc-400">
              No meetings match your search.
            </div>
          )}

      </div>
    </main>
  );
}
