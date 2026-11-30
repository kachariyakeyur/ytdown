"use client";

import React from "react";
import { Check, X, Shield, Video, Smartphone, Play, Music, Lock, Radio, ListVideo } from "lucide-react";

export const SupportedLinks: React.FC = () => {
  const supported = [
    {
      title: "Standard YouTube Links",
      example: "https://www.youtube.com/watch?v=...",
      icon: <Video className="w-4 h-4 text-emerald-500" />,
    },
    {
      title: "YouTube Shorts",
      example: "https://www.youtube.com/shorts/...",
      icon: <Play className="w-4 h-4 text-emerald-500" />,
    },
    {
      title: "Shortened youtu.be Links",
      example: "https://youtu.be/...",
      icon: <Check className="w-4 h-4 text-emerald-500" />,
    },
    {
      title: "Mobile & Music Links",
      example: "https://m.youtube.com/... or music.youtube.com/...",
      icon: <Music className="w-4 h-4 text-emerald-500" />,
    },
  ];

  const unsupported = [
    {
      title: "Private & Restricted Videos",
      reason: "Private videos requiring user authentication cannot be accessed.",
      icon: <Lock className="w-4 h-4 text-rose-500" />,
    },
    {
      title: "Active Live Broadcasts",
      reason: "Streams currently live cannot be saved until the broadcast concludes.",
      icon: <Radio className="w-4 h-4 text-rose-500" />,
    },
    {
      title: "Playlists (v1)",
      reason: "Playlists with multiple items are reserved for ytdown v2.",
      icon: <ListVideo className="w-4 h-4 text-rose-500" />,
    },
  ];

  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-[var(--border-subtle)]">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="text-xs uppercase font-extrabold tracking-wider text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 px-3 py-1 rounded-full border border-cyan-500/20">
          Compatibility Guide
        </span>
        <h2 className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] mt-3 mb-2">
          Supported & Unsupported Links
        </h2>
        <p className="text-sm text-[var(--text-secondary)]">
          Check which YouTube links are fully supported by our high-speed extraction engine.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Supported Links Panel */}
        <div className="p-6 rounded-2xl glass-panel border border-emerald-500/20 bg-emerald-500/[0.02]">
          <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-[var(--border-subtle)]">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold">
              <Check className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-[var(--text-primary)]">
              Supported Links
            </h3>
          </div>
          <div className="space-y-4">
            {supported.map((item, idx) => (
              <div key={idx} className="flex items-start gap-3">
                <div className="mt-0.5 p-1 rounded-full bg-emerald-500/10 text-emerald-500 shrink-0">
                  {item.icon}
                </div>
                <div>
                  <p className="text-sm font-bold text-[var(--text-primary)]">
                    {item.title}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] font-mono mt-0.5">
                    {item.example}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Unsupported Links Panel */}
        <div className="p-6 rounded-2xl glass-panel border border-rose-500/20 bg-rose-500/[0.02]">
          <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-[var(--border-subtle)]">
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center font-bold">
              <X className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-[var(--text-primary)]">
              Unsupported Links
            </h3>
          </div>
          <div className="space-y-4">
            {unsupported.map((item, idx) => (
              <div key={idx} className="flex items-start gap-3">
                <div className="mt-0.5 p-1 rounded-full bg-rose-500/10 text-rose-500 shrink-0">
                  {item.icon}
                </div>
                <div>
                  <p className="text-sm font-bold text-[var(--text-primary)]">
                    {item.title}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    {item.reason}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
