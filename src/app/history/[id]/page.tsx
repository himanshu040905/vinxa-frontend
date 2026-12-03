
"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  FileText,
  CheckCircle2,
  ListChecks,
  Target,
  Mic,
  Monitor,
  Download,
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

function MeetingDetailsContent() {
  const params = useParams();
  const meetingId = params.id as string;

  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchMeeting = async () => {
      try {
        const response = await fetch(
          `http://127.0.0.1:8000/api/meetings/${meetingId}`
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Failed to load meeting.");
        }

        setMeeting(data.meeting);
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

    if (meetingId) {
      fetchMeeting();
    }
  }, [meetingId]);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  const downloadTranscript = () => {
    if (!meeting) return;

    const blob = new Blob([meeting.transcript], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${meeting.title}-transcript.txt`;
    link.click();

    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#09090b] p-10 text-center text-zinc-400">
        Loading meeting details...
      </main>
    );
  }

  if (error || !meeting) {
    return (
      <main className="min-h-screen bg-[#09090b] p-10 text-center text-red-400">
        {error || "Meeting not found."}
        <div>
          <Link
            href="/history"
            className="mt-5 inline-block text-sm text-white underline"
          >
            Back to History
          </Link>
        </div>
      </main>
    );
  }

  const notes = meeting.meeting_notes;

  return (
    <main className="min-h-screen bg-[#09090b] px-6 py-10 text-white">
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <Link
          href="/history"
          className="mb-8 inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to Meeting History
        </Link>

        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              {meeting.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-zinc-400">
              <span className="flex items-center gap-1.5">
                <Clock size={14} />
                {new Date(meeting.created_at).toLocaleString()}
              </span>

              <span className="flex items-center gap-1.5">
                <Clock size={14} />
                {formatTime(meeting.duration_seconds || 0)}
              </span>

              <span className="flex items-center gap-1.5">
                {meeting.source === "tab" ? (
                  <Monitor size={14} />
                ) : (
                  <Mic size={14} />
                )}
                {meeting.source === "tab" ? "Browser Tab" : "Microphone"}
              </span>
            </div>
          </div>

          <button
            onClick={downloadTranscript}
            className="flex items-center gap-2 rounded-xl border border-zinc-700 px-4 py-2.5 text-sm hover:bg-zinc-800"
          >
            <Download size={16} />
            Download Transcript
          </button>
        </div>

        {/* AI Summary */}
        <section className="mb-6 rounded-2xl border border-violet-500/20 bg-violet-500/5 p-6">
          <div className="mb-4 flex items-center gap-2">
            <FileText size={19} className="text-violet-400" />
            <h2 className="text-lg font-semibold">Meeting Summary</h2>
          </div>

          <p className="text-sm leading-7 text-zinc-300">
            {notes.meeting_summary || "No summary available."}
          </p>
        </section>

        {/* Key Points */}
        <section className="mb-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
          <div className="mb-4 flex items-center gap-2">
            <ListChecks size={19} className="text-violet-400" />
            <h2 className="text-lg font-semibold">Key Discussion Points</h2>
          </div>

          <ul className="space-y-3">
            {(notes.key_points || []).map((point, index) => (
              <li key={index} className="flex gap-3 text-sm text-zinc-300">
                <span className="text-violet-400">•</span>
                {point}
              </li>
            ))}
          </ul>
        </section>

        {/* Decisions */}
        <section className="mb-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
          <div className="mb-4 flex items-center gap-2">
            <CheckCircle2 size={19} className="text-green-400" />
            <h2 className="text-lg font-semibold">Decisions Made</h2>
          </div>

          {(notes.decisions || []).length > 0 ? (
            <ul className="space-y-3">
              {notes.decisions!.map((decision, index) => (
                <li key={index} className="flex gap-3 text-sm text-zinc-300">
                  <span className="text-green-400">•</span>
                  {decision}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-zinc-500">No decisions recorded.</p>
          )}
        </section>

        {/* Action Items */}
        <section className="mb-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
          <div className="mb-4 flex items-center gap-2">
            <Target size={19} className="text-orange-400" />
            <h2 className="text-lg font-semibold">Action Items</h2>
          </div>

          {(notes.action_items || []).length > 0 ? (
            <div className="space-y-3">
              {notes.action_items!.map((item, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4"
                >
                  <p className="text-sm font-medium">{item.task}</p>

                  <div className="mt-2 flex flex-wrap gap-4 text-xs text-zinc-400">
                    <span>Owner: {item.owner || "Unassigned"}</span>
                    <span>Deadline: {item.deadline || "Not specified"}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-500">No action items recorded.</p>
          )}
        </section>

        {/* Conclusion */}
        <section className="mb-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
          <h2 className="mb-4 text-lg font-semibold">Conclusion</h2>
          <p className="text-sm leading-7 text-zinc-300">
            {notes.conclusion || "No conclusion available."}
          </p>
        </section>

        {/* Full Transcript */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
          <h2 className="mb-5 text-lg font-semibold">Full Transcript</h2>

          <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-7 text-zinc-300">
            {meeting.transcript}
          </pre>
        </section>

      </div>
    </main>
  );
}
export default function MeetingDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#09090b] p-10 text-center text-zinc-400">
          Loading meeting details...
        </main>
      }
    >
      <MeetingDetailsContent />
    </Suspense>
  );
}
