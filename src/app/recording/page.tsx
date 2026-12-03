"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import jsPDF from "jspdf";
import {
  AudioLines,
  ArrowLeft,
  Mic,
  Monitor,
  Square,
  Sparkles,
  ShieldCheck,
  Radio,
  Download,
} from "lucide-react";

export default function RecordingPage() {
  const [source, setSource] = useState<"mic" | "tab">("mic");
  const [isRecording, setIsRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("Ready when you are");
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [connectionStatus, setConnectionStatus] = useState("Disconnected");
  const [speakerTranscript, setSpeakerTranscript] = useState<
    {
      speaker: number | null;
      text: string;
      timestamp: number;
    }[]
  >([]);
  const [speakerNames, setSpeakerNames] = useState<Record<number, string>>({});
  const [meetingNotes, setMeetingNotes] = useState<any>(null);
  const [isGeneratingNotes, setIsGeneratingNotes] = useState(false);
  const [summaryError, setSummaryError] = useState("");
  const socketRef = useRef<WebSocket | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const displayStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (!isRecording) return;

    const timer = window.setInterval(() => {
      setElapsed((previous) => previous + 1);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isRecording]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      displayStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  const connectToTranscription = (): Promise<void> => {
    return new Promise((resolve, reject) => {
      const socket = new WebSocket("ws://127.0.0.1:8000/ws/transcribe");

      socketRef.current = socket;

      socket.onopen = () => {
        setConnectionStatus("Connected to Deepgram");
        resolve();
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log("Deepgram response:", data);

          if (data.type === "error") {
            setError(data.message);
            return;
          }

          const alternative = data.channel?.alternatives?.[0];
          const text = alternative?.transcript;

          if (data.is_final) {
            console.log("FINAL TRANSCRIPT:", alternative?.transcript);

            console.log(
              "FULL WORD DATA:",
              JSON.stringify(alternative?.words, null, 2)
            );

            const words = alternative?.words || [];

            const detectedSpeakers: number[] = Array.from(
              new Set<number>(
                words
                  .map((word: any) => word.speaker)
                  .filter(
                    (speaker: any): speaker is number =>
                      typeof speaker === "number"
                  )
              )
            );

            console.log("DETECTED SPEAKERS:", detectedSpeakers);

            // Automatically register newly detected speakers.
            setSpeakerNames((previous) => {
              const updated: Record<number, string> = { ...previous };

              detectedSpeakers.forEach((speakerId: number) => {
                if (updated[speakerId] === undefined) {
                  updated[speakerId] = `Speaker ${speakerId + 1}`;
                }
              });

              return updated;
            });
          }

          if (text) {
            if (data.is_final) {
              const words = alternative?.words || [];

              const groupedWords: {
                speaker: number | null;
                text: string;
                timestamp: number;
              }[] = [];

              words.forEach((word: any) => {
                const speaker =
                  typeof word.speaker === "number" ? word.speaker : null;
                const wordText = word.punctuated_word || word.word;
                const timestamp =
                  typeof word.start === "number" ? word.start : 0;

                const lastGroup = groupedWords[groupedWords.length - 1];

                if (lastGroup && lastGroup.speaker === speaker) {
                  lastGroup.text += ` ${wordText}`;
                } else {
                  groupedWords.push({
                    speaker,
                    text: wordText,
                    timestamp,
                  });
                }
              });

              setSpeakerTranscript((previous) => [
                ...previous,
                ...groupedWords,
              ]);

              setTranscript((previous) =>
                previous ? `${previous} ${text}` : text
              );

              setInterimTranscript("");
            } else {
              setInterimTranscript(text);
            }
          }
        } catch (err) {
          console.error("Transcript parsing error:", err);
        }
      };

      socket.onerror = (event) => {
        console.error("Frontend WebSocket error:", event);
        setConnectionStatus("Connection failed");
        setError("Frontend WebSocket connection failed.");
        reject(new Error("WebSocket connection failed."));
      };

      socket.onclose = () => {
        setConnectionStatus("Disconnected");
      };
    });
  };

  const startRecording = async () => {
    let captureStream: MediaStream | null = null;
    let displayStream: MediaStream | null = null;

    try {
      setError("");

      if (!navigator.mediaDevices || !window.MediaRecorder) {
        setError("Your browser does not support audio recording.");
        return;
      }

      if (source === "mic") {
        captureStream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
      } else {
        if (!navigator.mediaDevices.getDisplayMedia) {
          setError("Browser tab capture is not supported in this browser.");
          return;
        }

        displayStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true,
        });

        const audioTracks = displayStream.getAudioTracks();

        if (audioTracks.length === 0) {
          displayStream.getTracks().forEach((track) => track.stop());
          setError(
            "No tab audio received. Please enable 'Share tab audio' in Chrome and try again."
          );
          return;
        }

        // Record audio only, not the shared screen video.
        captureStream = new MediaStream(audioTracks);
        displayStreamRef.current = displayStream;
      }

      streamRef.current = captureStream;
      chunksRef.current = [];
      setTranscript("");
      setInterimTranscript("");
      setSpeakerTranscript([]);
      setSpeakerNames({});

      await connectToTranscription();

      const mimeType = [
        "audio/webm;codecs=opus",
        "audio/webm",
      ].find((type) => MediaRecorder.isTypeSupported(type));

      const recorder = mimeType
        ? new MediaRecorder(captureStream, { mimeType })
        : new MediaRecorder(captureStream);

      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          console.log("Audio chunk size:", event.data.size);
          console.log("WebSocket state:", socketRef.current?.readyState);

          chunksRef.current.push(event.data);

          if (socketRef.current?.readyState === WebSocket.OPEN) {
            socketRef.current.send(event.data);
            console.log("Audio chunk sent to backend");
          } else {
            console.log("Audio chunk NOT sent - WebSocket not open");
          }
        }
      };

      recorder.onstop = () => {
        if (socketRef.current?.readyState === WebSocket.OPEN) {
          socketRef.current.send("stop");
        }
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });

        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");

          link.href = url;
          link.download = `vinxa-recording-${Date.now()}.webm`;
          link.click();

          URL.revokeObjectURL(url);
          setStatus("Recording saved successfully");
        }

        captureStream?.getTracks().forEach((track) => track.stop());
        displayStreamRef.current?.getTracks().forEach((track) => track.stop());

        streamRef.current = null;
        displayStreamRef.current = null;
        recorderRef.current = null;

        setIsRecording(false);
      };

      recorder.onerror = () => {
        setError("Something went wrong during recording.");
        recorder.stop();
      };

      // If the user stops sharing through Chrome, stop recording too.
      displayStream?.getVideoTracks().forEach((track) => {
        track.onended = () => stopRecording();
      });

      recorder.start(1000);

      setElapsed(0);
      setIsRecording(true);
      setStatus("Recording in progress");
    } catch (err) {
      console.error(err);

      captureStream?.getTracks().forEach((track) => track.stop());
      displayStream?.getTracks().forEach((track) => track.stop());

      streamRef.current = null;
      displayStreamRef.current = null;

      setError(
        source === "mic"
          ? "Microphone access failed. Please allow microphone permission and try again."
          : "Tab sharing was cancelled or failed. Please try again."
      );

      setStatus("Ready when you are");
    }
  };

  const stopRecording = () => {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
    }
  };


