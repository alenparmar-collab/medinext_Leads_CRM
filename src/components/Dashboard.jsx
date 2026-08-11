function statsFor(leads, uid) {
  const owned = leads.filter((l) => l.ownerId === uid);
  const touchesToday = leads.reduce((n, l) => n + (l.log || []).filter(
    (e) => e.actorId === uid && e.type === "message" && e.who === "me" && e.date === todayStr()
  ).length, 0);
  const requestsThisWeek = leads.filter((l) => l.createdBy === uid && l.addedDate >= daysAgoStr(6)).length;
  const overdue = owned.filter((l) => l.nextTouch && l.nextTouch < todayStr() && !["closed", "dead"].includes(l.stage)).length;
  const byStage = {};
  for (const l of owned) byStage[l.stage] = (byStage[l.stage] || 0) + 1;
  return { touchesToday, requestsThisWeek, overdue, byStage, total: owned.length };
}

function Dashboard({ leads, teamMembers }) {
  const rows = teamMembers
    .filter((u) => u.active !== false)
    .map((u) => ({ user: u, stats: statsFor(leads, u.uid) }))
    .sort((a, b) => b.stats.total - a.stats.total);

  const overdueTotal = rows.reduce((n, r) => n + r.stats.overdue, 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white border border-stone-200 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-stone-900">{leads.length}</div>
          <div className="text-xs text-stone-500">Total leads</div>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-stone-900">{leads.filter((l) => !["closed", "dead"].includes(l.stage)).length}</div>
          <div className="text-xs text-stone-500">Active</div>
        </div>
        <div className={"border rounded-xl p-4 text-center " + (overdueTotal ? "bg-orange-50 border-orange-300" : "bg-white border-stone-200")}>
          <div className={"text-2xl font-bold " + (overdueTotal ? "text-orange-600" : "text-stone-900")}>{overdueTotal}</div>
          <div className="text-xs text-stone-500">Overdue follow-ups</div>
        </div>
      </div>

      <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
        <div className="px-4 py-2.5 border-b border-stone-100 text-xs font-semibold text-stone-700 uppercase tracking-wide">
          Per recruiter
        </div>
        {rows.length === 0 ? (
          <div className="p-6"><EmptyState title="No team members yet." hint="Add recruiters from the Team tab." /></div>
        ) : (
          <div className="divide-y divide-stone-100">
            {rows.map(({ user, stats }) => (
              <div key={user.uid} className="px-4 py-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <div className="text-sm font-semibold text-stone-900">{user.name}</div>
                    <div className="text-[11px] text-stone-400 uppercase">{user.role}</div>
                  </div>
                  <div className="flex gap-5 text-right">
                    <div><div className="text-base font-bold text-stone-900">{stats.touchesToday}</div><div className="text-[10px] text-stone-400 uppercase">Touches today</div></div>
                    <div><div className="text-base font-bold text-stone-900">{stats.requestsThisWeek}</div><div className="text-[10px] text-stone-400 uppercase">Requests / week</div></div>
                    <div><div className={"text-base font-bold " + (stats.overdue ? "text-orange-600" : "text-stone-900")}>{stats.overdue}</div><div className="text-[10px] text-stone-400 uppercase">Overdue</div></div>
                  </div>
                </div>
                {Object.keys(stats.byStage).length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {STAGES.map((s) => stats.byStage[s.id] ? (
                      <span key={s.id} className={"px-2 py-0.5 rounded-full text-[10px] font-semibold " + STAGE_COLORS[s.id]}>
                        {s.label} {stats.byStage[s.id]}
                      </span>
                    ) : null)}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
