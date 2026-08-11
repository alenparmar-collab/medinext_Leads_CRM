function AddLead({ me, leads, onAdded }) {
  const [busy, setBusy] = useState(false);
  const [profile, setProfile] = useState(null);
  const [pasted, setPasted] = useState("");
  const [extra, setExtra] = useState("");
  const [plan, setPlan] = useState(null);
  const [chosen, setChosen] = useState("");
  const [genBusy, setGenBusy] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef(null);

  const myLeadsToday = leads.filter((l) => l.createdBy === me.uid && l.addedDate === todayStr());
  const recentNotes = leads.slice(0, 12).map((l) => l.sentNote).filter(Boolean);

  const reset = () => { setProfile(null); setPlan(null); setChosen(""); };

  const handleFile = async (file) => {
    if (!file) return;
    setBusy(true); setError(""); reset();
    try {
      const base64 = await new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(r.result.split(",")[1]);
        r.onerror = () => rej(new Error("read failed"));
        r.readAsDataURL(file);
      });
      setProfile(await extractProfile(base64, "pdf"));
    } catch (e) { setError("Could not read that PDF: " + e.message); }
    setBusy(false);
  };

  const handlePasted = async () => {
    if (pasted.trim().length < 50) { setError("Paste more of the profile, that's too little to research."); return; }
    setBusy(true); setError(""); reset();
    try { setProfile(await extractProfile(pasted, "text")); }
    catch (e) { setError("Could not parse that text: " + e.message); }
    setBusy(false);
  };

  const gen = async () => {
    setGenBusy(true); setError("");
    try {
      const p = await generatePlan(profile, extra, recentNotes);
      setPlan(p); setChosen((p.notes && p.notes[0]) || "");
    } catch (e) { setError("Plan generation failed: " + e.message); }
    setGenBusy(false);
  };

  const add = async () => {
    await addLead({
      name: profile.name,
      role: profile.role || profile.headline,
      company: profile.company,
      visaSignal: profile.visaSignal,
      researchNote:
        (profile.notables || []).join("; ") +
        (profile.painGuess ? " | Pain guess: " + profile.painGuess : "") +
        (profile.risk ? " | Risk: " + profile.risk : ""),
      sentNote: chosen,
      plan,
      stage: "requested",
      nextTouch: addDays(4),
      addedDate: todayStr(),
      log: [{
        type: "message", who: "me", isOpener: true, channel: "linkedin",
        actorId: me.uid, actorName: me.name,
        text: "Connection request: " + chosen, date: todayStr(),
      }],
    }, me);
    reset(); setExtra(""); setPasted("");
    onAdded();
  };

  return (
    <div className="space-y-4">
      {myLeadsToday.length >= 15 && (
        <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 text-sm text-amber-900">
          {myLeadsToday.length} requests logged today. LinkedIn restricts accounts around 20 to 25 a day, that cap is theirs, not the tool's.
          Plans and research have no limit, but pace the actual sends.
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-3">
        <div onClick={() => fileRef.current && fileRef.current.click()}
          className="border-2 border-dashed border-stone-300 rounded-xl p-6 text-center cursor-pointer hover:border-stone-500 bg-white">
          <input ref={fileRef} type="file" accept="application/pdf" className="hidden" onChange={(e) => handleFile(e.target.files[0])} />
          <div className="text-sm font-medium text-stone-700">{busy ? "Researching..." : "Upload profile PDF"}</div>
          <div className="text-xs text-stone-400 mt-1">Profile → More → Save to PDF</div>
        </div>
        <div className="border border-stone-200 rounded-xl p-4 bg-white space-y-2">
          <div className="text-sm font-medium text-stone-700">Or paste profile text</div>
          <textarea value={pasted} onChange={(e) => setPasted(e.target.value)}
            placeholder="Select all on their profile page, copy, paste here. Include their recent posts if you can." rows={3}
            className="w-full text-xs border border-stone-300 rounded-md p-2" />
          <button onClick={handlePasted} disabled={busy}
            className="text-xs px-3 py-1.5 rounded-md bg-stone-900 text-white font-medium disabled:opacity-40">
            {busy ? "Researching..." : "Research this profile"}
          </button>
        </div>
      </div>

      <div className="text-xs text-stone-400">
        LinkedIn blocks automatic profile fetching from URLs, every tool that tries eventually gets accounts restricted.
        PDF or pasted text gives the same research without the risk.
      </div>

      {error && <div className="text-sm text-red-600">{error}</div>}

      {profile && (
        <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-semibold text-stone-900">{profile.name}</div>
              <div className="text-sm text-stone-600">{profile.headline} · {profile.location}</div>
              <div className="text-xs text-stone-500 mt-1">{(profile.education || []).join(" · ")}</div>
            </div>
            <button onClick={reset} className="text-stone-400 hover:text-stone-600 text-sm font-bold">✕</button>
          </div>

          <div className="text-sm text-stone-700"><span className="font-semibold">Visa read:</span> {profile.visaSignal}</div>
          {profile.painGuess && <div className="text-sm text-stone-700"><span className="font-semibold">Likely pain:</span> {profile.painGuess}</div>}
          {profile.usCitizenSignal && (
            <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 text-sm text-amber-900">
              Profile suggests US citizen, the one group outside MediNext's services. Your call.
            </div>
          )}
          {profile.risk && <div className="text-xs text-stone-500">Honest flag: {profile.risk}</div>}
          <div className="text-xs text-stone-600"><span className="font-semibold">Hooks found:</span> {(profile.notables || []).join(" · ")}</div>

          <input value={extra} onChange={(e) => setExtra(e.target.value)}
            placeholder="Anything the profile misses (their recent post, mutuals, referral source)"
            className="w-full text-sm border border-stone-300 rounded-md p-2" />

          <button onClick={gen} disabled={genBusy}
            className="text-sm px-4 py-2 rounded-md bg-stone-900 text-white font-medium disabled:opacity-40">
            {genBusy ? "Building..." : "Build close plan"}
          </button>

          {plan && (
            <div className="space-y-3">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-stone-700 uppercase tracking-wide">Connection note, pick one</div>
                {(plan.notes || []).map((n, i) => (
                  <label key={i}
                    className={"block border rounded-lg p-3 text-sm cursor-pointer " + (chosen === n ? "border-emerald-600 bg-emerald-50" : "border-stone-200")}>
                    <input type="radio" name="note" className="mr-2" checked={chosen === n} onChange={() => setChosen(n)} />
                    {n} <span className="text-xs text-stone-400">({n.length} ch)</span>
                  </label>
                ))}
                <textarea value={chosen} onChange={(e) => setChosen(e.target.value)} rows={2}
                  className="w-full text-sm border border-stone-300 rounded-md p-2" />
                <div className={"text-xs " + (chosen.length > 300 ? "text-red-600 font-semibold" : "text-stone-500")}>
                  {chosen.length} / 300 characters{chosen.length > 300 ? ", too long for LinkedIn" : ""}
                </div>
              </div>

              <PlanView plan={plan} />

              <div className="flex gap-2">
                <CopyBtn text={chosen} label="Copy note" />
                <button onClick={add} disabled={!chosen.trim() || chosen.length > 300}
                  className="text-xs px-3 py-1.5 rounded-md bg-emerald-700 text-white font-medium disabled:opacity-40">
                  Sent it, add to pipeline
                </button>
              </div>
              <div className="text-xs text-stone-400">
                Copy the note, send the request on LinkedIn yourself, then add. The tool never sends anything, you stay in the loop.
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
