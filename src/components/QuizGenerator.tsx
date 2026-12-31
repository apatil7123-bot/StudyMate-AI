import {
  CheckCircle2,
  ListChecks,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { fetchQuiz } from "../services/studyApi";
import type { GeneratedQuiz, QuizDifficulty } from "../types/study";
import { ErrorAlert, StudyLoadingCard } from "./StatusFeedback";

interface QuizGeneratorProps {
  initialTopic?: string;
  initialResult?: GeneratedQuiz | null;
  onSaveHistory: (title: string, subtitle: string, data: GeneratedQuiz) => void;
}

const DIFFICULTIES: Array<{ id: QuizDifficulty; label: string }> = [
  { id: "easy", label: "Easy" },
  { id: "medium", label: "Medium" },
  { id: "hard", label: "Hard" },
];

const QUESTION_COUNTS = [3, 5, 8];

const OPTION_LETTERS = ["A", "B", "C", "D"];

const QUICK_QUIZ_TOPICS = [
  "Data Structures: Stacks and Queues",
  "Thermodynamics First Law",
  "World War II Causes",
  "Object-Oriented Programming",
];

export default function QuizGenerator({
  initialTopic = "",
  initialResult = null,
  onSaveHistory,
}: QuizGeneratorProps) {
  const [topic, setTopic] = useState(initialTopic);
  const [subject, setSubject] = useState("");
  const [difficulty, setDifficulty] = useState<QuizDifficulty>("medium");
  const [count, setCount] = useState<number>(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<GeneratedQuiz | null>(initialResult);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (initialTopic) {
      setTopic(initialTopic);
    }
  }, [initialTopic]);

  useEffect(() => {
    if (initialResult) {
      setQuiz(initialResult);
      setSelectedAnswers({});
      setSubmitted(false);
      setError(null);
    }
  }, [initialResult]);

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = topic.trim();
    if (cleaned.length < 2) {
      setError("Please enter a topic to generate your MCQ quiz.");
      return;
    }

    setLoading(true);
    setError(null);
    setSelectedAnswers({});
    setSubmitted(false);
    try {
      const data = await fetchQuiz({
        topic: cleaned,
        subject: subject.trim() || undefined,
        difficulty,
        count,
      });
      setQuiz(data);
      const diffLabel = difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
      const subtitle = `${data.questions.length} questions · ${diffLabel}`;
      onSaveHistory(data.title || `${cleaned} Quiz`, subtitle, data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to generate quiz. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (questionId: number, optionIndex: number) => {
    if (submitted) return;
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleRetake = () => {
    setSelectedAnswers({});
    setSubmitted(false);
  };

  const answeredCount = quiz
    ? quiz.questions.filter((q) => selectedAnswers[q.id] !== undefined).length
    : 0;

  const score = quiz
    ? quiz.questions.reduce(
        (total, q) => total + (selectedAnswers[q.id] === q.correctIndex ? 1 : 0),
        0
      )
    : 0;

  const percentage =
    quiz && quiz.questions.length > 0
      ? Math.round((score / quiz.questions.length) * 100)
      : 0;

  return (
    <div className="space-y-8 pb-8">
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-violet-400">Study Tool 03</p>
        <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
          MCQ Quiz Generator
        </h1>
        <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-slate-400">
          Generate custom multiple-choice questions with four options, instant grading, and clear explanations for every answer.
        </p>
      </div>

      {/* Generator Form */}
      <form
        onSubmit={handleGenerate}
        className="rounded-2xl border border-[#1F2740] bg-[#111524] p-5 sm:p-7 space-y-5"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-8">
            <label
              htmlFor="quiz-topic"
              className="block text-sm font-medium text-slate-200"
            >
              Quiz topic
            </label>
            <input
              id="quiz-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Sorting Algorithms, Organic Functional Groups, Microeconomics"
              className="mt-2 w-full rounded-xl border border-[#26304F] bg-[#0B0E1A] px-4 py-3 text-sm text-white placeholder-slate-500 transition-colors focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div className="md:col-span-4">
            <label
              htmlFor="quiz-subject"
              className="block text-sm font-medium text-slate-200"
            >
              Subject (optional)
            </label>
            <input
              id="quiz-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Physics"
              className="mt-2 w-full rounded-xl border border-[#26304F] bg-[#0B0E1A] px-4 py-3 text-sm text-white placeholder-slate-500 transition-colors focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-wrap gap-6">
            <div>
              <span className="block text-xs font-medium text-slate-400 mb-2">
                Difficulty
              </span>
              <div className="inline-flex rounded-lg border border-[#1F2740] bg-[#0B0E1A] p-1 gap-1">
                {DIFFICULTIES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDifficulty(item.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      difficulty === item.id
                        ? "bg-indigo-500/25 text-white"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-400 mb-2">
                Questions
              </span>
              <div className="inline-flex rounded-lg border border-[#1F2740] bg-[#0B0E1A] p-1 gap-1">
                {QUESTION_COUNTS.map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setCount(num)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      count === num
                        ? "bg-indigo-500/25 text-white"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white brand-gradient-bg transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ListChecks className="h-4 w-4" />
            {loading ? "Building quiz..." : "Generate Quiz"}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#1F2740] pt-4">
          <span className="text-xs text-slate-500">Quick topics:</span>
          {QUICK_QUIZ_TOPICS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTopic(item)}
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
          label="Writing your multiple-choice quiz"
          detail="Gemini is crafting questions, four options each, and clear explanations."
          rows={3}
        />
      )}

      {!loading && quiz && quiz.questions.length > 0 && (
        <div className="space-y-6">
          {/* Quiz Header & Score Banner */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[#1F2740] bg-[#111524] p-5 sm:p-6">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                {quiz.title}
              </h2>
              <p className="mt-1 text-sm text-slate-400 tabular-nums">
                {submitted
                  ? `Score: ${score} / ${quiz.questions.length} (${percentage}%)`
                  : `${answeredCount} of ${quiz.questions.length} answered`}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {submitted ? (
                <>
                  <button
                    type="button"
                    onClick={handleRetake}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#2D385C] bg-[#0B0E1A] px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-indigo-400/50 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Retake quiz
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGenerate()}
                    className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white brand-gradient-bg transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    New questions
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setSubmitted(true)}
                  disabled={answeredCount === 0}
                  className="inline-flex min-h-[40px] items-center justify-center rounded-lg px-5 py-2 text-sm font-semibold text-white brand-gradient-bg transition-all disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Check Answers
                </button>
              )}
            </div>
          </div>

          {/* Questions List */}
          <div className="space-y-5">
            {quiz.questions.map((q, qIdx) => {
              const userChoice = selectedAnswers[q.id];
              const isCorrect = userChoice === q.correctIndex;

              return (
                <section
                  key={q.id}
                  className="rounded-2xl border border-[#1F2740] bg-[#111524] p-5 sm:p-6"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-sm font-semibold text-indigo-400 tabular-nums shrink-0">
                        Q{qIdx + 1}.
                      </span>
                      <h3 className="font-display text-base sm:text-lg font-semibold leading-snug text-white">
                        {q.question}
                      </h3>
                    </div>

                    {submitted && (
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                          isCorrect ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {isCorrect ? (
                          <>
                            <CheckCircle2 className="h-4 w-4" />
                            Correct
                          </>
                        ) : (
                          <>
                            <XCircle className="h-4 w-4" />
                            {userChoice === undefined ? "Unanswered" : "Incorrect"}
                          </>
                        )}
                      </span>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {q.options.map((option, optIdx) => {
                      const isSelected = userChoice === optIdx;
                      const isRightOption = optIdx === q.correctIndex;

                      let optionClasses =
                        "border-[#26304F] bg-[#0B0E1A] text-slate-200 hover:border-indigo-400/50 hover:bg-[#13182B]";

                      if (submitted) {
                        if (isRightOption) {
                          optionClasses =
                            "border-emerald-500/60 bg-emerald-500/10 text-emerald-100";
                        } else if (isSelected && !isRightOption) {
                          optionClasses =
                            "border-rose-500/60 bg-rose-500/10 text-rose-100";
                        } else {
                          optionClasses =
                            "border-[#1F2740] bg-[#0B0E1A]/60 text-slate-500";
                        }
                      } else if (isSelected) {
                        optionClasses =
                          "border-indigo-400 bg-indigo-500/20 text-white";
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => handleSelectOption(q.id, optIdx)}
                          disabled={submitted}
                          className={`flex min-h-[48px] items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${optionClasses} ${
                            submitted ? "cursor-default" : "cursor-pointer"
                          }`}
                        >
                          <span className="font-mono text-xs font-semibold opacity-80 shrink-0">
                            {OPTION_LETTERS[optIdx] || optIdx + 1}.
                          </span>
                          <span className="flex-1 leading-snug">{option}</span>
                          {submitted && isRightOption && (
                            <span className="text-xs font-semibold text-emerald-300 shrink-0">
                              Answer
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {submitted && (
                    <div className="mt-4 rounded-xl border border-[#26304F] bg-[#0D1120] p-4">
                      <p className="text-xs font-semibold text-indigo-300">
                        Explanation
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-slate-300">
                        {q.explanation}
                      </p>
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          {!submitted && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSubmitted(true)}
                disabled={answeredCount === 0}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl px-6 py-2.5 text-sm font-semibold text-white brand-gradient-bg transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Submit & See Explanations
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
