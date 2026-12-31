import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  FileText,
  Lightbulb,
  ListChecks,
} from "lucide-react";
import { useEffect, useState } from "react";
import { fetchTopicExplanation } from "../services/studyApi";
import type { ExplanationLevel, TopicExplanation } from "../types/study";
import { ErrorAlert, StudyLoadingCard } from "./StatusFeedback";

interface TopicExplainerProps {
  initialTopic?: string;
  initialResult?: TopicExplanation | null;
  onSaveHistory: (title: string, subtitle: string, data: TopicExplanation) => void;
  onSendToNotes: (topic: string) => void;
  onSendToQuiz: (topic: string) => void;
}

const LEVELS: Array<{ id: ExplanationLevel; label: string }> = [
  { id: "beginner", label: "Beginner" },
  { id: "intermediate", label: "College Level" },
  { id: "exam", label: "Exam Ready" },
];

const SUGGESTED_TOPICS = [
  "Big O Notation",
  "Photosynthesis Light Reaction",
  "Supply and Demand Elasticity",
  "Newton's Second Law",
  "Database Normalization",
];

function explanationToMarkdown(data: TopicExplanation): string {
  const lines = [
    `# ${data.title}`,
    `_${data.levelLabel}_`,
    "",
    data.summary,
    "",
    `## Real-World Analogy`,
    data.analogy,
    "",
    `## Step-by-Step Breakdown`,
    ...data.steps.flatMap((step) => [
      `### ${step.stepNumber}. ${step.heading}`,
      step.explanation,
      `**Key takeaway:** ${step.keyPoint}`,
      "",
    ]),
    `## Key Terms`,
    ...data.keyTerms.map((term) => `- **${term.term}:** ${term.definition}`),
    "",
    `## Common Mistakes`,
    ...data.commonMistakes.map((mistake) => `- ${mistake}`),
    "",
    `## Exam Tip`,
    data.examTip,
  ];
  return lines.join("\n");
}

