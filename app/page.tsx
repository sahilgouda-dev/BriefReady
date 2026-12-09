"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  FileText,
  Lock,
  Code2,
  Sparkles,
  CheckSquare,
  MessageSquare,
} from "lucide-react";

type PreviewMode = "confirmed" | "unclear" | "missing" | "questions";

export default function LandingPage() {
  const [previewMode, setPreviewMode] = useState<PreviewMode>("confirmed");

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#090D16]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 ring-1 ring-indigo-500/30">
              <ShieldCheck className="h-4 w-4 text-indigo-400" />
            </div>
            <span className="text-base font-semibold tracking-tight text-white">
              BriefReady
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm text-slate-400 md:flex">
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How it works
            </a>
            <a href="#differentiators" className="hover:text-white transition-colors">
              Evidence-First AI
            </a>
            <a href="#use-cases" className="hover:text-white transition-colors">
              Use cases
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/workspace?demo=1"
              className="hidden rounded-lg border border-slate-700/80 bg-slate-900/60 px-3.5 py-1.5 text-sm font-medium text-slate-300 hover:border-slate-600 hover:text-white sm:inline-flex"
            >
              Explore Demo
            </Link>
            <Link
              href="/workspace"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-500 transition-colors"
            >
              Analyze a Request
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-800/60 pt-16 pb-20 sm:pt-24 sm:pb-28">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
                <Code2 className="h-3.5 w-3.5" />
                The AI proposes. Code verifies.
              </div>
              <h1 className="mt-6 text-4xl font-semibold tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
                Stop guessing what your client actually wants.
              </h1>
              <p className="mt-5 text-base leading-relaxed text-slate-400 sm:text-lg">
                Turn vague messages into clear, evidence-backed project briefs. Know what&apos;s confirmed, what&apos;s unclear, and what you need to ask before starting.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
                <Link
                  href="/workspace"
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 transition-colors"
                >
                  Analyze a Request
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/workspace?demo=1"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:border-slate-600 hover:bg-slate-800/80 transition-colors"
                >
                  Explore Demo
                </Link>
              </div>
            </div>

            {/* Interactive Visual Preview */}
            <div className="mt-14 rounded-xl border border-slate-800 bg-[#0F1623] p-4 shadow-2xl sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                  Interactive Evidence Preview
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: "confirmed", label: "Confirmed" },
                      { id: "unclear", label: "Unclear" },
                      { id: "missing", label: "Missing" },
                      { id: "questions", label: "Client Questions" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPreviewMode(tab.id)}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                        previewMode === tab.id
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-800/80 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Left: Client Message */}
                <div className="rounded-lg border border-slate-800 bg-[#090D16] p-4 lg:col-span-5">
                  <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Client Message
                  </div>
                  <p className="mt-3 text-base leading-relaxed text-slate-200">
                    &ldquo;Build a{" "}
                    <span
                      className={
                        previewMode === "unclear"
                          ? "rounded bg-amber-500/20 px-1 py-0.5 text-amber-300 ring-1 ring-amber-500/40"
                          : ""
                      }
                    >
                      modern
                    </span>{" "}
                    <span
                      className={
                        previewMode === "confirmed"
                          ? "rounded bg-emerald-500/20 px-1 py-0.5 text-emerald-300 ring-1 ring-emerald-500/40"
                          : ""
                      }
                    >
                      website
                    </span>{" "}
                    <span
                      className={
                        previewMode === "unclear"
                          ? "rounded bg-amber-500/20 px-1 py-0.5 text-amber-300 ring-1 ring-amber-500/40"
                          : ""
                      }
                    >
                      quickly
                    </span>
                    .&rdquo;
                  </p>
                  <p className="mt-4 text-xs text-slate-500">
                    Every Confirmed and Unclear item links directly to its exact substring in the original text.
                  </p>
                </div>

                {/* Right: Structured Output */}
                <div className="rounded-lg border border-slate-800 bg-[#090D16] p-4 lg:col-span-7">
                  {previewMode === "confirmed" && (
                    <div className="space-y-3">
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300 ring-1 ring-emerald-500/30">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirmed Requirement
                      </div>
                      <p className="text-sm font-medium text-white">
                        Deliverable: A website
                      </p>
                      <p className="text-xs text-slate-400">
                        Source quote: <span className="italic text-emerald-300">&ldquo;website&rdquo;</span> — Explicitly stated deliverable.
                      </p>
                    </div>
                  )}

                  {previewMode === "unclear" && (
                    <div className="space-y-3">
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-300 ring-1 ring-amber-500/30">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Unclear Wording Detected
                      </div>
                      <div className="space-y-2 text-sm">
                        <div className="rounded-md border border-slate-800 bg-slate-900/60 p-2.5">
                          <span className="font-medium text-amber-300">&ldquo;modern&rdquo;</span>
                          <span className="ml-2 text-xs text-slate-400">Subjective style — taste differs between people.</span>
                        </div>
                        <div className="rounded-md border border-slate-800 bg-slate-900/60 p-2.5">
                          <span className="font-medium text-amber-300">&ldquo;quickly&rdquo;</span>
                          <span className="ml-2 text-xs text-slate-400">Relative time — no fixed date or duration.</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {previewMode === "missing" && (
                    <div className="space-y-3">
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/10 px-2.5 py-0.5 text-xs font-medium text-rose-300 ring-1 ring-rose-500/30">
                        <HelpCircle className="h-3.5 w-3.5" />
                        Missing Decisions (Marked &ldquo;To be confirmed&rdquo;)
                      </div>
                      <ul className="grid grid-cols-1 gap-2 text-xs text-slate-300 sm:grid-cols-2">
                        <li className="rounded border border-slate-800 bg-slate-900/50 px-2.5 py-1.5">
                          Scope size (number of pages)
                        </li>
                        <li className="rounded border border-slate-800 bg-slate-900/50 px-2.5 py-1.5">
                          Key features &amp; functionality
                        </li>
                        <li className="rounded border border-slate-800 bg-slate-900/50 px-2.5 py-1.5">
                          Content &amp; asset ownership
                        </li>
                        <li className="rounded border border-slate-800 bg-slate-900/50 px-2.5 py-1.5">
                          Budget range &amp; definition of done
                        </li>
                      </ul>
                    </div>
                  )}

                  {previewMode === "questions" && (
                    <div className="space-y-3">
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium text-indigo-300 ring-1 ring-indigo-500/30">
                        <MessageSquare className="h-3.5 w-3.5" />
                        P1 — Ask First
                      </div>
                      <ol className="space-y-2 text-xs text-slate-300">
                        <li>1. How many pages are needed, and which ones?</li>
                        <li>2. What exact date do you need this by, and is it fixed?</li>
                        <li>3. Could you share 2–3 websites whose design you like?</li>
                      </ol>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works — 3-Step Workflow */}
        <section id="how-it-works" className="border-b border-slate-800/60 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                How BriefReady works
              </h2>
              <p className="mt-3 text-sm text-slate-400 sm:text-base">
                A deterministic pipeline built for pre-sales clarity, not generic chat.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="rounded-xl border border-slate-800 bg-[#0F1623] p-6">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400 ring-1 ring-indigo-500/20">
                  <FileText className="h-4 w-4" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-white">
                  1. Paste the raw request
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Drop in an email, WhatsApp message, or Slack thread. No integrations or account setup required.
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#0F1623] p-6">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-white">
                  2. Verify every claim
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Our Quote Guard checks every extracted point against the exact input. Unsupported claims are discarded.
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#0F1623] p-6">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400 ring-1 ring-amber-500/20">
                  <CheckSquare className="h-4 w-4" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-white">
                  3. Brief, checklist &amp; reply loop
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Edit the brief, send prioritised questions, and paste the client&apos;s reply to resolve gaps automatically.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Differentiators */}
        <section id="differentiators" className="border-b border-slate-800/60 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-[#0F1623] p-6">
                <div className="flex items-center gap-2 text-sm font-semibold text-indigo-400">
                  <Sparkles className="h-4 w-4" />
                  Evidence-First AI
                </div>
                <h3 className="mt-3 text-xl font-semibold text-white">
                  The AI proposes. Code verifies.
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  General AI tools guess missing details to sound helpful. BriefReady enforces a strict rule: if it cannot point to the client&apos;s exact words, it is never marked Confirmed.
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#0F1623] p-6">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
                  <Lock className="h-4 w-4" />
                  Privacy-First by Default
                </div>
                <h3 className="mt-3 text-xl font-semibold text-white">
                  Stateless processing. Zero storage.
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  No accounts, no database, and no persistent storage of pasted client requests. Optional contact masking strips emails and phones before review.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Use Cases */}
        <section id="use-cases" className="py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              Built for teams who quote before building
            </h2>
            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-800 bg-[#0F1623] p-5">
                <h3 className="text-sm font-semibold text-white">Freelance Developers</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  Prevent unpaid scope creep by locking down pages, features, and acceptance criteria before quoting.
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0F1623] p-5">
                <h3 className="text-sm font-semibold text-white">Design Studios</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  Turn subjective words like &ldquo;modern&rdquo; or &ldquo;clean&rdquo; into concrete reference requests.
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0F1623] p-5">
                <h3 className="text-sm font-semibold text-white">Small Agencies</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  Standardise client intake across your team without needing a dedicated business analyst.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-[#090D16] py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:px-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-indigo-400" />
            <span>BriefReady — Clarity before commitment.</span>
          </div>
          <div>
            Stateless MVP • No accounts required • Built for Team Nexus
          </div>
        </div>
      </footer>
    </div>
  );
}
