"use client";

import React from "react";
import Link from "next/link";
import { Download, ShieldAlert, Heart } from "lucide-react";

export const Footer: React.FC = () => {
  return (
    <footer className="w-full border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/50 backdrop-blur-md pt-12 pb-16 px-4 sm:px-6 lg:px-8 mt-20">
      <div className="max-w-7xl mx-auto">
        {/* Prominent Legal Disclaimer Callout */}
        <div className="mb-10 p-4 sm:p-5 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex flex-col sm:flex-row items-start sm:items-center gap-3.5 text-amber-700 dark:text-amber-300 text-xs sm:text-sm">
          <ShieldAlert className="w-5 h-5 shrink-0 text-amber-500" />
          <p className="leading-relaxed font-medium">
            <strong>Legal Notice:</strong> For personal use only. Download only content you own or have explicit permission to download. You are responsible for complying with YouTube&apos;s Terms of Service and all applicable copyright laws.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          {/* Brand Col */}
          <div className="md:col-span-2">
            <Link href="/" className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-violet-600 to-pink-500 flex items-center justify-center text-white font-bold text-sm">
                <Download className="w-4 h-4" />
              </div>
              <span className="font-extrabold text-lg text-[var(--text-primary)]">
                yt<span className="gradient-text">down</span>
              </span>
            </Link>
            <p className="text-sm text-[var(--text-secondary)] max-w-sm leading-relaxed mb-4">
              Next-generation web media extractor offering lossless 4K DASH video muxing,
              instant YouTube Shorts downloads, and studio-grade MP3 audio conversion.
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Files are processed entirely on-the-fly and automatically wiped after 15 minutes.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] mb-4">
              Product
            </h4>
            <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
              <li>
                <a href="#features" className="hover:text-pink-500 transition-colors">
                  Features
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-pink-500 transition-colors">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-pink-500 transition-colors">
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          {/* Legal Links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] mb-4">
              Legal & Trust
            </h4>
            <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
              <li>
                <Link href="/terms" className="hover:text-pink-500 transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-pink-500 transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/dmca" className="hover:text-pink-500 transition-colors">
                  DMCA & Contact
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
          <p>© {new Date().getFullYear()} ytdown. All rights reserved.</p>
          <div className="flex items-center gap-1">
            <span>Crafted with</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
            <span>for speed and privacy.</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
