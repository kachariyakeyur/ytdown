"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, Video, Play, ShieldCheck } from "lucide-react";
import { PasteBox } from "./PasteBox";

interface HeroProps {
  onSearch: (url: string) => void;
  isLoading: boolean;
  error?: string | null;
  onClearError?: () => void;
}

export const Hero: React.FC<HeroProps> = ({
  onSearch,
  isLoading,
  error,
  onClearError,
}) => {
  return (
    <section className="relative pt-10 pb-12 sm:pt-16 sm:pb-16 px-4 sm:px-6 lg:px-8 text-center flex flex-col items-center">
      {/* Badge matching vd6s.net */}
      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 text-xs font-black tracking-wider uppercase border border-cyan-500/20 mb-4">
        <Sparkles className="w-3.5 h-3.5" />
        <span>FREE ONLINE TOOL</span>
      </div>

      {/* Hero Headline */}
      <h1 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight text-[var(--text-primary)] max-w-4xl mb-3">
        YouTube Video Downloader
      </h1>

      {/* Subtitle */}
      <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-2xl mx-auto mb-8 font-normal">
        Download YouTube videos and Shorts online for free as MP3 or MP4. No installation required.
      </p>

      {/* Paste Box */}
      <div className="w-full">
        <PasteBox
          onSearch={onSearch}
          isLoading={isLoading}
          error={error}
          onClearError={onClearError}
        />
      </div>

      {/* Supported Platforms Row matching vd6s.net */}
      <div className="mt-8 flex items-center justify-center gap-4 sm:gap-6 text-sm">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] text-[var(--text-secondary)]">
          <Video className="w-4 h-4 text-red-600" />
          <span className="text-xs font-bold">YouTube</span>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] text-[var(--text-secondary)]">
          <Play className="w-4 h-4 text-pink-500" />
          <span className="text-xs font-bold">Shorts</span>
        </div>
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] text-[var(--text-secondary)]">
          <span className="text-xs font-bold">MP3 320k</span>
        </div>
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] text-[var(--text-secondary)]">
          <span className="text-xs font-bold">4K 60fps</span>
        </div>
      </div>

      {/* Disclaimer under search */}
      <p className="mt-6 text-xs text-[var(--text-muted)] max-w-lg">
        Only save content you own, have permission to use, or can legally keep.
        <br />
        By using our service you accept our{" "}
        <Link href="/terms" className="text-violet-500 hover:underline">
          Terms of Service
        </Link>
        .
      </p>
    </section>
  );
};
