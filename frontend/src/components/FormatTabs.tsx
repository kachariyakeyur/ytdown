"use client";

import React, { useState } from "react";
import { Film, Music, Layers, Download, Image as ImageIcon, FileText, Sparkles, Zap, Check, Scissors } from "lucide-react";
import { FormatItem as FormatItemType, SubtitleItem, ThumbnailItem } from "../lib/types";
import { apiUrl } from "../lib/api";
import { TrimPanel } from "./TrimPanel";

interface FormatTabsProps {
  title?: string;
  videoId?: string;
  duration?: number;
  formats: FormatItemType[];
  subtitles: SubtitleItem[];
  thumbnails: ThumbnailItem[];
  onDownloadFormat: (format: FormatItemType) => void;
  onDownloadTrim?: (options: {
    type: "trim_video" | "trim_audio";
    formatId: string;
    bitrate?: string;
    startTime: number;
    endTime: number;
  }) => void;
  isProcessing?: boolean;
}

type TabKey = "video" | "audio" | "trim" | "thumbnails" | "other";

export const FormatTabs: React.FC<FormatTabsProps> = ({
  title = "ytdown_media",
  videoId = "",
  duration = 0,
  formats,
  subtitles,
  thumbnails,
  onDownloadFormat,
  onDownloadTrim,
  isProcessing = false,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>("video");

  const videoFormats = formats.filter((f) => f.type === "video_with_audio");
  const audioFormats = formats.filter(
    (f) => f.type === "audio_only" || f.type === "audio_convert"
  );
  const videoOnlyFormats = formats.filter((f) => f.type === "video_only");

  return (
    <div className="w-full">
      {/* Category Tabs */}
      <div
        role="tablist"
        aria-label="Format categories"
        className="flex items-center gap-2 border-b border-[var(--border-subtle)] mb-6 pb-2 overflow-x-auto scrollbar-none"
      >
        <button
          role="tab"
          aria-selected={activeTab === "video"}
          onClick={() => setActiveTab("video")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap transition-all cursor-pointer ${
            activeTab === "video"
              ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/25"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/5"
          }`}
        >
          <Film className="w-4 h-4" />
          <span>Video (MP4)</span>
          <span className="text-xs px-1.5 py-0.5 rounded-full bg-white/20 font-black">
            {videoFormats.length}
          </span>
        </button>

        <button
          role="tab"
          aria-selected={activeTab === "audio"}
          onClick={() => setActiveTab("audio")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap transition-all cursor-pointer ${
            activeTab === "audio"
              ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/25"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/5"
          }`}
        >
          <Music className="w-4 h-4" />
          <span>Audio (MP3)</span>
          <span className="text-xs px-1.5 py-0.5 rounded-full bg-white/20 font-black">
            {audioFormats.length}
          </span>
        </button>

        <button
          role="tab"
          aria-selected={activeTab === "trim"}
          onClick={() => setActiveTab("trim")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap transition-all cursor-pointer ${
            activeTab === "trim"
              ? "bg-gradient-to-r from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/25"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/5"
          }`}
        >
          <Scissors className="w-4 h-4 text-rose-500 dark:text-rose-400" />
          <span>Trim Clip</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-600 dark:bg-rose-400/20 dark:text-rose-300 font-black uppercase">
            New
          </span>
        </button>

        <button
          role="tab"
          aria-selected={activeTab === "thumbnails"}
          onClick={() => setActiveTab("thumbnails")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap transition-all cursor-pointer ${
            activeTab === "thumbnails"
              ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/25"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/5"
          }`}
        >
          <ImageIcon className="w-4 h-4" />
          <span>Thumbnails</span>
          <span className="text-xs px-1.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-500 dark:bg-white/20 dark:text-white font-black">
            {thumbnails.length}
          </span>
        </button>

        <button
          role="tab"
          aria-selected={activeTab === "other"}
          onClick={() => setActiveTab("other")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap transition-all cursor-pointer ${
            activeTab === "other"
              ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/25"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/5"
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Subtitles & Mute</span>
          <span className="text-xs px-1.5 py-0.5 rounded-full bg-black/10 dark:bg-white/10 font-black">
            {videoOnlyFormats.length + subtitles.length}
          </span>
        </button>
      </div>

      {/* Video (MP4) Table */}
      {activeTab === "video" && (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                <th className="py-3 px-4">Resolution</th>
                <th className="py-3 px-4">File Size</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
              {videoFormats.map((fmt) => (
                <tr
                  key={fmt.format_id}
                  className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
                >
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-[var(--text-primary)]">
                        {fmt.resolution}
                      </span>
                      <span className="text-xs px-1.5 py-0.5 rounded font-mono bg-black/5 dark:bg-white/5 text-[var(--text-muted)] uppercase">
                        .{fmt.ext}
                      </span>
                      {fmt.is_recommended && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-gradient-to-r from-cyan-500 to-blue-600 text-white">
                          <Sparkles className="w-3 h-3" />
                          Recommended
                        </span>
                      )}
                      {fmt.is_fastest && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-600 dark:text-amber-300">
                          <Zap className="w-3 h-3" />
                          Fastest
                        </span>
                      )}
                      {fmt.hdr && (
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-gradient-to-r from-amber-500 to-cyan-500 text-white">
                          HDR
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-medium text-[var(--text-secondary)]">
                    {fmt.filesize_formatted}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => onDownloadFormat(fmt)}
                      disabled={isProcessing}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 active:scale-95 disabled:opacity-50 transition-all cursor-pointer min-h-[38px] shadow-sm shadow-cyan-500/25"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Audio (MP3) Table */}
      {activeTab === "audio" && (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                <th className="py-3 px-4">Bitrate & Format</th>
                <th className="py-3 px-4">File Size</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
              {audioFormats.map((fmt) => (
                <tr
                  key={fmt.format_id}
                  className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
                >
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[var(--text-primary)]">
                        {fmt.resolution}
                      </span>
                      <span className="text-xs px-1.5 py-0.5 rounded font-mono bg-black/5 dark:bg-white/5 text-[var(--text-muted)] uppercase">
                        .{fmt.ext}
                      </span>
                      {fmt.is_recommended && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
                          <Sparkles className="w-3 h-3" />
                          Studio 320k
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-medium text-[var(--text-secondary)]">
                    {fmt.filesize_formatted}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => onDownloadFormat(fmt)}
                      disabled={isProcessing}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 active:scale-95 disabled:opacity-50 transition-all cursor-pointer min-h-[38px] shadow-sm shadow-cyan-500/25"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Dedicated Trim Clip Tab */}
      {activeTab === "trim" && (
        <TrimPanel
          videoId={videoId}
          videoTitle={title}
          totalDuration={duration}
          formats={formats}
          onDownloadTrim={onDownloadTrim || (() => {})}
          isProcessing={isProcessing}
        />
      )}

      {/* Dedicated Thumbnails Tab */}
      {activeTab === "thumbnails" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              All Available Official Thumbnail Resolutions
            </h4>
            <span className="text-xs text-cyan-500 font-semibold">
              Direct JPEG / WebP Downloads
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {thumbnails.map((t, i) => {
              const downloadUrl = apiUrl(
                `/api/thumbnail?url=${encodeURIComponent(t.url)}&title=${encodeURIComponent(title)}&resolution=${encodeURIComponent(t.resolution || "")}`
              );
              return (
                <div
                  key={i}
                  className="rounded-2xl glass-panel border border-[var(--border-subtle)] overflow-hidden flex flex-col justify-between hover:border-cyan-500/40 transition-all group"
                >
                  <div className="relative aspect-video bg-black/20 overflow-hidden">
                    <img
                      src={t.url}
                      alt={t.resolution || "Thumbnail"}
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (!target.dataset.fallback && (t.url.includes("maxresdefault") || t.url.includes("sddefault"))) {
                          target.dataset.fallback = "true";
                          target.src = t.url.replace(/maxresdefault|sddefault/, "hqdefault");
                        }
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-sm text-white text-[10px] font-bold uppercase">
                      JPG
                    </div>
                  </div>

                  <div className="p-4 flex flex-col gap-3">
                    <div>
                      <p className="font-bold text-sm text-[var(--text-primary)]">
                        {t.resolution || "Standard Cover"}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {t.width && t.height ? `${t.width} × ${t.height} pixels` : "Full Quality"}
                      </p>
                    </div>

                    <a
                      href={downloadUrl}
                      download
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 shadow-md shadow-cyan-500/20 active:scale-95 transition-all cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Image</span>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Other: Video-only & Subtitles */}
      {activeTab === "other" && (
        <div className="space-y-6 pt-2">
          {/* Muted Video Rows */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-3">
              Video Only (No Sound)
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                  {videoOnlyFormats.map((fmt) => (
                    <tr
                      key={fmt.format_id}
                      className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                    >
                      <td className="py-2.5 px-3 font-semibold text-[var(--text-primary)]">
                        {fmt.resolution} (Mute .{fmt.ext})
                      </td>
                      <td className="py-2.5 px-3 text-[var(--text-secondary)] text-xs">
                        {fmt.filesize_formatted}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => onDownloadFormat(fmt)}
                          disabled={isProcessing}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-[var(--text-primary)] transition-all cursor-pointer"
                        >
                          Download
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Subtitles */}
          {subtitles.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-3">
                Subtitles & Closed Captions (.vtt)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {subtitles.slice(0, 6).map((sub, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-3 rounded-xl bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)]"
                  >
                    <span className="text-xs font-semibold truncate">{sub.name}</span>
                    <a
                      href={sub.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1 rounded-lg text-xs font-bold bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/20"
                    >
                      Download .vtt
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
