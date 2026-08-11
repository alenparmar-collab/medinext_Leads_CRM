function AppShell({ me, tab, setTab, dueCount, children }) {
  const tabs = [
    { id: "home", label: "Home" },
    { id: "due", label: "Due today" + (dueCount ? ` (${dueCount})` : "") },
    { id: "pipeline", label: "Pipeline" },
    { id: "add", label: "Add lead" },
    ...(me.role === "manager" ? [{ id: "dashboard", label: "Dashboard" }, { id: "team", label: "Team" }] : []),
  ];

  return (
    <div className="min-h-screen bg-stone-100 pb-16 sm:pb-0">
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="flex items-start justify-between mb-1 gap-3">
          <div>
            <div className="text-[11px] tracking-widest uppercase text-emerald-700 font-bold">MediNext · Team Edition</div>
            <h1 className="text-2xl font-bold text-stone-900">Pipeline <span className="text-xs font-semibold text-stone-400 align-middle">v10</span></h1>
          </div>
          <div className="text-right">
            <div className="text-sm font-medium text-stone-800">{me.name}</div>
            <div className="text-[11px] uppercase tracking-wide text-stone-400">{me.role}</div>
            <button onClick={logout} className="text-xs text-stone-400 hover:text-stone-700 underline mt-0.5">Sign out</button>
          </div>
        </div>
        <div className="text-xs text-stone-500 mb-4">
          Research deep, connect human, diagnose, educate before the call, book the call. Then follow up until it closes.
        </div>

        {/* Desktop / tablet tabs */}
        <div className="hidden sm:flex gap-1 mb-4 flex-wrap">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={"px-3.5 py-2 rounded-lg text-sm font-medium " +
                (tab === t.id ? "bg-stone-900 text-white" : "bg-white text-stone-600 border border-stone-200")}>
              {t.label}
            </button>
          ))}
        </div>

        <div>{children}</div>
      </div>

      {/* Mobile bottom bar */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 bg-white border-t border-stone-200 flex overflow-x-auto">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={"flex-1 min-w-[72px] py-2.5 text-[11px] font-medium " +
              (tab === t.id ? "text-emerald-700" : "text-stone-500")}>
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}
