# BriefReady

**Clarity before commitment.**  
Turn one vague client request into an **evidence-backed project brief, actionable deliverables checklist, and prioritised clarification questions**—without guessing.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-bried--ready.vercel.app-6366f1?style=for-the-badge)](https://bried-ready.vercel.app/)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

---

## The Problem

Freelancers and small agencies regularly receive vague requests like:

> *"Build a modern website quickly."*

General AI tools guess missing details to sound helpful—leading to misunderstood scope, unrealistic timelines, and unpaid rework.

## Our Solution: *The AI proposes. Code verifies.*

BriefReady never presents an assumption as a fact. Every **Confirmed** or **Unclear** item must link to an exact verbatim quote in the client's original message. Anything not explicitly stated stays visibly marked as **`To be confirmed`**.

---

## Key Features

- **Split-Pane Evidence Explorer**: View the original client request alongside structured analysis. Click any quote or vague term to scroll to and highlight the exact phrase.
- **Deterministic Quote Guard**: Verifies AI-extracted quotes against exact input substrings, discards unsupported claims, and downgrades vague wording mistakenly marked `Confirmed`.
- **Vague-Term & Missing-Decision Engines**: Flags subjective/relative terms (*"modern"*, *"quickly"*, *"a few"*) and identifies missing project decisions by project type.
- **Editable 12-Field Project Brief**: Populated strictly from `Confirmed` items; unconfirmed fields remain `To be confirmed`.
- **Smart Deliverables Checklist**: Interactive checklist with live completion percentage.
- **Prioritised Clarification Questions (`P1` / `P2` / `P3`)**: Includes *"Why it matters"* context and a one-click **Generate Client Message** button.
- **Client Reply Update Loop**: Paste the client's reply to re-analyze and automatically move resolved items to `Confirmed`.
- **Privacy-First & Stateless**: No accounts, no database, no stored client text, and optional contact (email/phone) masking.
- **Automatic Backup Mode**: Runs deterministically via the built-in rule engine if no external AI key is configured.

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Lucide Icons
- **Backend:** Next.js API Route (`POST /api/review`) with Zod validation & per-IP rate limiting
- **Core Pipeline:**
  - `lib/rule-engine.ts` — Sentence splitter with offsets, regex extractors, vague-term lexicon, and missing-decision checklists
  - `lib/quote-guard.ts` — Exact substring verification and offset resolution
  - `lib/builders.ts` — Deterministic builders for Brief, Checklist, and Questions

---

## Getting Started

```bash
git clone https://github.com/sahilgouda-dev/BriedReady.git
cd BriedReady
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (or [http://localhost:3000/workspace?demo=1](http://localhost:3000/workspace?demo=1) for the instant demo).

### Optional Environment Variables

```env
OPENAI_API_KEY=your_api_key_here
OPENAI_MODEL=gpt-4o-mini
```

*(If `OPENAI_API_KEY` is not set, BriefReady automatically runs in rule-based Backup Mode.)*

---

## Team Nexus

- **Sahil Gouda** — Team Leader, Backend & Systems
- **Bhavishya Chauhan** — AI/ML & Verification Pipeline
- **Pratik Singh** — Product, Research & QA
- **Satyam Thakur** — Frontend & UX
