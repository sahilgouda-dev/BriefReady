"use client";

import React, { useState, useRef, useMemo, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Copy,
  Download,
  Sparkles,
  ShieldCheck,
  Info,
  X,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  MessageSquarePlus,
  Check,
  Printer,
  ArrowLeft,
} from "lucide-react";
import examplesData from "@/data/examples.json";
import type {
  BriefField,
  ChecklistRow,
  Item,
  ItemStatus,
  ProjectType,
  Question,
  ReviewResponse,
} from "@/lib/types";

type ActiveTab = "review" | "brief" | "checklist" | "questions";
type EditableChecklistRow = ChecklistRow & { checked: boolean };
type EditableQuestion = Question & { included: boolean };

const PIPELINE_STAGES = [
  "Reading client request...",
  "Extracting requirements...",
  "Detecting vague language...",
  "Verifying source evidence...",
  "Checking missing decisions...",
  "Preparing project brief...",
];

function maskPII(text: string): {
  masked: string;
  replacements: Array<{ token: string; original: string }>;
} {
  const replacements: Array<{ token: string; original: string }> = [];
  let idx = 1;
  let masked = text.replace(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    (match) => {
      const token = `[EMAIL_${idx++}]`;
      replacements.push({ token, original: match });
      return token;
    }
  );
  masked = masked.replace(
    /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,4}\)?[\s-]?)?\d{3,4}[\s-]?\d{3,4}/g,
    (match) => {
      if (match.replace(/\D/g, "").length < 7) return match;
      const token = `[PHONE_${idx++}]`;
      replacements.push({ token, original: match });
      return token;
    }
  );
  return { masked, replacements };
}

function StatusBadge({ status }: { status: ItemStatus }) {
  if (status === "confirmed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300 ring-1 ring-inset ring-emerald-500/30">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
        Confirmed
      </span>
    );
  }
  if (status === "unclear") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-300 ring-1 ring-inset ring-amber-500/30">
        <AlertTriangle className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
        Unclear
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2.5 py-0.5 text-xs font-medium text-rose-300 ring-1 ring-inset ring-rose-500/30">
      <HelpCircle className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
      Missing
    </span>
  );
}

