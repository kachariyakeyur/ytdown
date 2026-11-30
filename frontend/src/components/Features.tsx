"use client";

import React from "react";
import { Sparkles, Music, Smartphone, ShieldCheck, FileText, Zap, Scissors } from "lucide-react";
import { FEATURES } from "../lib/constants";

const ICON_MAP: Record<string, React.ReactNode> = {
  Sparkles: <Sparkles className="w-6 h-6 text-cyan-500" />,
  Scissors: <Scissors className="w-6 h-6 text-rose-500" />,
  Music: <Music className="w-6 h-6 text-blue-500" />,
  Smartphone: <Smartphone className="w-6 h-6 text-indigo-500" />,
  ShieldCheck: <ShieldCheck className="w-6 h-6 text-emerald-500" />,
  FileText: <FileText className="w-6 h-6 text-sky-500" />,
  Zap: <Zap className="w-6 h-6 text-amber-500" />,
};

export const Features: React.FC = () => {
  return (
    <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="text-center max-w-2xl mx-auto mb-14">
        <span className="text-xs uppercase font-extrabold tracking-wider text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 px-3 py-1 rounded-full border border-cyan-500/20">
          Supercharged Engine
        </span>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-[var(--text-primary)] mt-3 mb-4">
          Engineered for Pure Media Quality
        </h2>
        <p className="text-base text-[var(--text-secondary)] font-normal">
          No compressed streams or degraded audio. ytdown fetches every format
          directly from YouTube’s CDN with high-speed server multiplexing.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {FEATURES.map((feat, idx) => (
          <div
            key={idx}
            className="p-6 rounded-2xl glass-panel glass-panel-hover border border-[var(--border-subtle)] transition-all duration-200 group"
          >
            <div className="w-12 h-12 rounded-xl bg-black/5 dark:bg-white/5 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-200">
              {ICON_MAP[feat.icon]}
            </div>
            <h3 className="text-lg font-bold text-[var(--text-primary)] mb-2">
              {feat.title}
            </h3>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {feat.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
};
