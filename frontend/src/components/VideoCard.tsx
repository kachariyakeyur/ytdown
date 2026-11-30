"use client";

import React from "react";
import { Eye, Clock, User, ExternalLink, CheckCircle2, Image as ImageIcon, Download } from "lucide-react";
import { VideoInfo, FormatItem as FormatItemType } from "../lib/types";
import { apiUrl } from "../lib/api";
import { FormatTabs } from "./FormatTabs";

interface VideoCardProps {
  info: VideoInfo;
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

export const VideoCard: React.FC<VideoCardProps> = ({
  info,
  onDownloadFormat,
  onDownloadTrim,
  isProcessing = false,
}) => {
  const bestThumbnailUrl = info.thumbnails.length > 0 ? info.thumbnails[0].url : info.thumbnail;
  const thumbnailDownloadUrl = apiUrl(
    `/api/thumbnail?url=${encodeURIComponent(bestThumbnailUrl)}&title=${encodeURIComponent(info.title)}&resolution=HD_1280x720`
  );

  return (
    <div className="w-full max-w-5xl mx-auto rounded-3xl glass-panel p-4 sm:p-6 md:p-8 border border-[var(--border-subtle)] shadow-2xl animate-in fade-in slide-in-from-bottom-3 duration-300">
      {/* Top Banner: Video Metadata */}
      <div
        className={`flex flex-col ${
          info.is_short ? "md:flex-row items-center md:items-start" : "lg:flex-row"
        } gap-6 mb-8`}
      >
        {/* Thumbnail Container */}
        <div className="shrink-0 flex flex-col items-center gap-2.5">
          <div
            className={`relative rounded-2xl overflow-hidden shadow-lg border border-[var(--border-subtle)] bg-black/10 ${
              info.is_short
                ? "w-48 sm:w-56 aspect-[9/16] mx-auto md:mx-0"
                : "w-full lg:w-80 aspect-video"
            }`}
          >
            {info.thumbnail ? (
              <img
                src={info.thumbnail}
                alt={info.title}
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.dataset.fallback && (target.src.includes("maxresdefault") || target.src.includes("sddefault"))) {
                    target.dataset.fallback = "true";
                    target.src = target.src.replace(/maxresdefault|sddefault/, "hqdefault");
                  }
                }}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)] text-sm">
                No Preview
              </div>
            )}

            {/* Duration Badge */}
            <div className="absolute bottom-2.5 right-2.5 px-2 py-1 rounded-md bg-black/80 backdrop-blur-sm text-white text-xs font-bold flex items-center gap-1 shadow-md">
              <Clock className="w-3 h-3 text-cyan-400" />
              <span>{info.duration_formatted}</span>
            </div>

            {/* Shorts Chip */}
            {info.is_short && (
              <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-red-600/90 text-white text-[10px] font-black uppercase tracking-wider shadow-md">
                Shorts
              </div>
            )}
          </div>

          {/* Direct Quick Thumbnail Download Button */}
          <a
            href={thumbnailDownloadUrl}
            download
            className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/20 transition-all cursor-pointer shadow-sm"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Download HD Thumbnail</span>
          </a>
        </div>

        {/* Video Info Details */}
        <div className="flex-1 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20">
                Ready for Extraction
              </span>
              {info.is_short && (
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-500/10 text-blue-500 border border-blue-500/20">
                  Vertical 9:16 HD
                </span>
              )}
            </div>

            <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] leading-snug line-clamp-2 mb-3">
              {info.title}
            </h2>

            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-[var(--text-secondary)]">
              {/* Channel */}
              <div className="flex items-center gap-1.5 font-medium">
                <User className="w-4 h-4 text-cyan-500" />
                <span>{info.channel}</span>
                {info.channel_url && (
                  <a
                    href={info.channel_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--text-muted)] hover:text-cyan-500 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              {/* View Count */}
              <div className="flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-blue-500" />
                <span>{info.view_count_formatted}</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              Verified YouTube Media Stream
            </span>
            <a
              href={info.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-cyan-500 hover:underline font-medium"
            >
              <span>Original Link</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>

      {/* Tabs and Quality Options */}
      <FormatTabs
        title={info.title}
        videoId={info.id}
        duration={info.duration}
        formats={info.formats}
        subtitles={info.subtitles}
        thumbnails={info.thumbnails}
        onDownloadFormat={onDownloadFormat}
        onDownloadTrim={onDownloadTrim}
        isProcessing={isProcessing}
      />
    </div>
  );
};

export const VideoCardSkeleton: React.FC = () => {
  return (
    <div className="w-full max-w-5xl mx-auto rounded-3xl glass-panel p-6 md:p-8 border border-[var(--border-subtle)] animate-pulse">
      <div className="flex flex-col lg:flex-row gap-6 mb-8">
        <div className="w-full lg:w-80 aspect-video rounded-2xl bg-black/10 dark:bg-white/10" />
        <div className="flex-1 space-y-3">
          <div className="w-24 h-5 rounded-full bg-black/10 dark:bg-white/10" />
          <div className="w-full h-8 rounded-xl bg-black/10 dark:bg-white/10" />
          <div className="w-3/4 h-8 rounded-xl bg-black/10 dark:bg-white/10" />
          <div className="flex gap-4 pt-2">
            <div className="w-28 h-4 rounded-md bg-black/10 dark:bg-white/10" />
            <div className="w-20 h-4 rounded-md bg-black/10 dark:bg-white/10" />
          </div>
        </div>
      </div>
      <div className="space-y-3">
        <div className="w-full h-12 rounded-2xl bg-black/10 dark:bg-white/10" />
        <div className="w-full h-20 rounded-2xl bg-black/10 dark:bg-white/10" />
        <div className="w-full h-20 rounded-2xl bg-black/10 dark:bg-white/10" />
        <div className="w-full h-20 rounded-2xl bg-black/10 dark:bg-white/10" />
      </div>
    </div>
  );
};