const generateMeetingNotes = async () => {
  const formattedTranscript = speakerTranscript
    .map((segment) => {
      const speaker =
        segment.speaker === null
          ? "Unknown Speaker"
          : speakerNames[segment.speaker]?.trim() ||
            `Speaker ${segment.speaker + 1}`;

      return `[${formatTime(Math.floor(segment.timestamp))}] ${speaker}: ${segment.text}`;
    })
    .join("\n");

  const finalTranscript = formattedTranscript || transcript;

  if (!finalTranscript.trim()) {
    setSummaryError("No transcript available to summarize.");
    return;
  }

  setIsGeneratingNotes(true);
  setSummaryError("");
  setMeetingNotes(null);

  try {
    // Step 1: Generate AI meeting notes
    const response = await fetch(
      "http://127.0.0.1:8000/api/summarize",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          transcript: finalTranscript,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Failed to generate meeting notes.");
    }

    // Display generated notes
    setMeetingNotes(data.meeting_notes);

    // Step 2: Save meeting to Supabase
    const saveResponse = await fetch(
      "http://127.0.0.1:8000/api/meetings",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: `Meeting - ${new Date().toLocaleString()}`,
          transcript: finalTranscript,
          meeting_notes: data.meeting_notes,
          source: source,
          duration_seconds: elapsed,
        }),
      }
    );

    const saveData = await saveResponse.json();

    if (!saveResponse.ok) {
      throw new Error(
        saveData.detail || "Meeting generated but could not be saved."
      );
    }

    console.log("Meeting saved successfully:", saveData.meeting);

  } catch (error) {
    console.error("Meeting notes/save error:", error);

    setSummaryError(
      error instanceof Error
        ? error.message
        : "Something went wrong."
    );
  } finally {
    setIsGeneratingNotes(false);
  }
};

  const copyMeetingNotes = async () => {
    if (!meetingNotes) return;

    const notesText = `
MEETING SUMMARY
${meetingNotes.meeting_summary}

KEY POINTS
${meetingNotes.key_points?.map((point: string) => `• ${point}`).join("\n")}

DECISIONS MADE
${meetingNotes.decisions?.map((decision: string) => `• ${decision}`).join("\n")}

ACTION ITEMS
${meetingNotes.action_items
  ?.map(
    (item: any, index: number) =>
      `${index + 1}. ${item.task}\n   Owner: ${item.owner || "Not assigned"}\n   Deadline: ${item.deadline || "Not specified"}`
  )
  .join("\n\n")}

CONCLUSION
${meetingNotes.conclusion}
`;

    try {
      await navigator.clipboard.writeText(notesText.trim());
      alert("Meeting notes copied successfully!");
    } catch (error) {
      console.error("Copy failed:", error);
      alert("Unable to copy meeting notes.");
    }
  };

  const downloadMeetingNotesTXT = () => {
    if (!meetingNotes) return;

    const notesText = `
VINXA - AI MEETING NOTES
========================================

MEETING SUMMARY
${meetingNotes.meeting_summary}

KEY POINTS
${meetingNotes.key_points?.map((point: string) => `• ${point}`).join("\n")}

DECISIONS MADE
${meetingNotes.decisions?.map((decision: string) => `• ${decision}`).join("\n")}

ACTION ITEMS
${meetingNotes.action_items
  ?.map(
    (item: any, index: number) =>
      `${index + 1}. ${item.task}
   Owner: ${item.owner || "Not assigned"}
   Deadline: ${item.deadline || "Not specified"}`
  )
  .join("\n\n")}

CONCLUSION
${meetingNotes.conclusion}

========================================
Generated by Vinxa AI Meeting Assistant
`;

    const blob = new Blob([notesText.trim()], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `vinxa-meeting-notes-${Date.now()}.txt`;
    link.click();

    URL.revokeObjectURL(url);
  };

const downloadMeetingNotesPDF = () => {
  if (!meetingNotes) return;

  const doc = new jsPDF();

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const contentWidth = pageWidth - margin * 2;
  let y = 25;

  const addSection = (heading: string, content: string) => {
    if (y > pageHeight - 35) {
      doc.addPage();
      y = 25;
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(124, 58, 237);
    doc.text(heading, margin, y);

    y += 9;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(55, 65, 81);

    const lines = doc.splitTextToSize(content, contentWidth);

    lines.forEach((line: string) => {
      if (y > pageHeight - 20) {
        doc.addPage();
        y = 25;
      }

      doc.text(line, margin, y);
      y += 6;
    });

    y += 10;
  };

  // Document title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(124, 58, 237);
  doc.text("VINXA", margin, y);

  y += 9;

  doc.setFontSize(15);
  doc.setTextColor(30, 30, 30);
  doc.text("AI Meeting Notes", margin, y);

  y += 15;

  addSection("MEETING SUMMARY", meetingNotes.meeting_summary || "");

  addSection(
    "KEY POINTS",
    meetingNotes.key_points?.map((point: string) => `• ${point}`).join("\n") || "None"
  );

  addSection(
    "DECISIONS MADE",
    meetingNotes.decisions?.map((decision: string) => `• ${decision}`).join("\n") || "None"
  );

  const actionItems =
    meetingNotes.action_items
      ?.map(
        (item: any, index: number) =>
          `${index + 1}. ${item.task}\nOwner: ${item.owner || "Not assigned"}\nDeadline: ${item.deadline || "Not specified"}`
      )
      .join("\n\n") || "None";

  addSection("ACTION ITEMS", actionItems);

  addSection("CONCLUSION", meetingNotes.conclusion || "");

  doc.save(`vinxa-meeting-notes-${Date.now()}.pdf`);
};
  return (
    <main className="min-h-screen bg-[#09090b] px-5 py-7 text-zinc-100 md:px-12">
      <header className="flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to dashboard
        </Link>

        <div className="flex items-center gap-2">
          <AudioLines className="text-violet-400" size={23} />
          <span className="text-lg font-semibold">vinxa</span>
        </div>
      </header>

      <section className="mx-auto mt-20 max-w-3xl">
        <div className="text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300">
            <Sparkles size={27} />
          </div>

          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
            Start a new meeting
          </h1>

          <p className="mt-3 text-sm text-zinc-500">
            Choose what you want Vinxa to listen to.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2">
          <button
            onClick={() => !isRecording && setSource("mic")}
            disabled={isRecording}
            className={`rounded-2xl border p-7 text-left transition ${
              source === "mic"
                ? "border-violet-500 bg-violet-500/10"
                : "border-white/[0.08] bg-[#111114] hover:border-white/20"
            }`}
          >
            <div className="mb-6 flex items-center justify-between">
              <Mic size={27} className="text-violet-300" />
              {source === "mic" && (
                <span className="text-xs text-violet-300">Selected</span>
              )}
            </div>
            <h2 className="text-lg font-semibold">Microphone</h2>
            <p className="mt-2 text-sm leading-6 text-zinc-500">
              Capture your voice and nearby conversations using your microphone.
            </p>
          </button>

          <button
            onClick={() => !isRecording && setSource("tab")}
            disabled={isRecording}
            className={`rounded-2xl border p-7 text-left transition ${
              source === "tab"
                ? "border-violet-500 bg-violet-500/10"
                : "border-white/[0.08] bg-[#111114] hover:border-white/20"
            }`}
          >
            <div className="mb-6 flex items-center justify-between">
              <Monitor size={27} className="text-violet-300" />
              {source === "tab" && (
                <span className="text-xs text-violet-300">Selected</span>
              )}
            </div>
            <h2 className="text-lg font-semibold">Browser tab</h2>
            <p className="mt-2 text-sm leading-6 text-zinc-500">
              Capture audio from a Chrome browser tab, including online meetings.
            </p>
          </button>
        </div>

        <div className="mt-8 rounded-2xl border border-white/[0.07] bg-[#111114] p-6">
          <div className="flex items-center justify-center gap-2 text-sm text-zinc-400">
            <ShieldCheck size={17} className="text-emerald-400" />
            Your recording starts only after you grant permission.
          </div>

          <div className="my-9 flex flex-col items-center">
            <div
              className={`mb-5 flex h-24 w-24 items-center justify-center rounded-full ${
                isRecording
                  ? "bg-red-500/15 text-red-400"
                  : "bg-violet-500/10 text-violet-300"
              }`}
            >
              {isRecording ? (
                <Radio size={39} className="animate-pulse" />
              ) : (
                <AudioLines size={39} />
              )}
            </div>

            <p className="text-lg font-medium">{status}</p>

            <p className="mt-3 font-mono text-3xl font-semibold tracking-wider">
              {formatTime(elapsed)}
            </p>

            <p className="mt-2 text-xs text-zinc-500">
              {isRecording ? "Audio is being captured" : "Recording duration"}
            </p>
          </div>

          {error && (
            <p className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-center text-sm text-red-300">
              {error}
            </p>
          )}

          <button
            onClick={isRecording ? stopRecording : startRecording}
            className={`flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold transition ${
              isRecording
                ? "bg-red-500/15 text-red-300 hover:bg-red-500/25"
                : "bg-violet-500 text-white hover:bg-violet-400"
            }`}
          >
            {isRecording ? (
              <>
                <Square size={16} /> Stop Recording
              </>
            ) : (
              <>
                <Mic size={17} /> Start Recording
              </>
            )}
          </button>

          {!isRecording && status === "Recording saved successfully" && (
            <p className="mt-4 flex items-center justify-center gap-2 text-xs text-emerald-400">
              <Download size={14} />
              Your audio file has been downloaded.
            </p>
          )}
        </div>

        {/* Live Transcript */}
        <div className="mt-6 rounded-2xl border border-white/[0.07] bg-[#111114] p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Live Transcript</h2>
            <span className="text-xs text-zinc-500">
              {connectionStatus}
            </span>
          </div>

          <div className="min-h-32 space-y-4">
            {Object.entries(speakerNames).length > 0 && (
              <div className="mb-5 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                <h3 className="mb-3 text-sm font-medium text-zinc-300">
                  Meeting Participants
                </h3>

                <div className="space-y-3">
                  {Object.entries(speakerNames).map(([speakerId, name]) => (
                    <div
                      key={speakerId}
                      className="flex items-center gap-3"
                    >
                      <span className="w-24 shrink-0 text-xs text-zinc-500">
                        Speaker {Number(speakerId) + 1}
                      </span>

                      <input
                        type="text"
                        value={name}
                        onChange={(e) => {
                          setSpeakerNames((previous) => ({
                            ...previous,
                            [Number(speakerId)]: e.target.value,
                          }));
                        }}
                        placeholder="Enter participant name"
                        className="w-full rounded-lg border border-white/10 bg-[#09090b] px-3 py-2 text-sm text-white outline-none transition focus:border-violet-500"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {speakerTranscript.length === 0 && !interimTranscript && (
              <p className="text-sm text-zinc-500">
                Your transcript will appear here...
              </p>
            )}

            {speakerTranscript.map((segment, index) => (
              <div key={index} className="flex flex-col gap-1">
                {/* Timestamp */}
                <span className="text-xs font-mono text-zinc-500">
                  {formatTime(Math.floor(segment.timestamp))}
                </span>

                {/* Speaker Label */}
                <span
                  className={`w-fit rounded-md px-2 py-1 text-xs font-medium ${
                    segment.speaker === null
                      ? "bg-zinc-500/10 text-zinc-400"
                      : segment.speaker === 0
                      ? "bg-blue-500/10 text-blue-400"
                      : segment.speaker === 1
                      ? "bg-emerald-500/10 text-emerald-400"
                      : "bg-violet-500/10 text-violet-400"
                  }`}
                >
                  {segment.speaker === null
                    ? "Speaker unidentified"
                    : speakerNames[segment.speaker]?.trim() ||
                      `Speaker ${segment.speaker + 1}`}
                </span>

                {/* Transcript Text */}
                <p className="text-sm leading-7 text-zinc-300">
                  {segment.text}
                </p>
              </div>
            ))}

            {/* Interim Transcript */}
            {interimTranscript && (
              <div className="flex flex-col gap-1">
                <span className="w-fit rounded-md bg-violet-500/10 px-2 py-1 text-xs font-medium text-violet-400">
                  Listening...
                </span>

                <p className="text-sm leading-7 text-violet-300">
                  {interimTranscript}
                </p>
              </div>
            )}
          </div>

          {/* Generate Meeting Notes Button */}
          {!isRecording &&
            (transcript.trim() || speakerTranscript.length > 0) && (
              <button
                onClick={generateMeetingNotes}
                disabled={isGeneratingNotes}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-500 py-3.5 text-sm font-semibold text-white transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Sparkles size={17} />
                {isGeneratingNotes
                  ? "Generating Meeting Notes..."
                  : "Generate Meeting Notes"}
              </button>
            )}

          {/* Summary Error */}
          {summaryError && (
            <p className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
              {summaryError}
            </p>
          )}

          {/* Generated Meeting Notes */}
          {meetingNotes && (
            <div className="mt-8 space-y-6 border-t border-white/[0.08] pt-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles size={20} className="text-violet-400" />
                  <h2 className="text-xl font-semibold">AI Meeting Notes</h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={copyMeetingNotes}
                    className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/10 hover:text-white"
                  >
                    <Download size={16} />
                    Copy Notes
                  </button>

                  <button
                    onClick={downloadMeetingNotesTXT}
                    className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/10 hover:text-white"
                  >
                    <Download size={16} />
                    Download TXT
                  </button>

                  <button
                    onClick={downloadMeetingNotesPDF}
                    className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/10 hover:text-white"
                  >
                    <Download size={16} />
                    Download PDF
                  </button>
                </div>
              </div>

              {/* Meeting Summary */}
              <div>
                <h3 className="mb-2 text-sm font-semibold text-violet-300">
                  Meeting Summary
                </h3>
                <p className="text-sm leading-7 text-zinc-300">
                  {meetingNotes.meeting_summary}
                </p>
              </div>

              {/* Key Points */}
              <div>
                <h3 className="mb-3 text-sm font-semibold text-violet-300">
                  Key Points
                </h3>
                <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-zinc-300">
                  {meetingNotes.key_points?.map((point: string, index: number) => (
                    <li key={index}>{point}</li>
                  ))}
                </ul>
              </div>

              {/* Decisions */}
              <div>
                <h3 className="mb-3 text-sm font-semibold text-violet-300">
                  Decisions Made
                </h3>
                <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-zinc-300">
                  {meetingNotes.decisions?.map((decision: string, index: number) => (
                    <li key={index}>{decision}</li>
                  ))}
                </ul>
              </div>

              {/* Action Items */}
              <div>
                <h3 className="mb-3 text-sm font-semibold text-violet-300">
                  Action Items
                </h3>
                <div className="space-y-3">
                  {meetingNotes.action_items?.map((item: any, index: number) => (
                    <div
                      key={index}
                      className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4"
                    >
                      <p className="text-sm font-medium text-zinc-200">
                        {item.task}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-4 text-xs text-zinc-500">
                        <span>Owner: {item.owner || "Not assigned"}</span>
                        <span>Deadline: {item.deadline || "Not specified"}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Conclusion */}
              <div>
                <h3 className="mb-2 text-sm font-semibold text-violet-300">
                  Conclusion
                </h3>
                <p className="text-sm leading-7 text-zinc-300">
                  {meetingNotes.conclusion}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}