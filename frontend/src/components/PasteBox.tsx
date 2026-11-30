"use client";

import React, { useState, useRef, ChangeEvent, FormEvent } from "react";
import { Link2, Clipboard, X, ArrowRight, Loader2, AlertCircle } from "lucide-react";
import { YOUTUBE_REGEX } from "../lib/constants";

interface PasteBoxProps {
  onSearch: (url: string) => void;
  isLoading: boolean;
  error?: string | null;
  onClearError?: () => void;
}

export const PasteBox: React.FC<PasteBoxProps> = ({
  onSearch,
  isLoading,
  error,
  onClearError,
}) => {
  const [inputUrl, setInputUrl] = useState("");
  const [inlineError, setInlineError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputUrl(val);
    if (inlineError) setInlineError(null);
    if (onClearError) onClearError();
  };

  const processAndSubmit = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      setInlineError("Please paste or type a valid YouTube link.");
      return;
    }

    let fullUrl = trimmed;
    if (!fullUrl.startsWith("http://") && !fullUrl.startsWith("https://")) {
      fullUrl = `https://${fullUrl}`;
    }

    if (!YOUTUBE_REGEX.test(fullUrl)) {
      setInlineError(
        "Invalid YouTube link. Please provide a standard video or YouTube Shorts link."
      );
      return;
    }

    if (fullUrl.includes("list=") || fullUrl.includes("/playlist")) {
      setInlineError(
        "Playlists are not supported in ytdown v1. Please paste a link to an individual video or Short."
      );
      return;
    }

    setInlineError(null);
    onSearch(fullUrl);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    processAndSubmit(inputUrl);
  };

  const handlePasteClick = async () => {
    try {
      if (!navigator.clipboard) {
        setInlineError("Clipboard access is not permitted in this browser.");
        return;
      }
      const text = await navigator.clipboard.readText();
      if (!text || !text.trim()) {
        setInlineError("Clipboard is empty.");
        return;
      }
      const clean = text.trim();
      setInputUrl(clean);
      processAndSubmit(clean);
    } catch {
      setInlineError("Unable to access clipboard. Please paste manually into the input box.");
    }
  };

  const handleClear = () => {
    setInputUrl("");
    setInlineError(null);
    if (onClearError) onClearError();
    inputRef.current?.focus();
  };

  return (
    <div className="w-full max-w-3xl mx-auto">
      <form onSubmit={handleSubmit} className="relative">
        <div className="relative flex items-center rounded-2xl bg-[var(--bg-surface)] border-2 border-cyan-500/20 hover:border-cyan-500/40 focus-within:border-cyan-500 focus-within:ring-4 focus-within:ring-cyan-500/15 shadow-xl p-2 transition-all duration-200">
          {/* Link Icon */}
          <div className="pl-3 pr-2 text-cyan-500 flex items-center pointer-events-none">
            <Link2 className="w-5 h-5" />
          </div>

          {/* Text Input */}
          <input
            ref={inputRef}
            type="text"
            value={inputUrl}
            onChange={handleChange}
            placeholder="Search keywords or paste video link here"
            disabled={isLoading}
            className="flex-1 bg-transparent py-3 px-2 text-base md:text-lg text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none disabled:opacity-50"
            aria-label="YouTube Video Link"
          />

          {/* Clear Button */}
          {inputUrl && !isLoading && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear input"
              className="p-1.5 mr-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {/* Actions: Paste and Download button */}
          <div className="flex items-center gap-2">
            {!inputUrl && (
              <button
                type="button"
                onClick={handlePasteClick}
                disabled={isLoading}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 transition-colors cursor-pointer border border-cyan-500/20"
              >
                <Clipboard className="w-3.5 h-3.5" />
                <span>Paste</span>
              </button>
            )}

            <button
              type="submit"
              disabled={isLoading || !inputUrl.trim()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:opacity-95 active:scale-95 disabled:opacity-50 disabled:pointer-events-none shadow-lg shadow-cyan-500/25 transition-all duration-200 cursor-pointer min-h-[46px]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <span>Download</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Inline Alert */}
      {(inlineError || error) && (
        <div className="mt-3 flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-sm animate-in fade-in slide-in-from-top-1 duration-200">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <p className="flex-1 font-medium">{inlineError || error}</p>
        </div>
      )}
    </div>
  );
};
