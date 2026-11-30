import React from "react";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";

export const metadata = {
  title: "Privacy Policy - ytdown",
  description: "Privacy practices and zero-logging policy of ytdown.",
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen py-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm font-semibold text-violet-500 hover:text-violet-600 mb-8 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to ytdown</span>
      </Link>

      <div className="p-8 sm:p-12 rounded-3xl glass-panel border border-[var(--border-subtle)] space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-pink-500/10 text-pink-500 flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">
            Privacy Policy
          </h1>
        </div>

        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          Last updated: October 2026
        </p>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            1. Zero Personal Data Collection
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            ytdown respects your privacy. We do not require registration, user accounts, email addresses, or any personal identification to use our media converter and extractor.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            2. Temporary File Processing & 15-Minute TTL
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            When you request a download or conversion, video and audio streams are processed in temporary server memory and transient storage. All processed media files are automatically and permanently deleted within 15 minutes of completion by our automated background cleanup routine.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            3. Logging & Analytics
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            We do not log the specific video URLs you download or link your IP address to your downloaded content. Server access logs are strictly kept for operational health, debugging upstream errors, and DDoS rate limiting.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            4. Third-Party Services
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            ytdown interacts with YouTube upstream servers strictly to query publicly accessible stream metadata and fetch requested streams. We do not transmit user telemetry to any third-party advertising or profiling networks.
          </p>
        </section>
      </div>
    </main>
  );
}
