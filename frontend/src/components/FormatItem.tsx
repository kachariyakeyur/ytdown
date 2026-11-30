"use client";

import React from "react";
import { Download, Sparkles, Zap, Film, Music, Check } from "lucide-react";
import { FormatItem as FormatItemType } from "../lib/types";

interface FormatItemProps {
  format: FormatItemType;
  onDownload: (format: FormatItemType) => void;
  isProcessing?: boolean;
}

export const FormatItemRow: React.FC<FormatItemProps> = ({
  format,
  onDownload,
  isProcessing = false,
}) => {
  const isVideo = format.type === "video_with_audio" || format.type === "video_only";
  const is4K = (format.height || 0) >= 2160;
  const isHD = (format.height || 0) >= 720 && !is4K;
  const is60fps = (format.fps || 0) >= 50;

  return (
    <div
      className={`group relative flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-2xl glass-panel transition-all duration-200 border ${
        format.is_recommended
          ? "border-pink-500/40 bg-pink-500/[0.03] shadow-md shadow-pink-500/10"
          : "border-[var(--border-subtle)] hover:border-violet-500/30"
      }`}
    >
      {/* Left: Quality details and badges */}
      <div className="flex items-start sm:items-center gap-3.5 mb-3 sm:mb-0">
        <div
          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
            isVideo
              ? "bg-violet-500/10 text-violet-500 dark:bg-violet-400/20 dark:text-violet-300"
              : "bg-pink-500/10 text-pink-500 dark:bg-pink-400/20 dark:text-pink-300"
          }`}
        >
          {isVideo ? <Film className="w-5 h-5" /> : <Music className="w-5 h-5" />}
        </div>

        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-base text-[var(--text-primary)]">
              {format.resolution}
            </span>

            {/* Container tag */}
            <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-[var(--border-subtle)] text-[var(--text-secondary)] uppercase">
              {format.ext}
            </span>

            {/* Recommended Badge */}
            {format.is_recommended && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-gradient-to-r from-violet-600 to-pink-500 text-white shadow-sm">
                <Sparkles className="w-3 h-3" />
                Recommended
              </span>
            )}

            {/* Fastest Badge */}
            {format.is_fastest && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-500/30">
                <Zap className="w-3 h-3" />
                Fastest
              </span>
            )}

            {/* 4K Chip */}
            {is4K && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-purple-500/20 text-purple-600 dark:text-purple-300 border border-purple-500/30">
                4K UHD
              </span>
            )}

            {/* HDR Chip */}
            {format.hdr && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-gradient-to-r from-amber-500 to-pink-500 text-white">
                HDR
              </span>
            )}

            {/* 60fps Chip */}
            {is60fps && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-blue-500/20 text-blue-600 dark:text-blue-300 border border-blue-500/30">
                {format.fps} FPS
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 mt-1 text-xs text-[var(--text-muted)]">
            {format.vcodec && <span>Codec: {format.vcodec}</span>}
            {format.vcodec && format.acodec && <span>•</span>}
            {format.acodec && <span>Audio: {format.acodec}</span>}
            {format.filesize_formatted && (
              <>
                <span>•</span>
                <span className="font-semibold text-[var(--text-secondary)]">
                  Est. {format.filesize_formatted}
                </span>
              </>
            )}
            {format.requires_processing && (
              <>
                <span>•</span>
                <span className="text-violet-500 dark:text-violet-400 font-medium">
                  Auto-Merged
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Right: Download Action Button */}
      <div className="w-full sm:w-auto flex items-center justify-end">
        <button
          onClick={() => onDownload(format)}
          disabled={isProcessing}
          className={`w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer transition-all duration-200 shadow-sm active:scale-95 disabled:opacity-50 disabled:pointer-events-none ${
            format.is_recommended
              ? "bg-gradient-to-r from-violet-600 to-pink-500 hover:opacity-95 text-white shadow-pink-500/25"
              : "bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-subtle)] hover:border-violet-500/40 text-[var(--text-primary)]"
          }`}
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Download</span>
        </button>
      </div>
    </div>
  );
};
