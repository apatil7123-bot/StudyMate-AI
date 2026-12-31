import type { DoubtMessage, SavedStudyItem } from "../types/study";

const HISTORY_KEY = "genai_study_assistant_history_v1";
const DOUBT_KEY = "genai_study_assistant_doubt_v1";
const MAX_HISTORY_ITEMS = 12;

export function loadStudyHistory(): SavedStudyItem[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStudyItem(item: SavedStudyItem): SavedStudyItem[] {
  const existing = loadStudyHistory();
  const next = [item, ...existing.filter((x) => x.id !== item.id)].slice(
    0,
    MAX_HISTORY_ITEMS
  );
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
  return next;
}

export function removeStudyItem(id: string): SavedStudyItem[] {
  const existing = loadStudyHistory();
  const next = existing.filter((item) => item.id !== id);
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function clearStudyHistory(): void {
  try {
    window.localStorage.removeItem(HISTORY_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function loadDoubtThread(): DoubtMessage[] {
  try {
    const raw = window.localStorage.getItem(DOUBT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDoubtThread(messages: DoubtMessage[]): void {
  try {
    window.localStorage.setItem(DOUBT_KEY, JSON.stringify(messages.slice(-30)));
  } catch {
    // Ignore storage quota issues
  }
}

export function clearDoubtThread(): void {
  try {
    window.localStorage.removeItem(DOUBT_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  return `${diffDays}d ago`;
}
