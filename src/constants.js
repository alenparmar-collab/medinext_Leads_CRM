// ---------- shared React hooks (destructured once, visible to every script tag below) ----------
const { useState, useEffect, useRef, useMemo } = React;

// ---------- constants (v9 rules carried over verbatim, plus v10 additions) ----------

const STAGES = [
  { id: "requested", label: "Requested", nextDays: 4 },
  { id: "accepted", label: "Accepted", nextDays: 1 },
  { id: "talking", label: "Talking", nextDays: 3 },
  { id: "pain", label: "Pain surfaced", nextDays: 1 },
  { id: "precall", label: "Pre-call sent", nextDays: 1 },
  { id: "call_booked", label: "Call booked", nextDays: 1 },
  { id: "closed", label: "Closed (won)", nextDays: null },
  { id: "dead", label: "Dead", nextDays: null },
];

const STAGE_COLORS = {
  requested: "bg-stone-200 text-stone-700",
  accepted: "bg-sky-100 text-sky-800",
  talking: "bg-amber-100 text-amber-800",
  pain: "bg-orange-100 text-orange-800",
  precall: "bg-violet-100 text-violet-800",
  call_booked: "bg-emerald-100 text-emerald-800",
  closed: "bg-emerald-600 text-white",
  dead: "bg-stone-300 text-stone-500",
};

// Channels for the reply drafter (item 8). Each carries tone/length guidance
// mixed into the drafting prompt in ai.js.
const CHANNELS = [
  {
    id: "linkedin",
    label: "LinkedIn DM",
    guidance: "A LinkedIn DM. Short, 1 to 4 sentences, like a fast human typing on their phone. No greeting boilerplate, no sign-off.",
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    guidance: "A WhatsApp text. Even more casual than LinkedIn, short lines, can split into 1-2 short messages worth of text, no formal greeting or sign-off, reads like texting a person you already know a little.",
  },
  {
    id: "email",
    label: "Email",
    guidance: "An email. Include a short subject line. Open with a brief greeting using their first name, a couple of short paragraphs, close with Alen's first name only, no formal letter boilerplate ('I hope this finds you well' is banned). Slightly longer and more complete than the DM version since there's no back-and-forth rhythm.",
  },
];

const BRAND = {
  name: "MediNext",
  primary: "emerald",
};

const FIRM = `MediNext Global: US-based E-Verified staffing firm. Markets candidates in ANY domain (IT and non-IT) directly to companies that hire and sponsor. Full placement support: submissions, interview prep, follow-ups, negotiation, through to offer. Visa work handled in house: OPT, STEM OPT, CPT, H-1B filing and transfers, GC filing. Serves every visa status except US citizens (citizens don't need the visa side). Placed candidates go directly on the client's payroll, MediNext is not a middle layer taking a cut of pay.
Pricing (transparent, never discounted, never softened): Plan 1 $1,000 upfront (6 months marketing, 1 resume understanding session with expert coaching, 1 interview support, 1 mock). Plan 2 $1,500 upfront (adds monthly mocks, 5 interview supports). Both: $1,000 at background check after offer in hand, then 13% of first-year salary. Upfront is separate from the 13%.
Hard honesty rule: NEVER invent client names, placements, relationships, or statistics. Anonymized real placement stories and real numbers only. Honesty is the differentiator with this burned audience.`;

const SALES = `Sales approach (blend, adapt per person, never sound scripted):
- Diagnose before prescribing, SPIN-style: situation, problem, implication, need. Their pain must be spoken by THEM before any pitch.
- Voss techniques: label emotions ("sounds like...", "seems like..."), mirror their last few words as a question, calibrated how/what questions, aim for "that's right" moments.
- Cialdini, used honestly only: give value first (a real tip about their search), small commitments before big asks, real anonymized social proof.
- Loss aversion: the visa clock is real for these people. Name it plainly when true, never manufacture panic.
- Price then silence. State it plainly once, stop talking. No justifying spirals, no discounts.
- The DM goal is never to close in chat. It is to book the call, with the lead already educated on what MediNext does before the call starts. First call diagnoses and books the next step.
- Every lead is a person, not a template. Vary openers, rhythm, and angle so no two leads get similar messages.`;

const VOICE_RULES = `Voice rules (non-negotiable):
- Sounds like a real person typing fast, slightly imperfect, warm but not gushing.
- NO em dashes anywhere. Use commas or periods instead.
- No AI vocabulary: never use delve, leverage, robust, seamless, landscape, foster, crucial, vibrant, testament, enhance, boasts, pivotal, underscore, intricate, tapestry, journey, unlock, elevate.
- No engagement bait, no "I hope this finds you well", no letter boilerplate, no compulsive summarizing.
- Full flowing sentences with mixed rhythm. No clipped fragment stacks. No "It wasn't X. It was Y." formulas. No rule-of-three stacking.`;

const todayStr = () => new Date().toISOString().slice(0, 10);
const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const daysAgoStr = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
