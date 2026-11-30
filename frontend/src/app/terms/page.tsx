import React from "react";
import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";

export const metadata = {
  title: "Terms of Service - ytdown",
  description: "Terms and conditions for utilizing ytdown media downloader services.",
};

export default function TermsPage() {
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
          <div className="w-10 h-10 rounded-xl bg-violet-500/10 text-violet-500 flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">
            Terms of Service
          </h1>
        </div>

        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          Last updated: October 2026
        </p>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            1. Acceptance of Terms
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            By accessing and using ytdown, you agree to comply with and be bound by these Terms of Service. If you do not agree to these terms, please do not use our service.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            2. Permitted Use & Personal Content
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            ytdown is designed solely for personal, non-commercial use. Users may only download or convert video and audio content that they own, or for which they possess express permission, authorization, or a valid license from the respective copyright holder.
          </p>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            You agree not to use ytdown to infringe upon any copyright, trademark, patent, trade secret, or other proprietary rights of any third party. You are solely responsible for ensuring that your download actions comply with YouTube&apos;s Terms of Service and all applicable copyright legislation in your jurisdiction.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            3. Disclaimer of Warranties
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            The service is provided on an &quot;AS IS&quot; and &quot;AS AVAILABLE&quot; basis without warranties of any kind, either express or implied. ytdown does not warrant that the service will be uninterrupted, error-free, or free of viruses or other harmful components.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            4. Limitation of Liability
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            In no event shall ytdown, its developers, or affiliates be liable for any direct, indirect, incidental, special, consequential, or exemplary damages arising out of the use or inability to use the service.
          </p>
        </section>
      </div>
    </main>
  );
}
