"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { FAQS } from "../lib/constants";

export const Faq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  return (
    <section id="faq" className="py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto border-t border-[var(--border-subtle)]">
      <div className="text-center max-w-xl mx-auto mb-14">
        <span className="text-xs uppercase font-extrabold tracking-wider text-amber-500 bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/20">
          Got Questions?
        </span>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-[var(--text-primary)] mt-3 mb-4">
          Frequently Asked Questions
        </h2>
        <p className="text-base text-[var(--text-secondary)] font-normal">
          Everything you need to know about resolutions, audio extraction, and speed.
        </p>
      </div>

      <div className="space-y-4">
        {FAQS.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={idx}
              className="rounded-2xl glass-panel border border-[var(--border-subtle)] overflow-hidden transition-all duration-200"
            >
              <button
                onClick={() => toggle(idx)}
                aria-expanded={isOpen}
                className="w-full min-h-[44px] flex items-center justify-between p-5 text-left font-bold text-base text-[var(--text-primary)] hover:text-pink-500 transition-colors cursor-pointer"
              >
                <span>{faq.question}</span>
                <ChevronDown
                  className={`w-5 h-5 shrink-0 transition-transform duration-200 text-[var(--text-muted)] ${
                    isOpen ? "rotate-180 text-pink-500" : ""
                  }`}
                />
              </button>

              {isOpen && (
                <div className="px-5 pb-5 text-sm text-[var(--text-secondary)] leading-relaxed animate-in fade-in duration-200">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
