import {
  ArrowRight,
  BookOpen,
  FileText,
  HelpCircle,
  ListChecks,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import type { SavedStudyItem, StudyView } from "../types/study";
import { formatRelativeTime } from "../utils/storage";

interface WelcomeDashboardProps {
  history: SavedStudyItem[];
  onNavigate: (view: StudyView) => void;
  onOpenHistoryItem: (item: SavedStudyItem) => void;
  onDeleteHistoryItem: (id: string) => void;
  onClearHistory: () => void;
}

const FEATURES: Array<{
  id: Exclude<StudyView, "home">;
  number: string;
  title: string;
  description: string;
  actionLabel: string;
  icon: typeof BookOpen;
  accentClass: string;
}> = [
  {
    id: "explainer",
    number: "01",
    title: "AI Topic Explainer",
    description:
      "Enter any difficult concept and get a plain-English, step-by-step breakdown with analogies, key terms, and common exam mistakes.",
    actionLabel: "Explain a topic",
    icon: BookOpen,
    accentClass: "text-blue-400 bg-blue-500/10 border-blue-500/25",
  },
  {
    id: "notes",
    number: "02",
    title: "Smart Notes Generator",
    description:
      "Turn a topic or pasted lecture text into crisp revision notes, cheat sheets, and active-recall flashcards ready for exam night.",
    actionLabel: "Create notes",
    icon: FileText,
    accentClass: "text-indigo-400 bg-indigo-500/10 border-indigo-500/25",
  },
  {
    id: "quiz",
    number: "03",
    title: "MCQ Quiz Generator",
    description:
      "Practice with tailored multiple-choice questions, four clear options, instant grading, and detailed explanations for every answer.",
    actionLabel: "Start a quiz",
    icon: ListChecks,
    accentClass: "text-violet-400 bg-violet-500/10 border-violet-500/25",
  },
  {
    id: "doubt",
    number: "04",
    title: "Doubt Solver",
    description:
      "Ask any homework or concept question in simple English and continue the conversation with step-by-step tutoring answers.",
    actionLabel: "Ask a question",
    icon: HelpCircle,
    accentClass: "text-purple-400 bg-purple-500/10 border-purple-500/25",
  },
];

const HERO_IMAGE_PATH = "/src/assets/images/hero_study_abstract_1798647814077.jpg";

export default function WelcomeDashboard({
  history,
  onNavigate,
  onOpenHistoryItem,
  onDeleteHistoryItem,
  onClearHistory,
}: WelcomeDashboardProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <div className="space-y-16 pb-8">
      {/* Hero Split */}
      <section className="hero-radial-glow rounded-3xl border border-[#1F2740] bg-[#0D1120] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center p-7 sm:p-10 lg:p-12">
            <p className="text-xs font-medium tracking-wide text-indigo-300">
              AI-powered study companion for college students
            </p>
            <h1 className="mt-4 font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.1] text-white">
              Understand tough topics faster with{" "}
              <span className="brand-gradient-text">GenAI Study Assistant</span>
            </h1>
            <p className="mt-5 max-w-xl text-base sm:text-lg leading-relaxed text-slate-300">
              Break down complex lectures into simple steps, generate focused revision notes,
              test yourself with MCQ quizzes, and clear up doubts anytime before exams.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onNavigate("explainer")}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white brand-gradient-bg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D1120]"
              >
                Start Explaining
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate("quiz")}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#2D385C] bg-[#14192C] px-5 py-2.5 text-sm font-semibold text-slate-100 transition-colors hover:border-indigo-400/50 hover:bg-[#1A2038] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Generate a Quiz
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-[360px] bg-[#090B14]">
            {!imageFailed ? (
              <img
                src={HERO_IMAGE_PATH}
                alt="Minimalist dark smoked glass prisms illuminated with blue and violet rim light"
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0F172A] via-[#171A38] to-[#1E1438] p-8">
                <div className="flex flex-col items-center text-center gap-3">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-400/30 bg-indigo-500/15 text-indigo-300">
                    <BookOpen className="h-7 w-7" />
                  </div>
                  <p className="font-display text-sm font-semibold text-slate-200">
                    Focused exam preparation workspace
                  </p>
                </div>
              </div>
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D1120] via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#0D1120] lg:via-[#0D1120]/20 lg:to-transparent"
            />
          </div>
        </div>
      </section>

      {/* Four Feature Cards */}
      <section aria-labelledby="study-tools-heading">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="study-tools-heading"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white"
            >
              Choose a study tool
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-slate-400">
              Every tool generates fresh, real responses using Gemini AI.
            </p>
          </div>
          <p className="text-xs text-slate-500 tabular-nums">4 tools available</p>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <button
                key={feature.id}
                type="button"
                onClick={() => onNavigate(feature.id)}
                className="group flex flex-col justify-between rounded-2xl border border-[#1F2740] bg-[#111524] p-6 sm:p-7 text-left transition-all duration-150 hover:border-indigo-400/45 hover:bg-[#151A2E] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
              >
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <div
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${feature.accentClass}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
                      {feature.number}
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-xl font-semibold text-white group-hover:text-blue-200 transition-colors">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    {feature.description}
                  </p>
                </div>

                <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-indigo-300 group-hover:text-white transition-colors">
                  <span>{feature.actionLabel}</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Real Study Sessions (Empty unless user generates content) */}
      <section
        aria-labelledby="recent-history-heading"
        className="border-t border-[#1F2740] pt-10"
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2
              id="recent-history-heading"
              className="font-display text-xl font-semibold text-white"
            >
              Recent study sessions
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Saved locally in your browser whenever you generate explanations, notes, or quizzes.
            </p>
          </div>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="text-xs font-medium text-slate-400 transition-colors hover:text-rose-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Clear all
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="mt-5 rounded-xl border border-[#1F2740]/80 bg-[#0D1120] px-6 py-8 text-center">
            <p className="text-sm text-slate-300">No saved sessions yet.</p>
            <p className="mt-1 text-xs text-slate-500">
              Run any tool above and your real Gemini-generated results will appear here for quick revision.
            </p>
          </div>
        ) : (
          <div className="mt-5 divide-y divide-[#1F2740] rounded-2xl border border-[#1F2740] bg-[#111524]">
            {history.map((item) => {
              const typeLabel =
                item.type === "explainer"
                  ? "Explanation"
                  : item.type === "notes"
                    ? "Notes"
                    : "Quiz";
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-[#161B2F]"
                >
                  <button
                    type="button"
                    onClick={() => onOpenHistoryItem(item)}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <p className="truncate font-display text-sm font-semibold text-white">
                      {item.title}
                    </p>
                    <p className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                      <span>{typeLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{item.subtitle}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums whitespace-nowrap">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteHistoryItem(item.id)}
                    aria-label={`Remove ${item.title}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-rose-500/10 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
