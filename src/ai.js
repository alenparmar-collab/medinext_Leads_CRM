// ---------- AI layer (v9 rules carried over verbatim; channel + call-prep added for v10) ----------

async function callAI(content, maxTokens) {
  const response = await fetch("/.netlify/functions/claude", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: maxTokens || 1400,
      messages: [{ role: "user", content }],
    }),
  });
  const data = await response.json();
  if (data.error) throw new Error(typeof data.error === "string" ? data.error : JSON.stringify(data.error));
  return (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n");
}

function parseJson(text) {
  const clean = text.replace(/```json|```/g, "").trim();
  return JSON.parse(clean.slice(clean.indexOf("{"), clean.lastIndexOf("}") + 1));
}

const stripDashes = (s) => (s || "").replace(/—|–|--/g, ",").replace(/\s+,/g, ",");

async function extractProfile(input, kind) {
  const prompt = `TODAY'S DATE IS ${new Date().toDateString()}. MANDATORY FIRST STEP: for every education entry and job, compare its end date to today. Any end date BEFORE today is FINISHED, in the past. NEVER write 'currently pursuing' or 'expected' about a date that has already passed. State elapsed time explicitly, e.g. 'graduated Dec 2025, about 8 months ago, OPT clock running since'.\nThis is a LinkedIn profile of a potential lead for this firm:
${FIRM}

Research the profile deeply and respond with ONLY a JSON object, no other text, no markdown fences:
{
  "name": "first + last name",
  "headline": "their headline",
  "role": "current or target role, short",
  "company": "current company or empty string",
  "location": "city/state",
  "education": ["school (degree, year if shown)"],
  "usCitizenSignal": true ONLY if the profile suggests they are a US citizen or need no visa services at all (e.g. explicitly says US citizen). "No sponsorship required" alone can mean green card, set this false for that but mention it in visaSignal,
  "visaSignal": "one or two sentences. START by stating whether their most recent degree is completed (end date before today) or in progress, with months elapsed since completion. Then what this means for visa status and urgency (months into OPT, STEM extension decision, likely H-1B transfer, likely GC holder, unknown). A degree whose end date is in the past is NEVER 'currently pursuing'.",
  "notables": ["3 to 5 short specific hooks a human could mention: post topics, projects, shared schools, striking details, gaps, recent moves"],
  "painGuess": "one sentence: the most likely pain in their job search right now, based on evidence",
  "risk": "one honest sentence on placement difficulty or fit concerns, or empty string"
}`;
  const content = kind === "pdf"
    ? [{ type: "document", source: { type: "base64", media_type: "application/pdf", data: input } }, { type: "text", text: prompt }]
    : [{ type: "text", text: "PROFILE TEXT (pasted from LinkedIn):\n" + input + "\n\n" + prompt }];
  return parseJson(await callAI(content));
}

async function generatePlan(profile, extraContext, recentNotes) {
  const prompt = `TODAY'S DATE IS ${new Date().toDateString()}. Any education or job end date before today is FINISHED. The profile's visaSignal field below is GROUND TRUTH about their current status, nothing you write may contradict it. If it says they graduated, they are a graduate: never 'finishing up', never 'pursuing', never 'student'.\nYou are the sales strategist for a team lead at this firm:
${FIRM}

${SALES}

Lead's researched profile:
${JSON.stringify(profile, null, 2)}
${extraContext ? "Extra context the team lead typed: " + extraContext : ""}

Recent connection notes the team already sent to OTHER leads. HARD RULE: none of the new notes may share an opening pattern, sentence skeleton, or closing phrase with any of these. If these all start "Hi [name], saw/noticed...", none of yours may. Break the pattern deliberately:
${(recentNotes || []).map((n, i) => i + 1 + ". " + n).join("\n") || "(none yet)"}

${VOICE_RULES}

Build the full close plan for THIS person. Respond with ONLY JSON, no fences:
{
  "notes": ["3 connection note options. Each note STARTS with a short natural greeting using their first name, varied across the three (e.g. Hi X, / Hey X, / X, hello) before anything else. LENGTH IS A HARD REQUIREMENT: each note must be BETWEEN 180 and 290 characters including the greeting. Count the characters of each note before answering; any note under 180 characters is INVALID, rewrite it longer before responding. Structure each note as 3 short sentences: sentence 1 (60-110 chars) opens on something specific, and the three notes must open differently (one on a profile/post detail, one on their background story or shared ground, one on the market/timing reality they are living). Sentence 2 (60-110 chars) is a casual identity line about the sender, that they run placements at a US staffing firm working with international candidates, wording varied every time. Sentence 3 is a warm soft close. No ask, no service pitch, no pricing, no 'I can help you'."],
  "openerOnAccept": "the first DM after they accept, one real question about their search, tailored to them, no pitch",
  "diagnosticQuestions": ["3 to 4 follow-up questions in the sender's voice that surface THIS person's likely pain (visa clock, application silence, wrong-fit roles), conversational not interrogation"],
  "likelyObjections": [{"objection": "the objection this specific person is most likely to raise", "answer": "the sender's honest answer in 1-3 sentences"}],
  "preCallMessage": "the message sent once they agree to a call: explains in plain human words what MediNext does (marketing to sponsoring companies, full placement support, in-house visa filing, direct client payroll), what the call will cover. 3 to 5 sentences, so they arrive at the call already knowing the picture",
  "closeAngle": "one sentence for the sender's eyes only: the angle most likely to close this specific person"
}`;
  const parsed = parseJson(await callAI([{ type: "text", text: prompt }]));
  parsed.notes = (parsed.notes || []).map(stripDashes);
  // Repair pass: free-tier models undershoot length, expand any note that came back short.
  if ((parsed.notes || []).some((n) => n.length < 140)) {
    try {
      const repairPrompt = `These LinkedIn connection notes are too short. Expand EACH to between 180 and 290 characters while keeping its meaning, opener style, the identity line about the sender (staffing firm, international candidates), and these voice rules:\n${VOICE_RULES}\nCount characters before answering, under 180 is invalid.\nNotes:\n${parsed.notes.map((n, i) => (i + 1) + ". " + n).join("\n")}\nRespond with ONLY JSON, no fences: {"notes": ["...", "...", "..."]}`;
      const repaired = parseJson(await callAI([{ type: "text", text: repairPrompt }]));
      if ((repaired.notes || []).length === parsed.notes.length) {
        parsed.notes = repaired.notes.map(stripDashes);
      }
    } catch (e) { /* keep originals if repair fails */ }
  }
  parsed.openerOnAccept = stripDashes(parsed.openerOnAccept);
  parsed.preCallMessage = stripDashes(parsed.preCallMessage);
  return parsed;
}