export default function TopicExplainer({
  initialTopic = "",
  initialResult = null,
  onSaveHistory,
  onSendToNotes,
  onSendToQuiz,
}: TopicExplainerProps) {
  const [topic, setTopic] = useState(initialTopic);
  const [subject, setSubject] = useState("");
  const [level, setLevel] = useState<ExplanationLevel>("beginner");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TopicExplanation | null>(initialResult);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialTopic) {
      setTopic(initialTopic);
    }
  }, [initialTopic]);

  useEffect(() => {
    if (initialResult) {
      setResult(initialResult);
      setError(null);
    }
  }, [initialResult]);

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = topic.trim();
    if (cleaned.length < 2) {
      setError("Please enter a topic name so we can explain it step by step.");
      return;
    }

    setLoading(true);
    setError(null);
    setCopied(false);
    try {
      const data = await fetchTopicExplanation({
        topic: cleaned,
        subject: subject.trim() || undefined,
        level,
      });
      setResult(data);
      const subtitle = subject.trim()
        ? `${subject.trim()} · ${data.levelLabel}`
        : data.levelLabel;
      onSaveHistory(data.title || cleaned, subtitle, data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to explain topic. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(explanationToMarkdown(result));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-8 pb-8">
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-blue-400">Study Tool 01</p>
        <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
          AI Topic Explainer
        </h1>
        <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-slate-400">
          Enter any topic from your syllabus and receive a simple, structured, step-by-step explanation tailored to your level.
        </p>
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleGenerate}
        className="rounded-2xl border border-[#1F2740] bg-[#111524] p-5 sm:p-7 space-y-5"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-8">
            <label
              htmlFor="explainer-topic"
              className="block text-sm font-medium text-slate-200"
            >
              Topic to explain
            </label>
            <input
              id="explainer-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Operating System Deadlocks, Recursion, Krebs Cycle"
              className="mt-2 w-full rounded-xl border border-[#26304F] bg-[#0B0E1A] px-4 py-3 text-sm text-white placeholder-slate-500 transition-colors focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div className="md:col-span-4">
            <label
              htmlFor="explainer-subject"
              className="block text-sm font-medium text-slate-200"
            >
              Subject (optional)
            </label>
            <input
              id="explainer-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Computer Science"
              className="mt-2 w-full rounded-xl border border-[#26304F] bg-[#0B0E1A] px-4 py-3 text-sm text-white placeholder-slate-500 transition-colors focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="block text-xs font-medium text-slate-400 mb-2">
              Explanation depth
            </span>
            <div className="inline-flex rounded-lg border border-[#1F2740] bg-[#0B0E1A] p-1 gap-1">
              {LEVELS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setLevel(option.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    level === option.id
                      ? "bg-indigo-500/25 text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white brand-gradient-bg transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="h-4 w-4" />
            {loading ? "Explaining..." : "Explain Topic"}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#1F2740] pt-4">
          <span className="text-xs text-slate-500">Quick prompts:</span>
          {SUGGESTED_TOPICS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => setTopic(suggestion)}
              className="text-xs font-medium text-indigo-300 underline decoration-indigo-500/30 underline-offset-4 transition-colors hover:text-white hover:decoration-white cursor-pointer"
            >
              {suggestion}
            </button>
          ))}
        </div>
      </form>

      {error && <ErrorAlert message={error} onRetry={() => handleGenerate()} />}

      {loading && (
        <StudyLoadingCard
          label="Building your step-by-step explanation"
          detail="Gemini is breaking this topic down into clear, beginner-friendly steps."
          rows={4}
        />
      )}

      {!loading && result && (
        <article className="space-y-8 rounded-2xl border border-[#1F2740] bg-[#111524] p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between border-b border-[#1F2740] pb-6">
            <div>
              <p className="text-xs font-medium text-indigo-300">{result.levelLabel}</p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
                {result.title}
              </h2>
              <p className="mt-3 max-w-3xl text-sm sm:text-base leading-relaxed text-slate-300">
                {result.summary}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-[#2D385C] bg-[#0B0E1A] px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-indigo-400/50 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy guide
                </>
              )}
            </button>
          </div>

          {/* Analogy */}
          <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-blue-300">
              <Lightbulb className="h-4 w-4" />
              Simple analogy
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">{result.analogy}</p>
          </div>

          {/* Step-by-Step Breakdown */}
          <div>
            <h3 className="font-display text-lg font-semibold text-white">
              Step-by-step breakdown
            </h3>
            <div className="mt-4 divide-y divide-[#1F2740]">
              {result.steps.map((step, index) => (
                <div key={`${step.stepNumber}-${index}`} className="py-5 first:pt-2 last:pb-0">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-sm font-semibold text-indigo-400 tabular-nums shrink-0">
                      {String(step.stepNumber || index + 1).padStart(2, "0")}.
                    </span>
                    <div className="space-y-2 min-w-0">
                      <h4 className="font-display text-base font-semibold text-white">
                        {step.heading}
                      </h4>
                      <p className="text-sm leading-relaxed text-slate-300">
                        {step.explanation}
                      </p>
                      <p className="text-xs leading-relaxed text-blue-200/90">
                        Key takeaway: {step.keyPoint}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Key Terms & Common Mistakes */}
          <div className="grid grid-cols-1 gap-8 border-t border-[#1F2740] pt-6 md:grid-cols-2">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Key terms to know
              </h3>
              <dl className="mt-3 space-y-3">
                {result.keyTerms.map((item, idx) => (
                  <div key={idx} className="border-b border-[#1F2740]/70 pb-3 last:border-0">
                    <dt className="text-sm font-semibold text-indigo-200">{item.term}</dt>
                    <dd className="mt-1 text-sm text-slate-400 leading-relaxed">
                      {item.definition}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="space-y-6">
              <div>
                <h3 className="flex items-center gap-2 font-display text-base font-semibold text-white">
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                  Common mistakes to avoid
                </h3>
                <ul className="mt-3 space-y-2.5 text-sm text-slate-300 leading-relaxed list-disc pl-5 marker:text-amber-400/70">
                  {result.commonMistakes.map((mistake, idx) => (
                    <li key={idx}>{mistake}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-purple-500/25 bg-purple-500/5 p-4">
                <p className="text-xs font-semibold text-purple-300">Exam tip</p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                  {result.examTip}
                </p>
              </div>
            </div>
          </div>

          {/* Next Study Actions */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#1F2740] pt-6">
            <p className="text-sm text-slate-400">Ready to revise or test yourself on this topic?</p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onSendToNotes(result.title)}
                className="inline-flex items-center gap-2 rounded-lg border border-[#2D385C] bg-[#0B0E1A] px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-indigo-400/50 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" />
                Make notes
              </button>
              <button
                type="button"
                onClick={() => onSendToQuiz(result.title)}
                className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white brand-gradient-bg transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ListChecks className="h-3.5 w-3.5" />
                Take MCQ quiz
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </article>
      )}
    </div>
  );
}
