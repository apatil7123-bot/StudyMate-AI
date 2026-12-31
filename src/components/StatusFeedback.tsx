import { AlertCircle, RotateCcw } from "lucide-react";

interface ErrorAlertProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorAlert({ message, onRetry }: ErrorAlertProps) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-rose-100"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
        <div className="text-sm leading-relaxed">
          <p className="font-semibold text-rose-200">Unable to generate response</p>
          <p className="mt-0.5 text-rose-100/90">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center justify-center gap-2 self-start sm:self-center rounded-lg border border-rose-400/30 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-100 transition-colors hover:bg-rose-500/25 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Try again
        </button>
      )}
    </div>
  );
}

interface StudyLoadingCardProps {
  label: string;
  detail: string;
  rows?: number;
}

export function StudyLoadingCard({ label, detail, rows = 3 }: StudyLoadingCardProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-[#1F2740] bg-[#111524] p-6 sm:p-8"
    >
      <div className="flex items-center gap-3.5">
        <span
          className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-indigo-500/25 border-t-indigo-400"
          aria-hidden="true"
        />
        <div>
          <p className="font-display text-base font-semibold text-white">{label}</p>
          <p className="text-sm text-slate-400">{detail}</p>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {Array.from({ length: rows }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-[#1F2740]/70 bg-[#0D1120] p-4"
          >
            <div className="loading-shimmer h-4 w-1/3 rounded" />
            <div className="loading-shimmer mt-3 h-3 w-full rounded" />
            <div className="loading-shimmer mt-2 h-3 w-5/6 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