function WorkspaceContent() {
  const searchParams = useSearchParams();
  const isDemo = searchParams.get("demo") === "1";

  const [inputText, setInputText] = useState("");
  const [projectType, setProjectType] = useState<ProjectType>("auto");
  const [maskContacts, setMaskContacts] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [stageIdx, setStageIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReviewResponse | null>(null);

  const [briefFields, setBriefFields] = useState<BriefField[]>([]);
  const [checklist, setChecklist] = useState<EditableChecklistRow[]>([]);
  const [questions, setQuestions] = useState<EditableQuestion[]>([]);

  const [activeTab, setActiveTab] = useState<ActiveTab>("review");
  const [statusFilter, setStatusFilter] = useState<"all" | ItemStatus>("all");
  const [selectedSpan, setSelectedSpan] = useState<{
    start: number;
    end: number;
  } | null>(null);
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const [showP3, setShowP3] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [showReplyBox, setShowReplyBox] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const highlightRef = useRef<HTMLElement | null>(null);
  const demoTriggeredRef = useRef(false);

  const charCount = inputText.length;
  const isInputValid = charCount >= 20 && charCount <= 8000;

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }

  async function runAnalysis(
    textValue: string,
    typeValue: ProjectType,
    isReplyUpdate = false
  ) {
    if (textValue.length < 20 || textValue.length > 8000) return;
    setError(null);
    setIsLoading(true);
    setStageIdx(0);
    setSelectedSpan(null);

    const stageTimer = setInterval(() => {
      setStageIdx((prev) =>
        prev < PIPELINE_STAGES.length - 1 ? prev + 1 : prev
      );
    }, 350);

    const controller = new AbortController();
    abortRef.current = controller;

    const textToSend = maskContacts ? maskPII(textValue).masked : textValue;

    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          text: textToSend,
          projectType: typeValue,
          ...(isReplyUpdate && replyText.trim()
            ? {
                replyText: maskContacts
                  ? maskPII(replyText).masked
                  : replyText,
                previousItems: result?.items,
              }
            : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        return;
      }

      const reviewData = data as ReviewResponse;
      setResult(reviewData);
      setBriefFields(reviewData.brief);
      setChecklist(
        reviewData.checklist.map((c) => ({
          ...c,
          checked: c.state === "confirmed",
        }))
      );
      setQuestions(
        reviewData.questions.map((q) => ({
          ...q,
          included: q.priority === "P1",
        }))
      );
      if (isReplyUpdate) {
        showToast("Brief updated with client's reply");
        setReplyText("");
        setShowReplyBox(false);
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        setError("Analysis cancelled.");
      } else {
        setError("Network error. Please check your connection and try again.");
      }
    } finally {
      clearInterval(stageTimer);
      setIsLoading(false);
    }
  }

  useEffect(() => {
    if (isDemo && !demoTriggeredRef.current && examplesData.length > 0) {
      demoTriggeredRef.current = true;
      const ex = examplesData[0];
      setInputText(ex.text);
      setProjectType(ex.projectType as ProjectType);
      runAnalysis(ex.text, ex.projectType as ProjectType, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDemo]);

  function handleCancel() {
    abortRef.current?.abort();
    setIsLoading(false);
  }

  function highlightQuote(start: number | null, end: number | null) {
    if (start === null || end === null) return;
    setSelectedSpan({ start, end });
    setTimeout(() => {
      highlightRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 50);
  }

  function copyText(text: string, label: string) {
    navigator.clipboard.writeText(text);
    showToast(`${label} copied to clipboard`);
  }

  function formatBriefText(asMarkdown: boolean): string {
    return briefFields
      .map((f) =>
        asMarkdown ? `## ${f.field}\n${f.value}\n` : `${f.field}:\n${f.value}\n`
      )
      .join("\n");
  }

  function downloadBrief(ext: "md" | "txt") {
    const content = formatBriefText(ext === "md");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `briefready-draft.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded briefready-draft.${ext}`);
  }

  function copyQuestionsAsMessage() {
    const selected = questions.filter((q) => q.included);
    const list = (selected.length > 0 ? selected : questions.slice(0, 5))
      .map((q, i) => `${i + 1}. ${q.text}`)
      .join("\n");
    const msg = `Hi [Client Name],\n\nThanks for sharing the details! Before I put together a final quote and timeline, could you please clarify a few quick points?\n\n${list}\n\nBest regards,\n[Your Name]`;
    copyText(msg, "Client message");
  }

  const counts = useMemo(() => {
    if (!result) return { confirmed: 0, unclear: 0, missing: 0 };
    return {
      confirmed: result.items.filter((i) => i.status === "confirmed").length,
      unclear: result.items.filter((i) => i.status === "unclear").length,
      missing: result.items.filter((i) => i.status === "missing").length,
    };
  }, [result]);

  const readinessPct = useMemo(() => {
    const total = counts.confirmed + counts.unclear + counts.missing;
    if (total === 0) return 0;
    return Math.round((counts.confirmed / total) * 100);
  }, [counts]);

  const checklistPct = useMemo(() => {
    if (checklist.length === 0) return 0;
    const done = checklist.filter((c) => c.checked).length;
    return Math.round((done / checklist.length) * 100);
  }, [checklist]);

  const filteredItems = useMemo(() => {
    if (!result) return [];
    if (statusFilter === "all") return result.items;
    return result.items.filter((i) => i.status === statusFilter);
  }, [result, statusFilter]);

  const renderedOriginalText = useMemo(() => {
    if (!selectedSpan) return inputText;
    const { start, end } = selectedSpan;
    if (start < 0 || end > inputText.length || start >= end) return inputText;
    return (
      <>
        {inputText.slice(0, start)}
        <mark
          ref={highlightRef}
          className="rounded bg-amber-400/25 px-1 py-0.5 text-amber-200 ring-1 ring-amber-400/60"
        >
          {inputText.slice(start, end)}
        </mark>
        {inputText.slice(end)}
      </>
    );
  }, [inputText, selectedSpan]);

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100">
      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-xl"
        >
          <Check className="h-4 w-4 text-emerald-400" />
          {toast}
        </div>
      )}

      {/* Header */}
      <header className="no-print border-b border-slate-800/80 bg-[#090D16]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </Link>
            <div className="h-4 w-px bg-slate-800" />
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-indigo-400" />
              <span className="text-base font-semibold tracking-tight text-white">
                BriefReady
              </span>
              <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-[11px] font-medium text-indigo-300 ring-1 ring-indigo-500/30">
                Workspace
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowHowItWorks(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/60 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-white"
          >
            <Info className="h-3.5 w-3.5 text-slate-400" />
            How it works
          </button>
        </div>
      </header>

      {/* How This Works Modal */}
      {showHowItWorks && (
        <div
          role="dialog"
          aria-modal="true"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-800 bg-[#0F1623] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">
                How BriefReady Verifies Evidence
              </h2>
              <button
                type="button"
                onClick={() => setShowHowItWorks(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm text-slate-300">
              <p>
                <strong className="text-white">The AI proposes; code verifies:</strong>{" "}
                Every Confirmed or Unclear item must match an exact substring in the client&apos;s message.
              </p>
              <p>
                <strong className="text-white">Show gaps, do not fill them:</strong>{" "}
                Missing decisions remain visibly marked as{" "}
                <code className="rounded bg-slate-800 px-1.5 py-0.5 text-xs text-rose-300">
                  To be confirmed
                </code>
                .
              </p>
              <p>
                <strong className="text-white">Zero storage:</strong>{" "}
                Nothing is saved to a database. Everything lives in your browser session.
              </p>
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* Input Card */}
        <section className="no-print rounded-xl border border-slate-800 bg-[#0F1623] p-5 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label
              htmlFor="request-input"
              className="text-sm font-semibold text-white"
            >
              Client Project Request
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400">Try an example:</span>
              {examplesData.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    setInputText(ex.text);
                    setProjectType(ex.projectType as ProjectType);
                    setError(null);
                  }}
                  className="rounded-md border border-slate-700/80 bg-slate-900/70 px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-white"
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            id="request-input"
            rows={4}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Paste an email, WhatsApp message, or Slack request here (20–8,000 characters)..."
            className="mt-3 w-full rounded-lg border border-slate-700/80 bg-[#090D16] p-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
              <span
                className={
                  charCount > 8000 || (charCount > 0 && charCount < 20)
                    ? "font-medium text-rose-400"
                    : ""
                }
              >
                {charCount.toLocaleString()} / 8,000 chars
                {charCount > 0 && charCount < 20 && " (min 20)"}
              </span>

              <label className="inline-flex items-center gap-1.5 text-slate-300">
                <span>Type:</span>
                <select
                  value={projectType}
                  onChange={(e) => setProjectType(e.target.value as ProjectType)}
                  className="rounded-md border border-slate-700 bg-[#090D16] px-2 py-1 text-xs font-medium text-slate-200"
                >
                  <option value="auto">Auto-detect</option>
                  <option value="website">Website</option>
                  <option value="app">App</option>
                  <option value="design">Design / Logo</option>
                  <option value="content">Content</option>
                  <option value="marketing">Marketing</option>
                  <option value="other">Other</option>
                </select>
              </label>

              <label className="inline-flex cursor-pointer items-center gap-1.5 text-slate-300">
                <input
                  type="checkbox"
                  checked={maskContacts}
                  onChange={(e) => setMaskContacts(e.target.checked)}
                  className="rounded border-slate-600 bg-slate-900 text-indigo-500"
                />
                Mask emails &amp; phones
              </label>
            </div>

            <div className="flex items-center gap-2">
              {isLoading ? (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!isInputValid}
                  onClick={() => runAnalysis(inputText, projectType, false)}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
                >
                  <Sparkles className="h-4 w-4" />
                  Analyze Request
                </button>
              )}
            </div>
          </div>

          <p className="mt-2 text-xs text-slate-500">
            Privacy: Do not paste passwords, API keys, or confidential personal data. Nothing is stored.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300"
            >
              {error}
            </div>
          )}

          {isLoading && (
            <div className="mt-3 flex items-center gap-2.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-4 py-2.5 text-sm text-indigo-300">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-400 border-t-transparent" />
              <span>{PIPELINE_STAGES[stageIdx]}</span>
            </div>
          )}
        </section>

        {/* Results Split View */}
        {result && (
          <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Pane: Original Text */}
            <div className="no-print lg:col-span-5">
              <div className="sticky top-6 rounded-xl border border-slate-800 bg-[#0F1623] p-5 shadow-lg">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <h2 className="text-sm font-semibold text-white">
                    Original Request
                  </h2>
                  <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs font-medium capitalize text-slate-300">
                    {result.projectType}
                  </span>
                </div>
                <div className="mt-3 max-h-[52vh] overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-slate-300">
                  {renderedOriginalText}
                </div>
                <p className="mt-3 border-t border-slate-800 pt-2 text-xs text-slate-500">
                  Click any quote on the right to highlight it here.
                </p>

                {/* Client Reply Update */}
                <div className="mt-4 border-t border-slate-800 pt-3">
                  {!showReplyBox ? (
                    <button
                      type="button"
                      onClick={() => setShowReplyBox(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300"
                    >
                      <MessageSquarePlus className="h-4 w-4" />
                      Paste client&apos;s reply to update brief
                    </button>
                  ) : (
                    <div className="space-y-2">
                      <label
                        htmlFor="reply-input"
                        className="block text-xs font-semibold text-slate-300"
                      >
                        Paste the client&apos;s answer
                      </label>
                      <textarea
                        id="reply-input"
                        rows={3}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="e.g. I need five pages, delivery by 15 March, and I will provide all images."
                        className="w-full rounded-lg border border-slate-700 bg-[#090D16] p-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={!replyText.trim() || isLoading}
                          onClick={() => runAnalysis(inputText, projectType, true)}
                          className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Update Brief
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowReplyBox(false)}
                          className="rounded-md px-2 py-1.5 text-xs text-slate-400 hover:bg-slate-800"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Pane: Tabs */}
            <div className="lg:col-span-7">
              <div className="rounded-xl border border-slate-800 bg-[#0F1623] shadow-lg">
                {/* Summary & Readiness */}
                <div className="no-print border-b border-slate-800 px-5 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-md bg-emerald-500/10 px-2 py-1 font-medium text-emerald-300 ring-1 ring-emerald-500/20">
                        {counts.confirmed} Confirmed
                      </span>
                      <span className="rounded-md bg-amber-500/10 px-2 py-1 font-medium text-amber-300 ring-1 ring-amber-500/20">
                        {counts.unclear} Unclear
                      </span>
                      <span className="rounded-md bg-rose-500/10 px-2 py-1 font-medium text-rose-300 ring-1 ring-rose-500/20">
                        {counts.missing} Missing
                      </span>
                    </div>
                    <div
                      title="Readiness = Confirmed items / Total extracted & checklist items"
                      className="flex items-center gap-2 text-xs text-slate-400"
                    >
                      <span>Readiness: {readinessPct}%</span>
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full bg-indigo-500 transition-all"
                          style={{ width: `${readinessPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <nav className="flex gap-6" aria-label="Result sections">
                    {(
                      [
                        { id: "review", label: "Review" },
                        { id: "brief", label: "Brief" },
                        { id: "checklist", label: "Checklist" },
                        { id: "questions", label: "Questions" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`border-b-2 pb-3 text-sm font-medium transition-colors ${
                          activeTab === tab.id
                            ? "border-indigo-500 text-indigo-400"
                            : "border-transparent text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </nav>
                </div>

                <div className="p-5">
                  {/* REVIEW TAB */}
                  {activeTab === "review" && (
                    <div className="space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {(["all", "confirmed", "unclear", "missing"] as const).map(
                            (f) => (
                              <button
                                key={f}
                                type="button"
                                onClick={() => setStatusFilter(f)}
                                className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                                  statusFilter === f
                                    ? "bg-indigo-600 text-white"
                                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                                }`}
                              >
                                {f}
                              </button>
                            )
                          )}
                        </div>
                        <span className="text-xs text-slate-500">
                          {result.mode === "backup"
                            ? "Rule-based mode"
                            : "AI + Quote Guard"}
                        </span>
                      </div>

                      {result.removedCount > 0 && (
                        <p className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                          {result.removedCount} items removed because their evidence could not be verified.
                        </p>
                      )}

                      <div className="space-y-3">
                        {filteredItems.map((item: Item) => (
                          <div
                            key={item.id}
                            className="rounded-lg border border-slate-800 bg-[#090D16] p-3.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <StatusBadge status={item.status} />
                                <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
                                  {item.category}
                                </span>
                                {item.resolvedByReply && (
                                  <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-xs font-medium text-indigo-300">
                                    Updated from reply
                                  </span>
                                )}
                              </div>
                              {item.priority && (
                                <span className="text-xs font-semibold text-slate-400">
                                  {item.priority}
                                </span>
                              )}
                            </div>
                            <p className="mt-2 text-sm font-medium text-white">
                              {item.summary}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {item.reason}
                            </p>
                            {item.quote && (
                              <button
                                type="button"
                                onClick={() =>
                                  highlightQuote(item.start, item.end)
                                }
                                className="mt-2 inline-block rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-left text-xs italic text-slate-300 hover:border-amber-500/50 hover:text-amber-200"
                              >
                                &ldquo;{item.quote}&rdquo;
                              </button>
                            )}
                          </div>
                        ))}
                      </div>

                      {result.vagueTerms.length > 0 && (
                        <div className="border-t border-slate-800 pt-4">
                          <h3 className="text-sm font-semibold text-white">
                            Flagged Vague Terms ({result.vagueTerms.length})
                          </h3>
                          <div className="mt-2 space-y-2">
                            {result.vagueTerms.map((vt, idx) => (
                              <div
                                key={`${vt.term}-${idx}`}
                                className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-xs"
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    highlightQuote(vt.start, vt.end)
                                  }
                                  className="font-semibold text-amber-300 underline decoration-amber-500/50"
                                >
                                  &ldquo;{vt.term}&rdquo;
                                </button>
                                <span className="ml-2 text-slate-400">
                                  ({vt.cueType}) — {vt.why}
                                </span>
                                <p className="mt-1 text-slate-300">
                                  Suggested: {vt.clarify}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* BRIEF TAB */}
                  {activeTab === "brief" && (
                    <div className="space-y-4">
                      <div className="no-print flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-slate-400">
                          Editable brief. Unconfirmed fields remain{" "}
                          <code className="rounded bg-slate-800 px-1 text-rose-300">
                            To be confirmed
                          </code>
                          .
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              copyText(formatBriefText(false), "Full brief")
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            Copy All
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadBrief("md")}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800"
                          >
                            <Download className="h-3.5 w-3.5" />
                            .md
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadBrief("txt")}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800"
                          >
                            <Download className="h-3.5 w-3.5" />
                            .txt
                          </button>
                          <button
                            type="button"
                            onClick={() => window.print()}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            Print
                          </button>
                        </div>
                      </div>

                      <div className="space-y-3">
                        {briefFields.map((bf, idx) => {
                          const isTbc = bf.value === "To be confirmed";
                          return (
                            <div
                              key={bf.field}
                              className="rounded-lg border border-slate-800 bg-[#090D16] p-3"
                            >
                              <div className="flex items-center justify-between">
                                <label
                                  htmlFor={`brief-${idx}`}
                                  className="text-xs font-semibold text-slate-400"
                                >
                                  {bf.field}
                                </label>
                                <button
                                  type="button"
                                  onClick={() =>
                                    copyText(`${bf.field}: ${bf.value}`, bf.field)
                                  }
                                  className="no-print text-xs text-slate-500 hover:text-slate-300"
                                >
                                  Copy
                                </button>
                              </div>
                              <input
                                id={`brief-${idx}`}
                                type="text"
                                value={bf.value}
                                onChange={(e) => {
                                  const next = [...briefFields];
                                  next[idx] = { ...bf, value: e.target.value };
                                  setBriefFields(next);
                                }}
                                className={`mt-1 w-full rounded border border-transparent bg-transparent px-1 py-0.5 text-sm focus:border-indigo-500/50 focus:bg-slate-900 focus:outline-none ${
                                  isTbc
                                    ? "italic text-rose-400"
                                    : "font-medium text-white"
                                }`}
                              />
                              {bf.unclearNotes && bf.unclearNotes.length > 0 && (
                                <p className="mt-1 text-xs text-amber-300">
                                  Note: {bf.unclearNotes.join(" | ")}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* CHECKLIST TAB */}
                  {activeTab === "checklist" && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-3 text-xs text-slate-400">
                          <span>Completion: {checklistPct}%</span>
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full bg-emerald-500 transition-all"
                              style={{ width: `${checklistPct}%` }}
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            copyText(
                              checklist
                                .map(
                                  (c) => `[${c.checked ? "x" : " "}] ${c.label}`
                                )
                                .join("\n"),
                              "Checklist"
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Copy as list
                        </button>
                      </div>
                      <div className="space-y-2">
                        {checklist.map((row, idx) => (
                          <div
                            key={row.id}
                            className="flex items-center gap-3 rounded-lg border border-slate-800 bg-[#090D16] p-2.5"
                          >
                            <input
                              type="checkbox"
                              checked={row.checked}
                              onChange={(e) => {
                                const next = [...checklist];
                                next[idx] = {
                                  ...row,
                                  checked: e.target.checked,
                                };
                                setChecklist(next);
                              }}
                              className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-indigo-500"
                            />
                            <input
                              type="text"
                              value={row.label}
                              onChange={(e) => {
                                const next = [...checklist];
                                next[idx] = { ...row, label: e.target.value };
                                setChecklist(next);
                              }}
                              className={`w-full bg-transparent text-sm focus:outline-none ${
                                row.state === "tbc"
                                  ? "italic text-slate-400"
                                  : "text-white"
                              }`}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* QUESTIONS TAB */}
                  {activeTab === "questions" && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-slate-400">
                          Select questions to include in your client message.
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const selected = questions
                                .filter((q) => q.included)
                                .map((q, i) => `${i + 1}. ${q.text}`)
                                .join("\n");
                              copyText(selected, "Selected questions");
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            Copy selected
                          </button>
                          <button
                            type="button"
                            onClick={copyQuestionsAsMessage}
                            className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-3 py-1 text-xs font-medium text-white hover:bg-indigo-500"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            Generate Client Message
                          </button>
                        </div>
                      </div>

                      {(["P1", "P2"] as const).map((prio) => {
                        const group = questions.filter(
                          (q) => q.priority === prio
                        );
                        if (group.length === 0) return null;
                        return (
                          <div key={prio} className="space-y-2">
                            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                              {prio === "P1"
                                ? "P1 — Ask First (Blocks quote/start)"
                                : "P2 — Required Before Build"}
                            </h3>
                            {group.map((q) => {
                              const idx = questions.findIndex(
                                (item) => item.id === q.id
                              );
                              return (
                                <div
                                  key={q.id}
                                  className="flex items-start gap-3 rounded-lg border border-slate-800 bg-[#090D16] p-3"
                                >
                                  <input
                                    type="checkbox"
                                    checked={q.included}
                                    onChange={(e) => {
                                      const next = [...questions];
                                      next[idx] = {
                                        ...q,
                                        included: e.target.checked,
                                      };
                                      setQuestions(next);
                                    }}
                                    className="mt-1 h-4 w-4 rounded border-slate-600 bg-slate-900 text-indigo-500"
                                  />
                                  <div className="flex-1">
                                    <input
                                      type="text"
                                      value={q.text}
                                      onChange={(e) => {
                                        const next = [...questions];
                                        next[idx] = {
                                          ...q,
                                          text: e.target.value,
                                        };
                                        setQuestions(next);
                                      }}
                                      className="w-full bg-transparent text-sm font-medium text-white focus:outline-none"
                                    />
                                    <p className="mt-0.5 text-xs text-slate-400">
                                      Why it matters: {q.why}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}

                      {questions.some((q) => q.priority === "P3") && (
                        <div>
                          <button
                            type="button"
                            onClick={() => setShowP3(!showP3)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-white"
                          >
                            {showP3 ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                            P3 — Good to confirm (
                            {questions.filter((q) => q.priority === "P3").length})
                          </button>
                          {showP3 && (
                            <div className="mt-2 space-y-2">
                              {questions
                                .filter((q) => q.priority === "P3")
                                .map((q) => {
                                  const idx = questions.findIndex(
                                    (item) => item.id === q.id
                                  );
                                  return (
                                    <div
                                      key={q.id}
                                      className="flex items-start gap-3 rounded-lg border border-slate-800 bg-[#090D16] p-3"
                                    >
                                      <input
                                        type="checkbox"
                                        checked={q.included}
                                        onChange={(e) => {
                                          const next = [...questions];
                                          next[idx] = {
                                            ...q,
                                            included: e.target.checked,
                                          };
                                          setQuestions(next);
                                        }}
                                        className="mt-1 h-4 w-4 rounded border-slate-600 bg-slate-900 text-indigo-500"
                                      />
                                      <div className="flex-1">
                                        <p className="text-sm font-medium text-white">
                                          {q.text}
                                        </p>
                                        <p className="mt-0.5 text-xs text-slate-400">
                                          Why it matters: {q.why}
                                        </p>
                                      </div>
                                    </div>
                                  );
                                })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default function WorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#090D16] p-8 text-sm text-slate-400">
          Loading workspace...
        </div>
      }
    >
      <WorkspaceContent />
    </Suspense>
  );
}
