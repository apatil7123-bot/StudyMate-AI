import { Linkedin } from "lucide-react";
import { useState } from "react";
import DoubtSolver from "./components/DoubtSolver";
import Navbar from "./components/Navbar";
import QuizGenerator from "./components/QuizGenerator";
import SmartNotesGenerator from "./components/SmartNotesGenerator";
import TopicExplainer from "./components/TopicExplainer";
import WelcomeDashboard from "./components/WelcomeDashboard";
import type {
  DoubtMessage,
  GeneratedQuiz,
  SavedStudyItem,
  SmartNotes,
  StudyView,
  TopicExplanation,
} from "./types/study";
import {
  clearDoubtThread,
  clearStudyHistory,
  loadDoubtThread,
  loadStudyHistory,
  removeStudyItem,
  saveDoubtThread,
  saveStudyItem,
} from "./utils/storage";

export default function App() {
  const [activeView, setActiveView] = useState<StudyView>("home");
  const [history, setHistory] = useState<SavedStudyItem[]>(() => loadStudyHistory());
  const [doubtMessages, setDoubtMessages] = useState<DoubtMessage[]>(() =>
    loadDoubtThread()
  );

  // Cross-feature handoff and reopened history states
  const [explainerSeed, setExplainerSeed] = useState<string>("");
  const [explainerResult, setExplainerResult] = useState<TopicExplanation | null>(null);
  const [notesSeed, setNotesSeed] = useState<string>("");
  const [notesResult, setNotesResult] = useState<SmartNotes | null>(null);
  const [quizSeed, setQuizSeed] = useState<string>("");
  const [quizResult, setQuizResult] = useState<GeneratedQuiz | null>(null);

  const handleNavigate = (view: StudyView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveItem = (
    type: "explainer" | "notes" | "quiz",
    title: string,
    subtitle: string,
    data: TopicExplanation | SmartNotes | GeneratedQuiz
  ) => {
    const updated = saveStudyItem({
      id: `${type}-${Date.now()}`,
      type,
      title,
      subtitle,
      createdAt: Date.now(),
      data,
    });
    setHistory(updated);
  };

  const handleOpenHistoryItem = (item: SavedStudyItem) => {
    if (item.type === "explainer") {
      setExplainerSeed(item.title);
      setExplainerResult(item.data as TopicExplanation);
      handleNavigate("explainer");
    } else if (item.type === "notes") {
      setNotesSeed(item.title);
      setNotesResult(item.data as SmartNotes);
      handleNavigate("notes");
    } else {
      setQuizSeed(item.title);
      setQuizResult(item.data as GeneratedQuiz);
      handleNavigate("quiz");
    }
  };

  const handleDeleteHistoryItem = (id: string) => {
    setHistory(removeStudyItem(id));
  };

  const handleClearHistory = () => {
    clearStudyHistory();
    setHistory([]);
  };

  const handleDoubtMessagesChange = (next: DoubtMessage[]) => {
    setDoubtMessages(next);
    saveDoubtThread(next);
  };

  const handleClearDoubtThread = () => {
    clearDoubtThread();
    setDoubtMessages([]);
  };

  const handleSendToNotes = (topic: string) => {
    setNotesSeed(topic);
    setNotesResult(null);
    handleNavigate("notes");
  };

  const handleSendToQuiz = (topic: string) => {
    setQuizSeed(topic);
    setQuizResult(null);
    handleNavigate("quiz");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#090B14] text-[#F1F5F9]">
      <Navbar activeView={activeView} onNavigate={handleNavigate} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-6 sm:py-10 lg:px-8">
        {activeView === "home" && (
          <WelcomeDashboard
            history={history}
            onNavigate={handleNavigate}
            onOpenHistoryItem={handleOpenHistoryItem}
            onDeleteHistoryItem={handleDeleteHistoryItem}
            onClearHistory={handleClearHistory}
          />
        )}

        {activeView === "explainer" && (
          <TopicExplainer
            initialTopic={explainerSeed}
            initialResult={explainerResult}
            onSaveHistory={(title, subtitle, data) =>
              handleSaveItem("explainer", title, subtitle, data)
            }
            onSendToNotes={handleSendToNotes}
            onSendToQuiz={handleSendToQuiz}
          />
        )}

        {activeView === "notes" && (
          <SmartNotesGenerator
            initialTopic={notesSeed}
            initialResult={notesResult}
            onSaveHistory={(title, subtitle, data) =>
              handleSaveItem("notes", title, subtitle, data)
            }
          />
        )}

        {activeView === "quiz" && (
          <QuizGenerator
            initialTopic={quizSeed}
            initialResult={quizResult}
            onSaveHistory={(title, subtitle, data) =>
              handleSaveItem("quiz", title, subtitle, data)
            }
          />
        )}

        {activeView === "doubt" && (
          <DoubtSolver
            messages={doubtMessages}
            onMessagesChange={handleDoubtMessagesChange}
            onClearThread={handleClearDoubtThread}
          />
        )}
      </main>

      <footer className="border-t border-[#1F2740]/90 bg-[#0B0E1A]/80">
        <div className="mx-auto max-w-6xl px-5 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1.5">
              <p className="font-display text-sm font-semibold text-white">
                GenAI Study Assistant
              </p>
              <p className="text-xs leading-relaxed text-slate-400">
                Built for clear, focused exam preparation.
              </p>
            </div>

            <nav
              aria-label="Footer Navigation"
              className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-400"
            >
              <button
                type="button"
                onClick={() => handleNavigate("explainer")}
                className="transition-colors hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explainer
              </button>
              <button
                type="button"
                onClick={() => handleNavigate("notes")}
                className="transition-colors hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Notes
              </button>
              <button
                type="button"
                onClick={() => handleNavigate("quiz")}
                className="transition-colors hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Quiz
              </button>
              <button
                type="button"
                onClick={() => handleNavigate("doubt")}
                className="transition-colors hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Doubt Solver
              </button>
            </nav>
          </div>

          <div className="mt-6 flex flex-col gap-4 border-t border-[#1F2740]/80 pt-5 text-xs sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-slate-300">
                Developed by{" "}
                <span className="font-semibold text-white">Aditya Sachin Patil</span>
              </p>
              <p className="text-slate-400">
                Computer Engineering Student | TKIET Warananagar
              </p>
            </div>

            <a
              href="https://www.linkedin.com/in/aditya-patil-198226383/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 self-start sm:self-center rounded-lg border border-[#2D385C] bg-[#111524] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-blue-400/50 hover:bg-[#171C30] hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <Linkedin className="h-4 w-4 text-blue-400 shrink-0" aria-hidden="true" />
              <span>Connect with me on LinkedIn</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
