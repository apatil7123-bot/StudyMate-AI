import { Check, Copy, Download, FileText, RotateCw } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchSmartNotes } from "../services/studyApi";
import type { NotesFormat, SmartNotes } from "../types/study";
import { ErrorAlert, StudyLoadingCard } from "./StatusFeedback";

interface SmartNotesGeneratorProps {
  initialTopic?: string;
  initialResult?: SmartNotes | null;
  onSaveHistory: (title: string, subtitle: string, data: SmartNotes) => void;
}

const FORMATS: Array<{ id: NotesFormat; label: string }> = [
  { id: "revision", label: "Revision Notes" },
  { id: "cheatsheet", label: "Exam Cheat Sheet" },
  { id: "flashcards", label: "Flashcards Focus" },
];

const QUICK_TOPICS = [
  "HTTP vs HTTPS and TLS Handshake",
  "Cell Mitosis vs Meiosis",
  "Fiscal vs Monetary Policy",
  "SQL Joins Explained",
];

function notesToMarkdown(notes: SmartNotes): string {
  const lines = [
    `# ${notes.title}`,
    "",
    notes.overview,
    "",
    ...notes.sections.flatMap((section) => [
      `## ${section.heading}`,
      ...section.bullets.map((bullet) => `- ${bullet}`),
      "",
    ]),
    "## Key Terms",
    ...notes.keyTerms.map((t) => `- **${t.term}:** ${t.definition}`),
    "",
    "## Flashcards",
    ...notes.flashcards.map((f, i) => `${i + 1}. **Q:** ${f.front}\n   **A:** ${f.back}`),
    "",
    "## Quick Recall Check",
    ...notes.quickRecall.map((q) => `- ${q}`),
  ];
  return lines.join("\n");
}

