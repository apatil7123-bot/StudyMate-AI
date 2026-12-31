export type StudyView = "home" | "explainer" | "notes" | "quiz" | "doubt";

export type ExplanationLevel = "beginner" | "intermediate" | "exam";

export interface ExplanationStep {
  stepNumber: number;
  heading: string;
  explanation: string;
  keyPoint: string;
}

export interface KeyTerm {
  term: string;
  definition: string;
}

export interface TopicExplanation {
  title: string;
  levelLabel: string;
  summary: string;
  analogy: string;
  steps: ExplanationStep[];
  keyTerms: KeyTerm[];
  commonMistakes: string[];
  examTip: string;
}

export type NotesFormat = "revision" | "cheatsheet" | "flashcards";

export interface NotesSection {
  heading: string;
  bullets: string[];
}

export interface Flashcard {
  front: string;
  back: string;
}

export interface SmartNotes {
  title: string;
  overview: string;
  sections: NotesSection[];
  keyTerms: KeyTerm[];
  flashcards: Flashcard[];
  quickRecall: string[];
}

export type QuizDifficulty = "easy" | "medium" | "hard";

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface GeneratedQuiz {
  title: string;
  questions: QuizQuestion[];
}

export interface DoubtReplyPayload {
  answer: string;
  keySteps: string[];
  example: string;
  followUpSuggestions: string[];
}

export interface DoubtMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  createdAt: number;
  structured?: DoubtReplyPayload;
}

export interface SavedStudyItem {
  id: string;
  type: "explainer" | "notes" | "quiz";
  title: string;
  subtitle: string;
  createdAt: number;
  data: TopicExplanation | SmartNotes | GeneratedQuiz;
}
