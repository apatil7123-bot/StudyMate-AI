import type {
  DoubtMessage,
  DoubtReplyPayload,
  ExplanationLevel,
  GeneratedQuiz,
  NotesFormat,
  QuizDifficulty,
  SmartNotes,
  TopicExplanation,
} from "../types/study";

async function postJson<T>(url: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      "Could not reach the study server. Please check your connection and try again."
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const serverMessage =
      payload &&
      typeof payload === "object" &&
      "error" in payload &&
      typeof (payload as { error: unknown }).error === "string"
        ? (payload as { error: string }).error
        : `Request failed with status ${response.status}. Please try again.`;
    throw new Error(serverMessage);
  }

  return payload as T;
}

export function fetchTopicExplanation(params: {
  topic: string;
  subject?: string;
  level: ExplanationLevel;
}): Promise<TopicExplanation> {
  return postJson<TopicExplanation>("/api/explain", params);
}

export function fetchSmartNotes(params: {
  sourceText: string;
  subject?: string;
  format: NotesFormat;
}): Promise<SmartNotes> {
  return postJson<SmartNotes>("/api/notes", params);
}

export function fetchQuiz(params: {
  topic: string;
  subject?: string;
  difficulty: QuizDifficulty;
  count: number;
}): Promise<GeneratedQuiz> {
  return postJson<GeneratedQuiz>("/api/quiz", params);
}

export function fetchDoubtReply(params: {
  message: string;
  subject?: string;
  history: Pick<DoubtMessage, "role" | "text">[];
}): Promise<DoubtReplyPayload> {
  return postJson<DoubtReplyPayload>("/api/doubt", params);
}