async function draftReply(lead, theirMessage, channelId) {
  const channel = CHANNELS.find((c) => c.id === channelId) || CHANNELS[0];
  const history = (lead.log || [])
    .filter((m) => m.type === "message")
    .map((m) => `${m.who === "me" ? "Sender" : lead.name}: ${m.text}`)
    .join("\n");
  const prompt = `TODAY'S DATE IS ${new Date().toDateString()}. The lead's visaSignal below is ground truth, never contradict it, past end dates mean finished.\nYou draft outreach replies for a team lead at this firm:
${FIRM}

${SALES}

Lead: ${JSON.stringify({ name: lead.name, role: lead.role, visaSignal: lead.visaSignal, researchNote: lead.researchNote }, null, 2)}
Close plan for this lead (use it, especially the diagnostic questions, objection answers, and close angle):
${JSON.stringify(lead.plan || {}, null, 2)}
Current stage: ${lead.stage}
Conversation so far:
${history || "(none)"}

They just sent: "${theirMessage}"

Channel for this reply: ${channel.guidance}

Stage rules:
- requested/accepted/talking: diagnostic mode. Real questions about their search. NO pitch, no firm mention.
- pain: they showed pain. One short empathetic label, then plainly offer what the firm does and suggest a quick call.
- precall: they agreed to a call. If the pre-call education message hasn't been sent yet in the history, send it (adapt the plan's preCallMessage). Otherwise handle logistics.
- call_booked: confirm logistics, keep it warm and brief.
- Objections at any stage past accepted: use the plan's objection answers, plus these standing ones. Acknowledge, answer plainly, stop. Never discount, never pressure, never fake urgency or invent claims:
  * upfront fee: it funds 6 months of real daily marketing, resume overhaul with coaching, mocks. Placement fee comes only after they have an offer and are earning. Upfront is separate from the 13%.
  * trust/scam doubts: label it (many people have been burned). E-Verified US firm, direct client payroll, no cut of their salary. Offer to walk through everything on a call before any payment.
  * "other firms charge nothing upfront": no trash talk. Zero upfront often means zero work until luck. Said once, their decision.
  * "I can apply myself": agree they can. Ask how it's converting. The difference is direct marketing to sponsors plus in-house visa filing when a clock is running.
  * "need to think / ask family": totally fine, ask what would help, set a specific follow-up day.

${VOICE_RULES}

Also: vary your phrasing. Do not reuse sentence structures visible in the conversation history.
Respond with ONLY JSON, no fences: {"reply": "...", "subject": "only if channel is email, else empty string"}`;
  const parsed = parseJson(await callAI([{ type: "text", text: prompt }]));
  return { reply: stripDashes(parsed.reply), subject: stripDashes(parsed.subject || "") };
}

async function buildCallPrepSummary(lead) {
  const history = (lead.log || [])
    .filter((m) => m.type === "message")
    .map((m) => `${m.who === "me" ? "Sender" : lead.name}: ${m.text}`)
    .join("\n");
  const prompt = `TODAY'S DATE IS ${new Date().toDateString()}. The lead's visaSignal below is ground truth. Never invent facts not present below.
Lead: ${JSON.stringify({ name: lead.name, role: lead.role, company: lead.company, visaSignal: lead.visaSignal, researchNote: lead.researchNote }, null, 2)}
Close plan: ${JSON.stringify(lead.plan || {}, null, 2)}
Full conversation log:
${history || "(no messages yet)"}

Write a short "where things stand" briefing paragraph (3 to 5 sentences) for the person about to get on a call with this lead: what's been discussed, what's been agreed or is still open, the strongest close angle, and the single most likely objection to be ready for. Plain, direct, no filler.
${VOICE_RULES}
Respond with ONLY JSON, no fences: {"summary": "..."}`;
  const parsed = parseJson(await callAI([{ type: "text", text: prompt }], 500));
  return stripDashes(parsed.summary);
}
