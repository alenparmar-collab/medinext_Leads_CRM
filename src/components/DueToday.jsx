function DueToday({ me, leads, teamMembers, onOpenCallPrep }) {
  const [scope, setScope] = useState("mine"); // manager only: "mine" | "everyone"

  const dueLeads = useMemo(
    () => leads
      .filter((l) => l.nextTouch && l.nextTouch <= todayStr() && !["closed", "dead"].includes(l.stage))
      .filter((l) => me.role === "manager" && scope === "everyone" ? true : l.ownerId === me.uid)
      .sort((a, b) => (a.nextTouch < b.nextTouch ? -1 : 1)),
    [leads, me, scope]
  );

  const grouped = useMemo(() => {
    if (!(me.role === "manager" && scope === "everyone")) return null;
    const map = {};
    for (const l of dueLeads) {
      const key = l.ownerName || "Unassigned";
      (map[key] = map[key] || []).push(l);
    }
    return map;
  }, [dueLeads, me, scope]);

  return (
    <div className="space-y-3">
      {me.role === "manager" && (
        <div className="flex gap-1">
          {[{ id: "mine", label: "My due today" }, { id: "everyone", label: "Everyone's" }].map((o) => (
            <button key={o.id} onClick={() => setScope(o.id)}
              className={"px-3 py-1.5 rounded-md text-xs font-medium " +
                (scope === o.id ? "bg-stone-900 text-white" : "bg-white text-stone-600 border border-stone-200")}>
              {o.label}
            </button>
          ))}
        </div>
      )}

      {dueLeads.length === 0 ? (
        <EmptyState
          title="Nobody due right now."
          hint={leads.length === 0 ? "Add today's leads from your saved searches to get started." : "Follow-ups are current. Go start new conversations."}
        />
      ) : grouped ? (
        Object.entries(grouped).map(([owner, ls]) => (
          <div key={owner} className="space-y-2">
            <div className="text-xs font-semibold text-stone-500 uppercase tracking-wide">{owner} ({ls.length})</div>
            {ls.map((l) => <LeadCard key={l.id} lead={l} me={me} teamMembers={teamMembers} onOpenCallPrep={onOpenCallPrep} />)}
          </div>
        ))
      ) : (
        <div className="space-y-2">
          {dueLeads.map((l) => <LeadCard key={l.id} lead={l} me={me} teamMembers={teamMembers} onOpenCallPrep={onOpenCallPrep} />)}
        </div>
      )}
    </div>
  );
}
