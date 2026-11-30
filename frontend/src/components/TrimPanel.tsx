"use client";

import React, { useState, useEffect } from "react";
import { Scissors, Play, RotateCcw, Music, Film, Clock, Sparkles, Zap, Check } from "lucide-react";
import { FormatItem } from "../lib/types";

interface TrimPanelProps {
  videoId: string;
  videoTitle: string;
  totalDuration: number; // in seconds
  formats: FormatItem[];
  onDownloadTrim: (options: {
    type: "trim_video" | "trim_audio";
    formatId: string;
    bitrate?: string;
    startTime: number;
    endTime: number;
  }) => void;
  isProcessing?: boolean;
}

function formatSeconds(sec: number): string {
  if (isNaN(sec) || sec < 0) return "00:00";
  const s = Math.floor(sec);
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;

  if (hours > 0) {
    return `${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  }
  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
}

function parseTimeString(str: string): number | null {
  const parts = str.trim().split(":").map((p) => parseInt(p, 10));
  if (parts.some((p) => isNaN(p))) return null;

  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  } else if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  } else if (parts.length === 1) {
    return parts[0];
  }
  return null;
}

export const TrimPanel: React.FC<TrimPanelProps> = ({
  videoId,
  videoTitle,
  totalDuration,
  formats,
  onDownloadTrim,
  isProcessing = false,
}) => {
  const duration = Math.max(totalDuration || 60, 1);

  // Default selection: full video or up to 60s
  const [startSec, setStartSec] = useState<number>(0);
  const [endSec, setEndSec] = useState<number>(duration);

  // Text input display states
  const [startTimeText, setStartTimeText] = useState(formatSeconds(0));
  const [endTimeText, setEndTimeText] = useState(formatSeconds(duration));

  // Export mode: "video" | "audio"
  const [exportMode, setExportMode] = useState<"video" | "audio">("video");

  // Format and bitrate selection
  const videoFormats = formats.filter((f) => f.type === "video_with_audio");
  const defaultVideoFormat = videoFormats[0]?.format_id || "best";
  const [selectedVideoFormatId, setSelectedVideoFormatId] = useState<string>(defaultVideoFormat);
  const [selectedBitrate, setSelectedBitrate] = useState<string>("320");

  // Preview key to reload iframe with updated start/end
  const [previewKey, setPreviewKey] = useState(0);
  const [showPreview, setShowPreview] = useState(true);

  // Sync text inputs when sliders change
  useEffect(() => {
    setStartTimeText(formatSeconds(startSec));
  }, [startSec]);

  useEffect(() => {
    setEndTimeText(formatSeconds(endSec));
  }, [endSec]);

  // Reset trim bounds when switching to a different video
  useEffect(() => {
    setStartSec(0);
    setEndSec(duration);
    setSelectedVideoFormatId(defaultVideoFormat);
  }, [videoId, duration, defaultVideoFormat]);

  const clipLength = Math.max(0, endSec - startSec);
  const clipPercentage = Math.min(100, Math.round((clipLength / duration) * 100));

  const handleStartChange = (val: number) => {
    const clamped = Math.min(Math.max(0, val), endSec - 1);
    setStartSec(clamped);
  };

  const handleEndChange = (val: number) => {
    const clamped = Math.max(Math.min(duration, val), startSec + 1);
    setEndSec(clamped);
  };

  const handleStartTimeBlur = () => {
    const parsed = parseTimeString(startTimeText);
    if (parsed !== null && parsed >= 0 && parsed < endSec) {
      setStartSec(parsed);
    } else {
      setStartTimeText(formatSeconds(startSec));
    }
  };

  const handleEndTimeBlur = () => {
    const parsed = parseTimeString(endTimeText);
    if (parsed !== null && parsed > startSec && parsed <= duration) {
      setEndSec(parsed);
    } else {
      setEndTimeText(formatSeconds(endSec));
    }
  };

  const handlePreset = (type: "first30" | "first60" | "last30" | "reset") => {
    if (type === "first30") {
      setStartSec(0);
      setEndSec(Math.min(30, duration));
    } else if (type === "first60") {
      setStartSec(0);
      setEndSec(Math.min(60, duration));
    } else if (type === "last30") {
      setStartSec(Math.max(0, duration - 30));
      setEndSec(duration);
    } else if (type === "reset") {
      setStartSec(0);
      setEndSec(duration);
    }
    setPreviewKey((k) => k + 1);
  };

  const handleDownload = () => {
    const parsedStart = parseTimeString(startTimeText);
    const parsedEnd = parseTimeString(endTimeText);
    const effectiveEnd =
      parsedEnd !== null && parsedEnd > 0 && parsedEnd <= duration ? parsedEnd : endSec;
    const effectiveStart =
      parsedStart !== null && parsedStart >= 0 && parsedStart < effectiveEnd
        ? parsedStart
        : startSec;

    if (effectiveStart !== startSec) setStartSec(effectiveStart);
    if (effectiveEnd !== endSec) setEndSec(effectiveEnd);

    if (exportMode === "video") {
      onDownloadTrim({
        type: "trim_video",
        formatId: selectedVideoFormatId,
        startTime: effectiveStart,
        endTime: effectiveEnd,
      });
    } else {
      onDownloadTrim({
        type: "trim_audio",
        formatId: "bestaudio",
        bitrate: selectedBitrate,
        startTime: effectiveStart,
        endTime: effectiveEnd,
      });
    }
  };

  const startPercent = (startSec / duration) * 100;
  const endPercent = (endSec / duration) * 100;

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-rose-500/10 via-pink-500/10 to-indigo-500/10 border border-rose-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-500 to-pink-600 flex items-center justify-center text-white shadow-lg shadow-rose-500/25">
            <Scissors className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-[var(--text-primary)] flex items-center gap-2">
              <span>Trim & Cut Video Online</span>
              <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-600 dark:text-rose-300 border border-rose-500/30">
                vd6s style
              </span>
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Drag timeline markers, preview your clip in real-time, and download only the exact segment you need.
            </p>
          </div>
        </div>

        {/* Quick Presets */}
        <div className="flex items-center gap-1.5 flex-wrap self-end sm:self-center">
          <button
            onClick={() => handlePreset("first30")}
            className="px-2.5 py-1 text-xs font-bold rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-sm"
          >
            0-30s
          </button>
          <button
            onClick={() => handlePreset("first60")}
            className="px-2.5 py-1 text-xs font-bold rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-sm"
          >
            0-60s
          </button>
          <button
            onClick={() => handlePreset("last30")}
            className="px-2.5 py-1 text-xs font-bold rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-sm"
          >
            Last 30s
          </button>
          <button
            onClick={() => handlePreset("reset")}
            title="Reset to entire video"
            className="p-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-sm"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive Timeline & Range Sliders */}
      <div className="p-5 sm:p-6 rounded-2xl glass-panel border border-[var(--border-subtle)] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Timeline Trimmer
            </span>
            <div className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2 mt-0.5">
              <span>Selected Segment:</span>
              <span className="text-rose-500 font-mono font-bold">
                {formatSeconds(startSec)} → {formatSeconds(endSec)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-mono">
              Clip: {formatSeconds(clipLength)} ({clipPercentage}%)
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              Total: {formatSeconds(duration)}
            </span>
          </div>
        </div>

        {/* Visual Timeline Bar with Highlighted Track */}
        <div className="relative pt-6 pb-2">
          {/* Background Track */}
          <div className="relative w-full h-3 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
            {/* Active Range Highlight */}
            <div
              className="absolute top-0 bottom-0 bg-gradient-to-r from-rose-500 via-pink-500 to-indigo-500 rounded-full shadow-md"
              style={{
                left: `${startPercent}%`,
                width: `${Math.max(0, endPercent - startPercent)}%`,
              }}
            />
          </div>

          {/* Start Slider Handle */}
          <input
            id="trim-start-range"
            type="range"
            min={0}
            max={duration}
            step={1}
            value={startSec}
            onChange={(e) => handleStartChange(Number(e.target.value))}
            className={`dual-range-input absolute top-3.5 inset-x-0 w-full h-7 opacity-0 ${
              startPercent > 90 ? "z-40" : "z-20"
            }`}
            aria-label="Trim Start Time"
          />

          {/* End Slider Handle */}
          <input
            id="trim-end-range"
            type="range"
            min={0}
            max={duration}
            step={1}
            value={endSec}
            onChange={(e) => handleEndChange(Number(e.target.value))}
            className="dual-range-input absolute top-3.5 inset-x-0 w-full h-7 opacity-0 z-30"
            aria-label="Trim End Time"
          />

          {/* Visual Thumb Indicators on Track */}
          <div
            className="absolute top-4 w-5 h-5 -ml-2.5 rounded-full bg-white border-2 border-rose-500 shadow-lg pointer-events-none z-10 transition-transform hover:scale-125"
            style={{ left: `${startPercent}%` }}
          />
          <div
            className="absolute top-4 w-5 h-5 -ml-2.5 rounded-full bg-white border-2 border-indigo-600 shadow-lg pointer-events-none z-10 transition-transform hover:scale-125"
            style={{ left: `${endPercent}%` }}
          />

          {/* Ticks Labeling */}
          <div className="flex justify-between items-center text-[10px] text-[var(--text-muted)] font-mono mt-3">
            <span>00:00</span>
            <span>{formatSeconds(duration / 2)}</span>
            <span>{formatSeconds(duration)}</span>
          </div>
        </div>

        {/* Dual Control Inputs: Start Time & End Time */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          {/* Start Point Card */}
          <div className="p-3.5 rounded-xl bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--text-secondary)] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                <span>Start Point</span>
              </span>
              <span className="text-xs font-mono font-bold text-rose-500">
                {formatSeconds(startSec)}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={startTimeText}
                onChange={(e) => setStartTimeText(e.target.value)}
                onBlur={handleStartTimeBlur}
                className="w-24 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] text-xs font-mono font-bold text-[var(--text-primary)] focus:outline-none focus:border-rose-500"
                placeholder="00:00"
              />
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleStartChange(startSec - 5)}
                  className="px-2 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[10px] font-bold text-[var(--text-secondary)]"
                >
                  -5s
                </button>
                <button
                  type="button"
                  onClick={() => handleStartChange(startSec - 1)}
                  className="px-2 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[10px] font-bold text-[var(--text-secondary)]"
                >
                  -1s
                </button>
                <button
                  type="button"
                  onClick={() => handleStartChange(startSec + 1)}
                  className="px-2 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[10px] font-bold text-[var(--text-secondary)]"
                >
                  +1s
                </button>
                <button
                  type="button"
                  onClick={() => handleStartChange(startSec + 5)}
                  className="px-2 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[10px] font-bold text-[var(--text-secondary)]"
                >
                  +5s
                </button>
              </div>
            </div>
          </div>

          {/* End Point Card */}
          <div className="p-3.5 rounded-xl bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--text-secondary)] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                <span>End Point</span>
              </span>
              <span className="text-xs font-mono font-bold text-indigo-500">
                {formatSeconds(endSec)}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={endTimeText}
                onChange={(e) => setEndTimeText(e.target.value)}
                onBlur={handleEndTimeBlur}
                className="w-24 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] text-xs font-mono font-bold text-[var(--text-primary)] focus:outline-none focus:border-indigo-500"
                placeholder="00:00"
              />
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleEndChange(endSec - 5)}
                  className="px-2 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[10px] font-bold text-[var(--text-secondary)]"
                >
                  -5s
                </button>
                <button
                  type="button"
                  onClick={() => handleEndChange(endSec - 1)}
                  className="px-2 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[10px] font-bold text-[var(--text-secondary)]"
                >
                  -1s
                </button>
                <button
                  type="button"
                  onClick={() => handleEndChange(endSec + 1)}
                  className="px-2 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[10px] font-bold text-[var(--text-secondary)]"
                >
                  +1s
                </button>
                <button
                  type="button"
                  onClick={() => handleEndChange(endSec + 5)}
                  className="px-2 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[10px] font-bold text-[var(--text-secondary)]"
                >
                  +5s
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Live Preview Embed */}
      {showPreview && (
        <div className="p-4 rounded-2xl glass-panel border border-[var(--border-subtle)] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--text-secondary)] flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5 text-rose-500" />
              <span>Live Clip Preview (Plays {formatSeconds(startSec)} to {formatSeconds(endSec)})</span>
            </span>
            <button
              onClick={() => setPreviewKey((k) => k + 1)}
              className="text-xs font-semibold text-rose-500 hover:underline flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Sync Preview</span>
            </button>
          </div>

          <div className="aspect-video w-full rounded-xl overflow-hidden bg-black shadow-inner">
            <iframe
              key={previewKey}
              src={`https://www.youtube-nocookie.com/embed/${videoId}?start=${Math.floor(startSec)}&end=${Math.ceil(endSec)}&autoplay=0&rel=0`}
              title="YouTube Clip Preview"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>
        </div>
      )}

      {/* Export Options & Quality Selection */}
      <div className="p-5 sm:p-6 rounded-2xl glass-panel border border-[var(--border-subtle)] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Export Format
            </span>
            <h4 className="text-base font-bold text-[var(--text-primary)]">
              Choose Clip Destination Format
            </h4>
          </div>

          {/* Toggle MP4 Video vs MP3 Audio */}
          <div className="flex items-center p-1 rounded-xl bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)]">
            <button
              onClick={() => setExportMode("video")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                exportMode === "video"
                  ? "bg-rose-500 text-white shadow-md shadow-rose-500/25"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>MP4 Video</span>
            </button>
            <button
              onClick={() => setExportMode("audio")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                exportMode === "audio"
                  ? "bg-rose-500 text-white shadow-md shadow-rose-500/25"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              <span>MP3 Audio</span>
            </button>
          </div>
        </div>

        {/* Quality Options based on Mode */}
        {exportMode === "video" ? (
          <div className="space-y-2">
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              Video Resolution Quality:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {videoFormats.slice(0, 4).map((f) => {
                const isSelected = selectedVideoFormatId === f.format_id;
                return (
                  <button
                    key={f.format_id}
                    onClick={() => setSelectedVideoFormatId(f.format_id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-400 font-bold shadow-sm"
                        : "border-[var(--border-subtle)] bg-black/5 dark:bg-white/5 text-[var(--text-secondary)] hover:bg-black/10 dark:hover:bg-white/10"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-extrabold">{f.resolution}</span>
                      {isSelected && <Check className="w-4 h-4 text-rose-500" />}
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      MP4 • {f.fps ? `${f.fps}fps` : "Standard"}
                    </p>
                  </button>
                );
              })}
              {/* Fallback option if no video formats */}
              {videoFormats.length === 0 && (
                <button
                  onClick={() => setSelectedVideoFormatId("best")}
                  className="p-3 rounded-xl border border-rose-500 bg-rose-500/10 text-rose-600 font-bold"
                >
                  Best Quality MP4
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              MP3 Audio Bitrate:
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { label: "320 kbps", desc: "Studio High", val: "320" },
                { label: "192 kbps", desc: "Standard", val: "192" },
                { label: "128 kbps", desc: "Compact", val: "128" },
              ].map((b) => {
                const isSelected = selectedBitrate === b.val;
                return (
                  <button
                    key={b.val}
                    onClick={() => setSelectedBitrate(b.val)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-400 font-bold shadow-sm"
                        : "border-[var(--border-subtle)] bg-black/5 dark:bg-white/5 text-[var(--text-secondary)] hover:bg-black/10 dark:hover:bg-white/10"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-extrabold">{b.label}</span>
                      {isSelected && <Check className="w-4 h-4 text-rose-500" />}
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      {b.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Download Action Button */}
        <div className="pt-2">
          <button
            onClick={handleDownload}
            disabled={isProcessing || clipLength <= 0}
            className="w-full py-4 px-6 rounded-2xl font-extrabold text-sm sm:text-base text-white bg-gradient-to-r from-rose-500 via-pink-600 to-indigo-600 hover:from-rose-600 hover:via-pink-700 hover:to-indigo-700 active:scale-[0.99] shadow-xl shadow-rose-500/25 flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Scissors className="w-5 h-5" />
            <span>
              Download Trimmed {exportMode === "video" ? "MP4" : "MP3"} Clip ({formatSeconds(clipLength)})
            </span>
          </button>
          <div className="flex items-center justify-center gap-4 text-xs text-[var(--text-muted)] mt-3">
            <span className="flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              Lossless keyframe muxing
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-blue-500" />
              Saved as {formatSeconds(clipLength)} file
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