export default function SmartNotesGenerator({
  initialTopic = "",
  initialResult = null,
  onSaveHistory,
}: SmartNotesGeneratorProps) {
  const [sourceText, setSourceText] = useState(initialTopic);
  const [subject, setSubject] = useState("");
  const [format, setFormat] = useState<NotesFormat>("revision");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SmartNotes | null>(initialResult);
  const [flippedCards, setFlippedCards] = useState<Record<number, boolean>>({});
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialTopic) {
      setSourceText(initialTopic);
    }
  }, [initialTopic]);

  useEffect(() => {
    if (initialResult) {
      setResult(initialResult);
      setFlippedCards({});
      setError(null);
    }
  }, [initialResult]);

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = sourceText.trim();
    if (cleaned.length < 3) {
      setError("Please enter a topic name or paste your lecture text to generate notes.");
      return;
    }

    setLoading(true);
    setError(null);
    setCopied(false);
    setFlippedCards({});
    try {
      const data = await fetchSmartNotes({
        sourceText: cleaned,
        subject: subject.trim() || undefined,
        format,
      });
      setResult(data);
      const formatLabel =
        FORMATS.find((f) => f.id === format)?.label || "Revision Notes";
      const subtitle = subject.trim()
        ? `${subject.trim()} · ${formatLabel}`
        : formatLabel;
      onSaveHistory(data.title || "Study Notes", subtitle, data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to generate notes. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(notesToMarkdown(result));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    if (!result) return;
    const blob = new Blob([notesToMarkdown(result)], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeName = result.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 48);
    link.href = url;
    link.download = `${safeName || "study-notes"}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const toggleCard = (idx: number) => {
    setFlippedCards((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div className="space-y-8 pb-8">
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-indigo-400">Study Tool 02</p>
        <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
          Smart Notes Generator
        </h1>
        <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-slate-400">
          Paste messy lecture text or type any exam topic to create short, scannable revision notes and clickable flashcards.
        </p>
      </div>

      {/* Form */}
      <form
        onSubmit={handleGenerate}
        className="rounded-2xl border border-[#1F2740] bg-[#111524] p-5 sm:p-7 space-y-5"
      >
        <div>
          <div className="flex items-center justify-between gap-4">
            <label
              htmlFor="notes-input"
              className="block text-sm font-medium text-slate-200"
            >
              Topic or lecture text
            </label>
            <span className="text-xs text-slate-500 tabular-nums">
              {sourceText.length.toLocaleString()} / 15,000
            </span>
          </div>
          <textarea
            id="notes-input"
            rows={5}
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            maxLength={15000}
            placeholder="Type a topic like 'TCP/IP Model Layers' or paste notes from your class slides or textbook..."
            className="mt-2 w-full rounded-xl border border-[#26304F] bg-[#0B0E1A] px-4 py-3 text-sm leading-relaxed text-white placeholder-slate-500 transition-colors focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-y"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
          <div className="md:col-span-4">
            <label
              htmlFor="notes-subject"
              className="block text-xs font-medium text-slate-400 mb-2"
            >
              Subject (optional)
            </label>
            <input
              id="notes-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Biology, Economics"
              className="w-full rounded-xl border border-[#26304F] bg-[#0B0E1A] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 transition-colors focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="md:col-span-5">
            <span className="block text-xs font-medium text-slate-400 mb-2">
              Note style
            </span>
            <div className="inline-flex flex-wrap rounded-lg border border-[#1F2740] bg-[#0B0E1A] p-1 gap-1">
              {FORMATS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setFormat(option.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    format === option.id
                      ? "bg-indigo-500/25 text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-3 flex md:justify-end">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[44px] w-full md:w-auto items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white brand-gradient-bg transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="h-4 w-4" />
              {loading ? "Generating..." : "Generate Notes"}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#1F2740] pt-4">
          <span className="text-xs text-slate-500">Try a topic:</span>
          {QUICK_TOPICS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setSourceText(item)}
              className="text-xs font-medium text-indigo-300 underline decoration-indigo-500/30 underline-offset-4 transition-colors hover:text-white hover:decoration-white cursor-pointer"
            >
              {item}
            </button>
          ))}
        </div>
      </form>

      {error && <ErrorAlert message={error} onRetry={() => handleGenerate()} />}

      {loading && (
        <StudyLoadingCard
          label="Creating your revision notes"
          detail="Gemini is summarizing the key points, terms, and active-recall flashcards."
          rows={3}
        />
      )}

      {!loading && result && (
        <article className="space-y-8 rounded-2xl border border-[#1F2740] bg-[#111524] p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between border-b border-[#1F2740] pb-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                {result.title}
              </h2>
              <p className="mt-2.5 max-w-3xl text-sm sm:text-base leading-relaxed text-slate-300">
                {result.overview}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-2 rounded-lg border border-[#2D385C] bg-[#0B0E1A] px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-indigo-400/50 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-2 rounded-lg border border-[#2D385C] bg-[#0B0E1A] px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-indigo-400/50 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Download .md
              </button>
            </div>
          </div>

          {/* Note Sections */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {result.sections.map((section, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#1F2740] bg-[#0D1120] p-5"
              >
                <h3 className="font-display text-base font-semibold text-white">
                  {section.heading}
                </h3>
                <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-300 list-disc pl-5 marker:text-indigo-400">
                  {section.bullets.map((bullet, bIdx) => (
                    <li key={bIdx}>{bullet}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Flashcards */}
          {result.flashcards.length > 0 && (
            <div className="border-t border-[#1F2740] pt-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">
                    Active-recall flashcards
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Click any card to reveal or hide the answer.
                  </p>
                </div>
                <span className="text-xs text-slate-500 tabular-nums">
                  {result.flashcards.length} cards
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {result.flashcards.map((card, idx) => {
                  const isFlipped = Boolean(flippedCards[idx]);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleCard(idx)}
                      className={`flex min-h-[140px] flex-col justify-between rounded-xl border p-5 text-left transition-all duration-150 cursor-pointer ${
                        isFlipped
                          ? "border-purple-400/45 bg-purple-500/10"
                          : "border-[#1F2740] bg-[#0D1120] hover:border-indigo-400/40"
                      }`}
                    >
                      <div>
                        <span className="text-xs font-medium text-indigo-300">
                          {isFlipped ? "Answer" : `Card ${idx + 1} · Question`}
                        </span>
                        <p className="mt-2 text-sm leading-relaxed text-slate-100">
                          {isFlipped ? card.back : card.front}
                        </p>
                      </div>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-xs text-slate-400">
                        <RotateCw className="h-3 w-3" />
                        {isFlipped ? "Show question" : "Reveal answer"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Key Terms & Quick Recall */}
          <div className="grid grid-cols-1 gap-8 border-t border-[#1F2740] pt-6 md:grid-cols-2">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Key definitions
              </h3>
              <dl className="mt-3 space-y-3">
                {result.keyTerms.map((term, idx) => (
                  <div key={idx} className="border-b border-[#1F2740]/70 pb-3 last:border-0">
                    <dt className="text-sm font-semibold text-blue-200">{term.term}</dt>
                    <dd className="mt-1 text-sm text-slate-400 leading-relaxed">
                      {term.definition}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Quick recall self-check
              </h3>
              <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-300 list-decimal pl-5 marker:text-purple-400 marker:font-mono">
                {result.quickRecall.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ol>
            </div>
          </div>
        </article>
      )}
    </div>
  );
}
