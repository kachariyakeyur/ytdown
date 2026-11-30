"use client";

import React from "react";
import { ArrowRight } from "lucide-react";
import { HOW_IT_WORKS } from "../lib/constants";

export const HowItWorks: React.FC = () => {
  return (
    <section id="how-it-works" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-[var(--border-subtle)]">
      <div className="text-center max-w-2xl mx-auto mb-14">
        <span className="text-xs uppercase font-extrabold tracking-wider text-violet-500 bg-violet-500/10 px-3 py-1 rounded-full border border-violet-500/20">
          Seamless Workflow
        </span>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-[var(--text-primary)] mt-3 mb-4">
          How to Download in 3 Steps
        </h2>
        <p className="text-base text-[var(--text-secondary)] font-normal">
          From link to your local disk in seconds. No complicated settings.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
        {HOW_IT_WORKS.map((item, idx) => (
          <div
            key={idx}
            className="relative p-6 sm:p-8 rounded-2xl glass-panel border border-[var(--border-subtle)] flex flex-col items-start"
          >
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-indigo-600 text-white font-black text-lg flex items-center justify-center mb-6 shadow-md shadow-cyan-500/25">
              {item.step}
            </div>
            <h3 className="text-xl font-bold text-[var(--text-primary)] mb-3">
              {item.title}
            </h3>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {item.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
};
