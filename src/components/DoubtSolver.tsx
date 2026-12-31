import { HelpCircle, Send, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { fetchDoubtReply } from "../services/studyApi";
import type { DoubtMessage } from "../types/study";
import { ErrorAlert } from "./StatusFeedback";

interface DoubtSolverProps {
  messages: DoubtMessage[];
  onMessagesChange: (next: DoubtMessage[]) => void;
  onClearThread: () => void;
}

const STARTER_DOUBTS = [
  "Why is the time complexity of binary search O(log n)?",
  "What is the real difference between mitosis and meiosis?",
  "How do I know when to use sine vs cosine in physics vectors?",
  "Can you explain pointers in C with a simple analogy?",
];

export default function DoubtSolver({
  messages,
  onMessagesChange,
  onClearThread,
}: DoubtSolverProps) {
  const [question, setQuestion] = useState("");
  const [subject, setSubject] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, loading]);

  const sendMessage = async (promptText: string) => {
    const cleaned = promptText.trim();
    if (cleaned.length < 2 || loading) return;

    const userMsg: DoubtMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: cleaned,
      createdAt: Date.now(),
    };

    const nextWithUser = [...messages, userMsg];
    onMessagesChange(nextWithUser);
    setQuestion("");
    setError(null);
    setLastFailedPrompt(null);
    setLoading(true);

    try {
      const reply = await fetchDoubtReply({
        message: cleaned,
        subject: subject.trim() || undefined,
        history: messages.map((m) => ({ role: m.role, text: m.text })),
      });

      const assistantMsg: DoubtMessage = {
        id: `a-${Date.now() + 1}`,
        role: "assistant",
        text: reply.answer,
        createdAt: Date.now(),
        structured: reply,
      };
      onMessagesChange([...nextWithUser, assistantMsg]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not answer your question. Please try again."
      );
      setLastFailedPrompt(cleaned);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(question);
  };

  const handleRetry = () => {
    if (!lastFailedPrompt) return;
    // Retry against existing history without duplicating the failed user bubble
    const previousHistory = messages.slice(0, -1);
    setError(null);
    setLoading(true);
    fetchDoubtReply({
      message: lastFailedPrompt,
      subject: subject.trim() || undefined,
      history: previousHistory.map((m) => ({ role: m.role, text: m.text })),
    })
      .then((reply) => {
        const assistantMsg: DoubtMessage = {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: reply.answer,
          createdAt: Date.now(),
          structured: reply,
        };
        onMessagesChange([...messages, assistantMsg]);
        setLastFailedPrompt(null);
      })
      .catch((err) => {
        setError(
          err instanceof Error
            ? err.message
            : "Could not answer your question. Please try again."
        );
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-purple-400">Study Tool 04</p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Doubt Solver
          </h1>
          <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-slate-400">
            Stuck on a concept or practice problem? Ask in plain English and get a clear, step-by-step tutoring response.
          </p>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={onClearThread}
            className="inline-flex items-center gap-2 self-start sm:self-end rounded-lg border border-[#2D385C] bg-[#111524] px-3.5 py-2 text-xs font-semibold text-slate-300 transition-colors hover:border-rose-400/40 hover:text-rose-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear chat
          </button>
        )}
      </div>

      {/* Main Conversation Container */}
      <div className="flex flex-col rounded-2xl border border-[#1F2740] bg-[#111524] overflow-hidden">
        {/* Optional Subject Strip */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-[#1F2740] bg-[#0D1120] px-5 py-3">
          <label
            htmlFor="doubt-subject"
            className="text-xs font-medium text-slate-400 whitespace-nowrap"
          >
            Optional subject context
          </label>
          <input
            id="doubt-subject"
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g., Linear Algebra, Chemistry, Python"
            className="w-full sm:max-w-xs rounded-lg border border-[#26304F] bg-[#090B14] px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-400 focus:outline-none"
          />
        </div>

        {/* Messages Feed */}
        <div className="min-h-[340px] max-h-[540px] overflow-y-auto p-5 sm:p-6 space-y-5">
          {messages.length === 0 ? (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center text-center py-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-purple-500/25 bg-purple-500/10 text-purple-300">
                <HelpCircle className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-display text-lg font-semibold text-white">
                Ask any study question
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-slate-400">
                Type your doubt below or pick one of these common starter questions to begin a real Gemini conversation.
              </p>

              <div className="mt-6 grid w-full max-w-2xl grid-cols-1 gap-2.5 sm:grid-cols-2">
                {STARTER_DOUBTS.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => void sendMessage(starter)}
                    className="rounded-xl border border-[#1F2740] bg-[#0D1120] p-3.5 text-left text-xs leading-relaxed text-slate-200 transition-colors hover:border-indigo-400/45 hover:bg-[#151B31] cursor-pointer"
                  >
                    {starter}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[92%] sm:max-w-[82%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed ${
                      isUser
                        ? "brand-gradient-bg text-white"
                        : "border border-[#1F2740] bg-[#0D1120] text-slate-200"
                    }`}
                  >
                    <p
                      className={`mb-1.5 text-[11px] font-semibold ${
                        isUser ? "text-blue-100" : "text-indigo-300"
                      }`}
                    >
                      {isUser ? "You" : "Study Tutor"}
                    </p>
                    <p className="whitespace-pre-wrap">{msg.text}</p>

                    {!isUser && msg.structured && (
                      <div className="mt-3 space-y-3">
                        {msg.structured.keySteps.length > 0 && (
                          <div className="border-t border-[#1F2740] pt-3">
                            <p className="text-xs font-semibold text-white">
                              Step-by-step
                            </p>
                            <ol className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300 list-decimal pl-5 marker:text-indigo-400">
                              {msg.structured.keySteps.map((step, i) => (
                                <li key={i}>{step}</li>
                              ))}
                            </ol>
                          </div>
                        )}

                        {msg.structured.example && (
                          <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-3">
                            <p className="text-xs font-semibold text-blue-300">
                              Example
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-slate-200">
                              {msg.structured.example}
                            </p>
                          </div>
                        )}

                        {msg.structured.followUpSuggestions.length > 0 && (
                          <div className="border-t border-[#1F2740] pt-3">
                            <p className="text-[11px] text-slate-400 mb-2">
                              Ask a follow-up:
                            </p>
                            <div className="flex flex-col items-start gap-1.5">
                              {msg.structured.followUpSuggestions.map((followUp, i) => (
                                <button
                                  key={i}
                                  type="button"
                                  disabled={loading}
                                  onClick={() => void sendMessage(followUp)}
                                  className="text-left text-xs font-medium text-indigo-300 underline decoration-indigo-500/30 underline-offset-4 transition-colors hover:text-white disabled:opacity-50 cursor-pointer"
                                >
                                  {followUp}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {loading && (
            <div className="flex justify-start" role="status" aria-live="polite">
              <div className="flex items-center gap-3 rounded-2xl border border-[#1F2740] bg-[#0D1120] px-4 py-3 text-sm text-slate-300">
                <span
                  className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-indigo-500/30 border-t-indigo-400"
                  aria-hidden="true"
                />
                <span>Thinking through your question…</span>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Error Box */}
        {error && (
          <div className="border-t border-[#1F2740] p-4">
            <ErrorAlert
              message={error}
              onRetry={lastFailedPrompt ? handleRetry : undefined}
            />
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-[#1F2740] bg-[#0D1120] p-4 sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <textarea
              rows={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage(question);
                }
              }}
              placeholder="Ask your question here (Press Enter to send, Shift+Enter for new line)..."
              className="flex-1 rounded-xl border border-[#26304F] bg-[#090B14] px-4 py-2.5 text-sm text-white placeholder-slate-500 transition-colors focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none"
            />
            <button
              type="submit"
              disabled={loading || question.trim().length < 2}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white brand-gradient-bg transition-all disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              Send
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
