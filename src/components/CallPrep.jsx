function CallPrep({ lead, me, onClose }) {
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const generate = async () => {
    setBusy(true); setErr("");
    try {
      const s = await buildCallPrepSummary(lead);
      setSummary(s);
      logActivity(lead.id, { type: "call_prep", actorId: me.uid, actorName: me.name, text: "Generated a call prep brief" });
    } catch (e) { setErr("Could not generate the briefing: " + e.message); }
    setBusy(false);
  };

  const messages = (lead.log || []).filter((m) => m.type === "message");
  const fullText = [
    `Call prep: ${lead.name}`,
    lead.role ? `${lead.role}${lead.company ? " · " + lead.company : ""}` : "",
    summary ? "\nWhere things stand:\n" + summary : "",
    lead.visaSignal ? "\nVisa read:\n" + lead.visaSignal : "",
    lead.plan && lead.plan.closeAngle ? "\nClose angle:\n" + lead.plan.closeAngle : "",
    lead.plan && (lead.plan.likelyObjections || []).length
      ? "\nLikely objections:\n" + lead.plan.likelyObjections.map((o) => `- ${typeof o === "string" ? o : o.objection}${o.answer ? " → " + o.answer : ""}`).join("\n")
      : "",
    messages.length ? "\nFull conversation:\n" + messages.map((m) => `${m.who === "me" ? (m.actorName || "You") : lead.name} (${m.date}): ${m.text}`).join("\n") : "",
  ].filter(Boolean).join("\n");

  return (
    <div className="fixed inset-0 bg-black/40 flex items-start sm:items-center justify-center p-4 z-50 overflow-y-auto" onClick={onClose}>
      <div className="bg-white rounded-xl max-w-2xl w-full my-8 p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-wide text-violet-700 font-bold">Call prep</div>
            <h2 className="text-lg font-bold text-stone-900">{lead.name}</h2>
            <div className="text-xs text-stone-500">{lead.role}{lead.company ? " · " + lead.company : ""}</div>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 text-lg font-bold">✕</button>
        </div>

        {!summary && (
          <button onClick={generate} disabled={busy}
            className="text-sm px-4 py-2 rounded-md bg-stone-900 text-white font-medium disabled:opacity-40">
            {busy ? "Building briefing..." : "Generate briefing"}
          </button>
        )}
        {err && <div className="text-xs text-red-600">{err}</div>}

        {summary && (
          <div className="bg-violet-50 border border-violet-200 rounded-lg p-3 text-sm text-stone-800">
            <div className="text-xs font-semibold text-violet-900 uppercase tracking-wide mb-1">Where things stand</div>
            {summary}
          </div>
        )}

        {lead.visaSignal && (
          <div className="text-sm text-stone-700"><span className="font-semibold">Visa read:</span> {lead.visaSignal}</div>
        )}

        <PlanView plan={lead.plan} />

        {messages.length > 0 && (
          <div>
            <div className="text-xs font-semibold text-stone-700 uppercase tracking-wide mb-1">Full conversation log</div>
            <div className="space-y-1 max-h-56 overflow-y-auto bg-stone-50 rounded-md p-2">
              {messages.map((m, i) => <ActivityLine key={i} entry={m} leadFirstName={(lead.name || "").split(" ")[0]} />)}
            </div>
          </div>
        )}

        <div className="flex gap-2 pt-2 border-t border-stone-100">
          <CopyBtn text={fullText} label="Copy full brief" />
          <button onClick={onClose} className="text-xs px-3 py-1.5 rounded-md border border-stone-300 text-stone-600 font-medium">Close</button>
        </div>
      </div>
    </div>
  );
}
