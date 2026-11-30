"use client";

import React, { useState } from "react";
import { Hero } from "../components/Hero";
import { VideoCard, VideoCardSkeleton } from "../components/VideoCard";
import { JobProgressModal } from "../components/JobProgressModal";
import { Features } from "../components/Features";
import { HowItWorks } from "../components/HowItWorks";
import { Faq } from "../components/Faq";
import { SupportedLinks } from "../components/SupportedLinks";
import { fetchVideoInfo, createDownloadJob, pollJobStatus } from "../lib/api";
import { VideoInfo, FormatItem, JobResponse } from "../lib/types";
import { Download, Sparkles } from "lucide-react";

export default function HomePage() {
  const [isLoading, setIsLoading] = useState(false);
  const [videoInfo, setVideoInfo] = useState<VideoInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Job progress modal state
  const [activeJob, setActiveJob] = useState<JobResponse | null>(null);
  const [isJobModalOpen, setIsJobModalOpen] = useState(false);

  const handleSearch = async (url: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchVideoInfo(url);
      setVideoInfo(data);
      // Smooth scroll to result card on mobile
      setTimeout(() => {
        const el = document.getElementById("results-section");
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 100);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load video.";
      setError(msg);
      setVideoInfo(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadFormat = async (format: FormatItem) => {
    if (!videoInfo) return;

    let jobType = "direct";
    if (format.type === "video_with_audio" && format.requires_processing) {
      jobType = "merge_video";
    } else if (format.type === "audio_convert") {
      jobType = "convert_audio";
    }

    const bitrate = format.abr ? Math.round(format.abr).toString() : "320";

    try {
      const initialJob = await createDownloadJob(
        videoInfo.url,
        format.format_id,
        jobType,
        bitrate
      );
      setActiveJob(initialJob);
      setIsJobModalOpen(true);

      // Start polling
      await pollJobStatus(initialJob.job_id, (updated) => {
        setActiveJob(updated);
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to initiate download.";
      setActiveJob({
        job_id: "error",
        status: "failed",
        progress: 0,
        stage_label: "Download failed",
        error: msg,
      });
      setIsJobModalOpen(true);
    }
  };

  const handleDownloadTrim = async ({
    type,
    formatId,
    bitrate,
    startTime,
    endTime,
  }: {
    type: "trim_video" | "trim_audio";
    formatId: string;
    bitrate?: string;
    startTime: number;
    endTime: number;
  }) => {
    if (!videoInfo) return;

    try {
      const initialJob = await createDownloadJob(
        videoInfo.url,
        formatId,
        type,
        bitrate || "320",
        startTime,
        endTime
      );
      setActiveJob(initialJob);
      setIsJobModalOpen(true);

      // Start polling
      await pollJobStatus(initialJob.job_id, (updated) => {
        setActiveJob(updated);
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to initiate trimming.";
      setActiveJob({
        job_id: "error",
        status: "failed",
        progress: 0,
        stage_label: "Trim failed",
        error: msg,
      });
      setIsJobModalOpen(true);
    }
  };

  // Find recommended format for mobile sticky bar
  const recommendedFormat = videoInfo?.formats.find((f) => f.is_recommended);

  return (
    <main className="w-full pb-20">
      {/* Hero with Paste Box */}
      <Hero
        onSearch={handleSearch}
        isLoading={isLoading}
        error={error}
        onClearError={() => setError(null)}
      />

      {/* Dynamic Results Section */}
      <div id="results-section" className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-24">
        {isLoading && <VideoCardSkeleton />}

        {videoInfo && !isLoading && (
          <VideoCard
            info={videoInfo}
            onDownloadFormat={handleDownloadFormat}
            onDownloadTrim={handleDownloadTrim}
            isProcessing={isJobModalOpen && activeJob?.status !== "completed" && activeJob?.status !== "failed"}
          />
        )}
      </div>

      {/* Progress & Completion Modal */}
      <JobProgressModal
        isOpen={isJobModalOpen}
        job={activeJob}
        onClose={() => setIsJobModalOpen(false)}
      />

      {/* Sticky Bottom Bar on Mobile when Video is Loaded */}
      {videoInfo && (
        <div className="md:hidden fixed bottom-4 inset-x-4 z-40 p-3 rounded-2xl glass-panel border border-[var(--border-subtle)] shadow-2xl flex items-center justify-between gap-3 bg-[var(--bg-card)] backdrop-blur-xl animate-in slide-in-from-bottom-5 duration-300">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={videoInfo.thumbnail}
              alt=""
              className="w-10 h-10 rounded-lg object-cover shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                {videoInfo.title}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {recommendedFormat ? `${recommendedFormat.resolution} Recommended` : "Formats Ready"}
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              if (recommendedFormat) {
                handleDownloadFormat(recommendedFormat);
              } else {
                document.getElementById("results-section")?.scrollIntoView({ behavior: "smooth" });
              }
            }}
            className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 shadow-md shadow-cyan-500/25 active:scale-95 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download</span>
          </button>
        </div>
      )}

      {/* Below-the-fold content */}
      <SupportedLinks />
      <Features />
      <HowItWorks />
      <Faq />
    </main>
  );
}
