import React from "react";
import Link from "next/link";
import { ArrowLeft, Mail, AlertCircle } from "lucide-react";

export const metadata = {
  title: "DMCA & Contact - ytdown",
  description: "Copyright notices, DMCA compliance, and inquiries.",
};

export default function DmcaPage() {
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
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">
            DMCA Compliance & Contact
          </h1>
        </div>

        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          ytdown respects the intellectual property rights of creators and content owners.
          We comply with the Digital Millennium Copyright Act (17 U.S.C. § 512).
        </p>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            Service Nature & Non-Hosting Notice
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            ytdown does not host, index, or store any media content on our servers permanently.
            ytdown operates strictly as a technical stream extraction tool facilitating transient conversions
            for media hosted on YouTube.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            Submitting a Notice
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            If you are a copyright owner or an authorized agent and believe that content made accessible through our utility infringes upon your copyright, you may submit a formal notification containing:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-[var(--text-secondary)]">
            <li>Identification of the copyrighted work claimed to have been infringed.</li>
            <li>Specific URL(s) of the material that is claimed to be infringing.</li>
            <li>Your contact information (name, address, telephone number, and email).</li>
            <li>A statement that you have a good faith belief that use of the material is not authorized.</li>
            <li>A statement made under penalty of perjury that the information in the notification is accurate.</li>
          </ul>
        </section>

        <section className="p-4 rounded-2xl bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] space-y-2">
          <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Mail className="w-4 h-4 text-violet-500" />
            <span>Designated Agent Email</span>
          </h3>
          <p className="text-sm text-violet-500 font-mono">
            dmca@ytdown-service.local
          </p>
        </section>
      </div>
    </main>
  );
}
