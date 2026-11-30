"use client";

import React, { useEffect } from "react";
import confetti from "canvas-confetti";
import { Download, AlertTriangle, X, Film, CheckCircle2, Loader2 } from "lucide-react";
import { apiUrl } from "../lib/api";
import { JobResponse } from "../lib/types";

interface JobProgressModalProps {
  job: JobResponse | null;
  isOpen: boolean;
  onClose: () => void;
}

export const JobProgressModal: React.FC<JobProgressModalProps> = ({
  job,
  isOpen,
  onClose,
}) => {
  useEffect(() => {
    if (job?.status === "completed") {
      try {
        confetti({
          particleCount: 70,
          spread: 60,
          origin: { y: 0.6 },
          colors: ["#ec4899", "#8b5cf6", "#10b981", "#f59e0b"],
        });
      } catch {
        // Safe fallback
      }
    }
  }, [job?.status]);

  if (!isOpen || !job) return null;

  const isCompleted = job.status === "completed";
  const isFailed = job.status === "failed";
  const isRunning =
    job.status === "pending" ||
    job.status === "downloading" ||
    job.status === "processing";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="progress-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-lg rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl p-6 sm:p-7 text-center animate-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <h3
          id="progress-modal-title"
          className="text-lg font-black text-[var(--text-primary)] mb-4 text-left pr-8"
        >
          {isCompleted
            ? "Your File is Ready"
            : isFailed
            ? "Processing Error"
            : "Preparing Your Download"}
        </h3>

        {/* In-Progress State (matching vd6s.net) */}
        {isRunning && (
          <div className="space-y-4 py-2">
            <p className="text-xs text-[var(--text-muted)] font-medium">
              Download is in progress, please do not close.
            </p>

            {/* Stage Text */}
            <div className="flex items-center justify-center gap-2 text-sm font-bold text-cyan-600 dark:text-cyan-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{job.stage_label || "Retrieving media resources..."}</span>
            </div>

            {/* Striped Animated Progress Bar */}
            <div className="w-full bg-black/10 dark:bg-white/10 rounded-full h-4 overflow-hidden p-0.5">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 rounded-full transition-all duration-300 relative overflow-hidden"
                style={{ width: `${Math.max(job.progress, 8)}%` }}
              >
                <div className="absolute inset-0 bg-[linear-gradient(45deg,rgba(255,255,255,0.2)_25%,transparent_25%,transparent_50%,rgba(255,255,255,0.2)_50%,rgba(255,255,255,0.2)_75%,transparent_75%,transparent)] bg-[length:1rem_1rem] animate-[progress-bar-stripes_1s_linear_infinite]" />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>Merging & processing streams</span>
              <span className="font-bold">{Math.round(job.progress)}%</span>
            </div>
          </div>
        )}

        {/* Completed State (matching vd6s.net) */}
        {isCompleted && (
          <div className="space-y-4 py-2">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <p className="text-sm font-medium text-[var(--text-secondary)]">
              Your file is ready. Click the{" "}
              <strong className="text-[var(--text-primary)]">Download NOW</strong> button to
              save it to your device.
            </p>

            {job.filename && (
              <div className="p-3 rounded-xl bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] text-left">
                <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                  {job.filename}
                </p>
                {job.file_size_formatted && (
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    File size: {job.file_size_formatted}
                  </p>
                )}
              </div>
            )}

            {job.download_url && (
              <a
                href={apiUrl(job.download_url)}
                download={job.filename || "download"}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl font-black text-sm text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 shadow-lg shadow-emerald-600/30 transition-all duration-200 cursor-pointer min-h-[46px]"
              >
                <Download className="w-5 h-5" />
                <span>Download NOW</span>
              </a>
            )}
          </div>
        )}

        {/* Failed State */}
        {isFailed && (
          <div className="space-y-4 py-2">
            <div className="w-12 h-12 mx-auto rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <p className="text-sm text-rose-600 dark:text-rose-400 font-medium">
              {job.error || "Unable to complete processing for this format."}
            </p>
          </div>
        )}

        {/* Footer Close */}
        <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
