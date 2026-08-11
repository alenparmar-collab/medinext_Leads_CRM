function ActivityLine({ entry, leadFirstName }) {
  const time = entry.date ? entry.date.slice(5) : "";
  if (entry.type === "message") {
    return (
      <div className="text-xs">
        <span className={"font-semibold " + (entry.who === "me" ? "text-emerald-700" : "text-stone-700")}>
          {entry.who === "me" ? (entry.actorName || "You") : leadFirstName}
        </span>{" "}
        <span className="text-stone-400">{time}</span>{" "}
        {entry.channel && entry.channel !== "linkedin" && (
          <span className="text-stone-400">· {CHANNELS.find((c) => c.id === entry.channel)?.label}</span>
        )}{" "}
        <span className="text-stone-700">{entry.text}</span>
      </div>
    );
  }
  return (
    <div className="text-xs text-stone-500 italic">
      <span className="text-stone-400">{time}</span> {entry.text}
    </div>
  );
}

function LeadCard({ lead, me, teamMembers, onOpenCallPrep }) {
  const [open, setOpen] = useState(false);
  const [theirMsg, setTheirMsg] = useState("");
  const [draft, setDraft] = useState("");
  const [subject, setSubject] = useState("");
  const [channel, setChannel] = useState("linkedin");
  const [drafting, setDrafting] = useState(false);
  const [confirmDead, setConfirmDead] = useState(false);
  const [err, setErr] = useState("");

  const due = lead.nextTouch && lead.nextTouch <= todayStr() && !["closed", "dead"].includes(lead.stage);
  const touches = (lead.log || []).filter((m) => m.type === "message" && m.who === "me").length;
  const isOwner = lead.ownerId === me.uid;
  const canEdit = isOwner || me.role === "manager";

  const changeStage = (stageId) => {
    const s = STAGES.find((x) => x.id === stageId);
    updateLead(lead.id,
      { stage: stageId, nextTouch: s.nextDays ? addDays(s.nextDays) : null },
      { type: "stage_change", actorId: me.uid, actorName: me.name, toStage: stageId, text: `Moved to ${s.label}` }
    );
    setConfirmDead(false);
  };

  const handleDead = () => { (touches >= 5 || confirmDead) ? changeStage("dead") : setConfirmDead(true); };

  const reassign = (uid) => {
    const target = teamMembers.find((u) => u.uid === uid);
    if (!target) return;
    reassignLead(lead.id, { uid: target.uid, name: target.name }, me);
  };

  const genReply = async () => {
    if (!theirMsg.trim()) return;
    setDrafting(true); setErr("");
    try {
      const { reply, subject: subj } = await draftReply(lead, theirMsg, channel);
      setDraft(reply); setSubject(subj);
    } catch (e) { setErr("Draft failed: " + e.message); }
    setDrafting(false);
  };

  const logExchange = () => {
    const entries = [];
    if (theirMsg.trim()) entries.push({ type: "message", who: "them", text: theirMsg.trim(), channel, actorId: lead.id, actorName: lead.name });
    if (draft.trim()) entries.push({
      type: "message", who: "me", channel, actorId: me.uid, actorName: me.name,
      text: (subject.trim() ? "Subject: " + subject.trim() + "\n" : "") + draft.trim(),
    });
    if (!entries.length) return;
    const s = STAGES.find((x) => x.id === lead.stage);
    updateLead(lead.id, { nextTouch: s && s.nextDays ? addDays(s.nextDays) : lead.nextTouch }, entries);
    setTheirMsg(""); setDraft(""); setSubject("");
  };

  return (
    <div className={"border rounded-lg bg-white " + (due ? "border-orange-400" : "border-stone-200")}>
      <div className="flex items-center gap-3 px-4 py-3 cursor-pointer" onClick={() => setOpen(!open)}>
        <div className="w-8 h-8 rounded-full bg-emerald-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
          {(lead.name || "?").slice(0, 1).toUpperCase()}
        </div>
        {due && <span className="text-orange-500 font-bold text-xs shrink-0">DUE</span>}
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-stone-900 truncate">{lead.name}</div>
          <div className="text-xs text-stone-500 truncate">{lead.role}{lead.company ? " · " + lead.company : ""}</div>
        </div>
        <StageBadge stage={lead.stage} />
        {me.role === "manager" && lead.ownerName && (
          <div className="text-[11px] text-stone-500 hidden sm:block">{lead.ownerName}</div>
        )}
        <div className="text-xs text-stone-500 w-20 text-right hidden sm:block">{touches} {touches === 1 ? "touch" : "touches"}</div>
        <div className={"text-xs w-24 text-right " + (due ? "text-orange-600 font-semibold" : "text-stone-500")}>
          {lead.nextTouch ? (due ? "due now" : "next " + lead.nextTouch.slice(5)) : ""}
        </div>
        <span className="text-stone-400 text-xs">{open ? "▲" : "▼"}</span>
      </div>

      {open && (
        <div className="border-t border-stone-100 px-4 py-3 space-y-3">
          {lead.visaSignal && <div className="text-xs text-stone-600"><span className="font-semibold">Visa read:</span> {lead.visaSignal}</div>}
          {lead.researchNote && <div className="text-xs text-stone-600"><span className="font-semibold">Notes:</span> {lead.researchNote}</div>}
          {lead.sentNote && <div className="text-xs text-stone-600"><span className="font-semibold">Connection note sent:</span> {lead.sentNote}</div>}

          <PlanView plan={lead.plan} />

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={lead.stage} disabled={!canEdit}
              onChange={(e) => (e.target.value === "dead" ? handleDead() : changeStage(e.target.value))}
              className="text-xs border border-stone-300 rounded-md px-2 py-1.5 bg-white disabled:opacity-50"
            >
              {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            <input type="date" value={lead.nextTouch || ""} disabled={!canEdit}
              onChange={(e) => updateLead(lead.id, { nextTouch: e.target.value })}
              className="text-xs border border-stone-300 rounded-md px-2 py-1.5 disabled:opacity-50" />
            {confirmDead && (
              <button onClick={() => changeStage("dead")} className="text-xs px-2 py-1.5 rounded-md bg-red-600 text-white font-semibold">
                Abandon at {touches} touches (min is 5)
              </button>
            )}
            <button onClick={() => onOpenCallPrep(lead)} className="text-xs px-2.5 py-1.5 rounded-md border border-violet-300 text-violet-800 font-medium bg-violet-50">
              Call prep
            </button>
          </div>

          {me.role === "manager" && teamMembers && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-stone-500">Owner:</span>
              <select value={lead.ownerId || ""} onChange={(e) => reassign(e.target.value)}
                className="text-xs border border-stone-300 rounded-md px-2 py-1 bg-white">
                {teamMembers.map((u) => <option key={u.uid} value={u.uid}>{u.name}</option>)}
              </select>
            </div>
          )}

          {(lead.log || []).length > 0 && (
            <div className="space-y-1 max-h-48 overflow-y-auto bg-stone-50 rounded-md p-2">
              {[...lead.log].sort((a, b) => (a.date < b.date ? -1 : 1)).map((m, i) => (
                <ActivityLine key={i} entry={m} leadFirstName={(lead.name || "").split(" ")[0]} />
              ))}
            </div>
          )}

          {canEdit && (
            <div className="space-y-2">
              <div className="flex gap-1">
                {CHANNELS.map((c) => (
                  <button key={c.id} onClick={() => setChannel(c.id)}
                    className={"px-2.5 py-1 rounded-md text-[11px] font-medium " +
                      (channel === c.id ? "bg-stone-900 text-white" : "bg-white text-stone-600 border border-stone-200")}>
                    {c.label}
                  </button>
                ))}
              </div>
              <textarea value={theirMsg} onChange={(e) => setTheirMsg(e.target.value)} placeholder="Paste their reply here" rows={2}
                className="w-full text-sm border border-stone-300 rounded-md p-2" />
              <button onClick={genReply} disabled={drafting || !theirMsg.trim()}
                className="text-xs px-3 py-1.5 rounded-md bg-stone-900 text-white font-medium disabled:opacity-40">
                {drafting ? "Thinking..." : "Draft my reply"}
              </button>
              {err && <div className="text-xs text-red-600">{err}</div>}
              {channel === "email" && (
                <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject"
                  className="w-full text-sm border border-stone-300 rounded-md p-2" />
              )}
              <textarea value={draft} onChange={(e) => setDraft(e.target.value)}
                placeholder="Your reply draft appears here. Edit, copy, send yourself, then log it." rows={3}
                className="w-full text-sm border border-stone-300 rounded-md p-2" />
              <div className="flex gap-2">
                {draft && <CopyBtn text={draft} label="Copy reply" />}
                <button onClick={logExchange} disabled={!draft.trim() && !theirMsg.trim()}
                  className="text-xs px-3 py-1.5 rounded-md bg-emerald-700 text-white font-medium disabled:opacity-40">
                  Log as sent (counts a touch)
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
